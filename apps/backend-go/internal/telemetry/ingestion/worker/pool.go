package worker

import (
	"context"
	"fmt"
	"sync"
	"sync/atomic"
	"time"

	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/ingestion/nats"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/ingestion/protocols"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/ingestion/timescale"
)

// ProcessingTask = nats.ProcessingTask

// WorkerPool manages a pool of workers for processing telemetry messages
type WorkerPool struct {
	config      nats.WorkerConfig
	registry    *protocols.Registry
	writer      *timescale.Writer
	
	// Channels
	taskChan    chan nats.ProcessingTask
	resultChan  chan nats.ProcessingResult
	
	// Workers
	workers     []*Worker
	workerCount int
	
	// Metrics
	tasksProcessed   atomic.Int64
	tasksFailed      atomic.Int64
	avgDecodeTimeMs  atomic.Int64 // stored as nanoseconds
	avgStoreTimeMs   atomic.Int64
	
	// Lifecycle
	ctx    context.Context
	cancel context.CancelFunc
	wg     sync.WaitGroup
	mu     sync.RWMutex
	closed bool
}

// Worker represents a single worker
type Worker struct {
	id       int
	pool     *WorkerPool
	taskChan chan nats.ProcessingTask
	ctx      context.Context
	cancel   context.CancelFunc
	wg       *sync.WaitGroup
}

// WorkerConfig holds worker pool settings
type WorkerConfig = nats.WorkerConfig

// NewWorkerPool creates a new worker pool
func NewWorkerPool(config nats.WorkerConfig, registry *protocols.Registry, writer *timescale.Writer) *WorkerPool {
	ctx, cancel := context.WithCancel(context.Background())
	
	return &WorkerPool{
		config:   config,
		registry: registry,
		writer:   writer,
		taskChan: make(chan nats.ProcessingTask, config.BufferSize),
		ctx:      ctx,
		cancel:   cancel,
		workerCount: config.NumWorkers,
	}
}

// Start starts the worker pool
func (p *WorkerPool) Start() error {
	p.mu.Lock()
	defer p.mu.Unlock()

	if p.closed {
		return fmt.Errorf("worker pool is closed")
	}

	// Create workers
	p.workers = make([]*Worker, p.config.NumWorkers)
	for i := 0; i < p.config.NumWorkers; i++ {
		ctx, cancel := context.WithCancel(p.ctx)
		w := &Worker{
			id:       i,
			pool:     p,
			taskChan: p.taskChan,
			ctx:      ctx,
			cancel:   cancel,
			wg:       &p.wg,
		}
		p.workers[i] = w
		p.wg.Add(1)
		go w.run()
	}

	// Start result collector
	p.wg.Add(1)
	go p.collectResults()

	// Start metrics flusher if enabled
	if p.config.EnableMetrics {
		p.wg.Add(1)
		go p.flushMetrics()
	}

	return nil
}

// Submit submits a task for processing
func (p *WorkerPool) Submit(task nats.ProcessingTask) {
	select {
	case p.taskChan <- task:
	case <-p.ctx.Done():
		// Pool is closed, the caller should handle this
	}
}

// run runs the worker loop
func (w *Worker) run() {
	defer w.wg.Done()
	
	for {
		select {
		case task := <-w.taskChan:
			w.processTask(task)
		case <-w.ctx.Done():
			return
		}
	}
}

// processTask processes a single task
func (w *Worker) processTask(task nats.ProcessingTask) {
	decodeStart := time.Now()
	
	// Find appropriate decoder
	decoder, found := w.pool.registry.GetByPayload(task.Message.Payload)
	if !found {
		// Try JSON as fallback
		var jsonDecoder protocols.JSONDecoder
		if jsonDecoder.CanDecode(task.Message.Payload) {
			decoder = &jsonDecoder
		} else {
			task.ResultChan <- nats.ProcessingResult{
				Error: fmt.Errorf("no decoder found for payload"),
			}
			return
		}
	}

	// Decode message
	readings, err := decoder.Decode(
		task.Message.DeviceID,
		task.Message.TenantID,
		task.Message.Payload,
		task.Message.Timestamp,
	)
	decodeTime := time.Since(decodeStart)
	
	if err != nil {
		task.ResultChan <- nats.ProcessingResult{
			Error:        err,
			DecodeTimeMs: float64(decodeTime.Nanoseconds()) / 1e6,
		}
		w.pool.tasksFailed.Add(1)
		return
	}

	// Convert readings to timescale.DecodedTelemetry for storage
	timescaleReadings := make([]timescale.DecodedTelemetry, len(readings))
	for i, r := range readings {
		var loc *timescale.GPSLocation
		if r.Location != nil {
			loc = &timescale.GPSLocation{
				Latitude:  r.Location.Latitude,
				Longitude: r.Location.Longitude,
				Altitude:  r.Location.Altitude,
				Accuracy:  r.Location.Accuracy,
				Speed:     r.Location.Speed,
				Heading:   r.Location.Heading,
				Timestamp: r.Location.Timestamp,
			}
		}
		timescaleReadings[i] = timescale.DecodedTelemetry{
			ID:           r.ID,
			TenantID:     r.TenantID,
			DeviceID:     r.DeviceID,
			VehicleID:    r.VehicleID,
			ReadingType:  r.ReadingType,
			Value:        r.Value,
			StringValue:  r.StringValue,
			Location:     loc,
			Timestamp:    r.Timestamp,
			Metadata:     r.Metadata,
			RawPayload:   r.RawPayload,
			DecodedAt:    r.DecodedAt,
		}
	}

	// Store readings
	storeStart := time.Now()
	if len(timescaleReadings) > 0 {
		if err := w.pool.writer.Write(w.ctx, timescaleReadings); err != nil {
			task.ResultChan <- nats.ProcessingResult{
				Error:        err,
				DecodeTimeMs: float64(decodeTime.Nanoseconds()) / 1e6,
				StoreTimeMs:  float64(time.Since(storeStart).Nanoseconds()) / 1e6,
			}
			w.pool.tasksFailed.Add(1)
			return
		}
	}
	storeTime := time.Since(storeStart)

	// Convert readings to nats.DecodedTelemetry for result
	natsReadings := make([]nats.DecodedTelemetry, len(readings))
	for i, r := range readings {
		var loc *nats.GPSLocation
		if r.Location != nil {
			loc = &nats.GPSLocation{
				Latitude:  r.Location.Latitude,
				Longitude: r.Location.Longitude,
				Altitude:  r.Location.Altitude,
				Accuracy:  r.Location.Accuracy,
				Speed:     r.Location.Speed,
				Heading:   r.Location.Heading,
				Timestamp: r.Location.Timestamp,
			}
		}
		natsReadings[i] = nats.DecodedTelemetry{
			ID:           r.ID,
			TenantID:     r.TenantID,
			DeviceID:     r.DeviceID,
			VehicleID:    r.VehicleID,
			ReadingType:  r.ReadingType,
			Value:        r.Value,
			StringValue:  r.StringValue,
			Location:     loc,
			Timestamp:    r.Timestamp,
			Metadata:     r.Metadata,
			RawPayload:   r.RawPayload,
			DecodedAt:    r.DecodedAt,
		}
	}

	// Send success result
	task.ResultChan <- nats.ProcessingResult{
		Readings:     natsReadings,
		DecodeTimeMs: float64(decodeTime.Nanoseconds()) / 1e6,
		StoreTimeMs:  float64(time.Since(storeStart).Nanoseconds()) / 1e6,
	}

	w.pool.tasksProcessed.Add(1)
	
	// Update average times
	w.pool.avgDecodeTimeMs.Add(int64(decodeTime.Nanoseconds()))
	w.pool.avgStoreTimeMs.Add(int64(storeTime.Nanoseconds()))
}

// collectResults collects results from workers
func (p *WorkerPool) collectResults() {
	defer p.wg.Done()
	
	ticker := time.NewTicker(p.config.FlushInterval)
	defer ticker.Stop()
	
	for {
		select {
		case <-ticker.C:
			p.writer.Flush()
		case <-p.ctx.Done():
			p.writer.Flush()
			return
		}
	}
}

// flushMetrics periodically logs metrics
func (p *WorkerPool) flushMetrics() {
	defer p.wg.Done()
	
	ticker := time.NewTicker(10 * time.Second)
	defer ticker.Stop()
	
	for {
		select {
		case <-ticker.C:
			// Log metrics
			processed := p.tasksProcessed.Load()
			failed := p.tasksFailed.Load()
			// Log metrics here
			_ = processed
			_ = failed
		case <-p.ctx.Done():
			return
		}
	}
}

// TaskChan returns the task channel (for metrics)
func (p *WorkerPool) TaskChan() chan nats.ProcessingTask {
	return p.taskChan
}

// Stop stops the worker pool
func (p *WorkerPool) Stop() error {
	p.mu.Lock()
	defer p.mu.Unlock()

	if p.closed {
		return nil
	}

	p.closed = true
	p.cancel()

	// Close task channel to signal workers to stop
	close(p.taskChan)

	// Wait for all workers to finish
	p.wg.Wait()

	// Flush any remaining writes
	p.writer.Flush()
	p.writer.Close()

	return nil
}

// Stats returns worker pool metrics
func (p *WorkerPool) Stats() map[string]interface{} {
	processed := p.tasksProcessed.Load()
	failed := p.tasksFailed.Load()
	
	var avgDecode, avgStore float64
	if processed > 0 {
		avgDecode = float64(p.avgDecodeTimeMs.Load()) / float64(processed) / 1e6
		avgStore = float64(p.avgStoreTimeMs.Load()) / float64(processed) / 1e6
	}

	return map[string]interface{}{
		"tasks_processed":   processed,
		"tasks_failed":      failed,
		"avg_decode_time_ms": avgDecode,
		"avg_store_time_ms":  avgStore,
		"buffer_size":       len(p.taskChan),
		"workers":           p.config.NumWorkers,
	}
}