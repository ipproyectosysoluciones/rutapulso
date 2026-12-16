package ingestion

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/ingestion/nats"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/ingestion/protocols"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/ingestion/timescale"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/ingestion/worker"
)

// IngestionService manages the complete ingestion pipeline
type IngestionService struct {
	config    *Config
	
	// Components
	consumer   *nats.NATSConsumer
	workerPool *worker.WorkerPool
	writer     *timescale.Writer
	registry   *protocols.Registry
	
	// Metrics
	metrics     IngestionMetrics
	metricsMu   sync.RWMutex
	
	// Lifecycle
	ctx    context.Context
	cancel   context.CancelFunc
	wg       sync.WaitGroup
	closed   bool
	mu       sync.RWMutex
}

// NewIngestionService creates a new ingestion service
func NewIngestionService(config *Config) (*IngestionService, error) {
	if config == nil {
		config = DefaultConfig()
	}

	// Create protocol registry
	registry := protocols.DefaultRegistry()

	// Create TimescaleDB writer
	writer, err := timescale.NewWriter(config.TimescaleDB)
	if err != nil {
		return nil, fmt.Errorf("failed to create TimescaleDB writer: %w", err)
	}

	// Create worker pool
	workerPool := worker.NewWorkerPool(config.Worker, registry, writer)

	// Create NATS consumer
	consumer, err := nats.NewNATSConsumer(config.NATS, registry, workerPool)
	if err != nil {
		return nil, fmt.Errorf("failed to create NATS consumer: %w", err)
	}

	ctx, cancel := context.WithCancel(context.Background())

	return &IngestionService{
		config:     config,
		consumer:   consumer,
		workerPool: workerPool,
		writer:     writer,
		registry:   registry,
		ctx:        ctx,
		cancel:     cancel,
	}, nil
}

// Start starts the ingestion pipeline
func (s *IngestionService) Start() error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.closed {
		return fmt.Errorf("service is closed")
	}

	// Start worker pool
	if err := s.workerPool.Start(); err != nil {
		return fmt.Errorf("failed to start worker pool: %w", err)
	}

	// Start NATS consumer
	if err := s.consumer.Start(); err != nil {
		return fmt.Errorf("failed to start NATS consumer: %w", err)
	}

	// Start metrics collector
	s.wg.Add(1)
	go s.collectMetrics()

	return nil
}

// Stop stops the ingestion pipeline
func (s *IngestionService) Stop() error {
	s.mu.Lock()
	defer s.mu.Unlock()

	if s.closed {
		return nil
	}

	s.closed = true
	s.cancel()

	// Stop NATS consumer
	if err := s.consumer.Stop(); err != nil {
		// Log error but continue
	}

	// Stop worker pool
	if err := s.workerPool.Stop(); err != nil {
		// Log error but continue
	}

	// Close writer
	if err := s.writer.Close(); err != nil {
		// Log error but continue
	}

	// Wait for metrics collector
	s.wg.Wait()

	return nil
}

// collectMetrics periodically collects and logs metrics
func (s *IngestionService) collectMetrics() {
	defer s.wg.Done()

	ticker := time.NewTicker(10 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			s.collectAndLogMetrics()
		case <-s.ctx.Done():
			return
		}
	}
}

// collectAndLogMetrics collects metrics from all components
func (s *IngestionService) collectAndLogMetrics() {
	s.metricsMu.Lock()
	defer s.metricsMu.Unlock()

	consumerStats := s.consumer.Stats()
	workerStats := s.workerPool.Stats()
	writerStats := s.writer.Stats()

	s.metrics = IngestionMetrics{
		MessagesReceived:  consumerStats.MessagesReceived,
		MessagesDecoded:   consumerStats.MessagesDecoded,
		MessagesFailed:    consumerStats.MessagesFailed,
		MessagesStored:    writerStats["rows_written"].(int64),
		BytesReceived:     consumerStats.BytesReceived,
		DecodeErrors:      consumerStats.MessagesFailed,
		StorageErrors:     writerStats["write_errors"].(int64),
		AvgDecodeLatencyMs: workerStats["avg_decode_time_ms"].(float64),
		AvgStorageLatencyMs: workerStats["avg_store_time_ms"].(float64),
		BufferUtilization:  float64(len(s.workerPool.TaskChan())) / float64(s.config.Worker.BufferSize),
		ActiveWorkers:      s.config.Worker.NumWorkers,
		LastMessageAt:      consumerStats.LastMessageAt,
	}

	// Log metrics
	fmt.Printf("Ingestion Metrics: Received=%d Decoded=%d Failed=%d Stored=%d DecodeAvg=%.2fms StoreAvg=%.2fms Buffer=%.1f%% Workers=%d\n",
		s.metrics.MessagesReceived,
		s.metrics.MessagesDecoded,
		s.metrics.MessagesFailed,
		s.metrics.MessagesStored,
		s.metrics.AvgDecodeLatencyMs,
		s.metrics.AvgStorageLatencyMs,
		s.metrics.BufferUtilization*100,
		s.metrics.ActiveWorkers,
	)
}

// Metrics returns current ingestion metrics
func (s *IngestionService) Metrics() IngestionMetrics {
	s.metricsMu.RLock()
	defer s.metricsMu.RUnlock()
	return s.metrics
}

// HealthCheck returns health status of all components
func (s *IngestionService) HealthCheck() map[string]interface{} {
	healthy := true
	components := make(map[string]interface{})

	// Check NATS consumer
	if s.consumer.IsHealthy() {
		components["nats"] = "healthy"
	} else {
		components["nats"] = "unhealthy"
		healthy = false
	}

	// Check worker pool
	workerStats := s.workerPool.Stats()
	if workerStats["tasks_failed"].(int64) == 0 {
		components["worker_pool"] = "healthy"
	} else {
		components["worker_pool"] = "degraded"
	}

	// Check writer
	writerStats := s.writer.Stats()
	if writerStats["write_errors"].(int64) == 0 {
		components["timescaledb"] = "healthy"
	} else {
		components["timescaledb"] = "degraded"
	}

	return map[string]interface{}{
		"healthy":      healthy,
		"components":   components,
		"timestamp":    time.Now().UTC(),
	}
}

// GetRegistry returns the protocol registry
func (s *IngestionService) GetRegistry() *protocols.Registry {
	return s.registry
}

// GetWorkerPool returns the worker pool
func (s *IngestionService) GetWorkerPool() *worker.WorkerPool {
	return s.workerPool
}

// GetWriter returns the TimescaleDB writer
func (s *IngestionService) GetWriter() *timescale.Writer {
	return s.writer
}

// GetConsumer returns the NATS consumer
func (s *IngestionService) GetConsumer() *nats.NATSConsumer {
	return s.consumer
}

// RegisterProtocol registers a custom protocol decoder
func (s *IngestionService) RegisterProtocol(decoder protocols.ProtocolDecoder) {
	s.registry.Register(decoder)
}

// IsRunning returns true if the service is running
func (s *IngestionService) IsRunning() bool {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return !s.closed
}

// GetConfig returns the service configuration
func (s *IngestionService) GetConfig() *Config {
	return s.config
}