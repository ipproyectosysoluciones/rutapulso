package nats

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"sync/atomic"
	"time"

	"github.com/nats-io/nats.go"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/ingestion/protocols"
)

// RawTelemetryMessage represents a raw message received from NATS
type RawTelemetryMessage struct {
	ID        string            `json:"id"`
	DeviceID  string            `json:"device_id"`
	TenantID  string            `json:"tenant_id"`
	Timestamp int64             `json:"timestamp"` // Unix timestamp in milliseconds
	Payload   json.RawMessage   `json:"payload"`
	Protocol  string            `json:"protocol"`
	Metadata  map[string]string `json:"metadata,omitempty"`
	ReceivedAt time.Time        `json:"received_at"`
}

// IngestionMetrics tracks ingestion pipeline metrics
type IngestionMetrics struct {
	MessagesReceived   int64     `json:"messages_received"`
	MessagesDecoded    int64     `json:"messages_decoded"`
	MessagesFailed     int64     `json:"messages_failed"`
	BytesReceived      int64     `json:"bytes_received"`
	LastMessageAt      *time.Time `json:"last_message_at"`
}

// NATSConsumer consumes telemetry messages from NATS
type NATSConsumer struct {
	conn       *nats.Conn
	sub        *nats.Subscription
	config     NATSConfig
	registry   *protocols.Registry
	workerPool WorkerPoolInterface
	
	// Metrics
	messagesReceived  atomic.Int64
	messagesDecoded   atomic.Int64
	messagesFailed    atomic.Int64
	bytesReceived     atomic.Int64
	lastMessageAt     atomic.Value // *time.Time
	
	// Lifecycle
	ctx    context.Context
	cancel context.CancelFunc
	wg     sync.WaitGroup
	mu     sync.RWMutex
	closed bool
}

// NATSConfig holds NATS connection settings
type NATSConfig struct {
	URL             string        `json:"url"`
	Subject         string        `json:"subject"`          // e.g., "telemetry.>"
	QueueGroup      string        `json:"queue_group"`      // e.g., "telemetry-ingestion"
	MaxReconnect    int           `json:"max_reconnect"`    // -1 for infinite
	ReconnectWait   time.Duration `json:"reconnect_wait"`   // e.g., 2s
	MaxPending      int           `json:"max_pending"`      // max pending messages
	MaxAckPending   int           `json:"max_ack_pending"`  // max unacked messages
}

// WorkerConfig holds worker pool settings
type WorkerConfig struct {
	NumWorkers      int           `json:"num_workers"`       // e.g., 8
	BufferSize      int           `json:"buffer_size"`       // e.g., 10000
	FlushInterval   time.Duration `json:"flush_interval"`    // e.g., 500ms
	MaxRetries      int           `json:"max_retries"`       // e.g., 3
	RetryBackoff    time.Duration `json:"retry_backoff"`     // e.g., 100ms
	EnableMetrics   bool          `json:"enable_metrics"`    // enable Prometheus metrics
}

// WorkerPoolInterface defines the interface for worker pool
type WorkerPoolInterface interface {
	Submit(task ProcessingTask)
}

// ProcessingTask represents a task to process
type ProcessingTask struct {
	Message    RawTelemetryMessage
	Registry   *protocols.Registry
	ResultChan chan ProcessingResult
}

// ProcessingResult represents the result of processing a message
type ProcessingResult struct {
	Readings     []DecodedTelemetry
	Error        error
	DecodeTimeMs float64
	StoreTimeMs  float64
}

// DecodedTelemetry represents a decoded telemetry reading ready for storage
type DecodedTelemetry struct {
	ID           string                 `json:"id"`
	TenantID     string                 `json:"tenant_id"`
	DeviceID     string                 `json:"device_id"`
	VehicleID    *string                `json:"vehicle_id,omitempty"`
	ReadingType  string                 `json:"reading_type"`
	Value        float64                `json:"value,omitempty"`
	StringValue  string                 `json:"string_value,omitempty"`
	Location     *GPSLocation           `json:"location,omitempty"`
	Timestamp    time.Time              `json:"timestamp"`
	Metadata     map[string]string      `json:"metadata,omitempty"`
	RawPayload   []byte                 `json:"raw_payload,omitempty"`
	DecodedAt    time.Time              `json:"decoded_at"`
}

// GPSLocation represents a GPS location
type GPSLocation struct {
	Latitude  float64 `json:"latitude"`
	Longitude float64 `json:"longitude"`
	Altitude  float64 `json:"altitude,omitempty"`
	Accuracy  float64 `json:"accuracy,omitempty"`
	Speed     float64 `json:"speed,omitempty"`
	Heading   float64 `json:"heading,omitempty"`
	Timestamp time.Time `json:"timestamp"`
}

// NewNATSConsumer creates a new NATS consumer
func NewNATSConsumer(config NATSConfig, registry *protocols.Registry, workerPool WorkerPoolInterface) (*NATSConsumer, error) {
	nc, err := nats.Connect(config.URL,
		nats.MaxReconnects(config.MaxReconnect),
		nats.ReconnectWait(config.ReconnectWait),
	)
	if err != nil {
		return nil, fmt.Errorf("failed to connect to NATS: %w", err)
	}

	ctx, cancel := context.WithCancel(context.Background())

	return &NATSConsumer{
		conn:       nc,
		config:     config,
		registry:   registry,
		workerPool: workerPool,
		ctx:        ctx,
		cancel:     cancel,
	}, nil
}

// Start begins consuming messages
func (c *NATSConsumer) Start() error {
	c.mu.Lock()
	defer c.mu.Unlock()

	if c.closed {
		return fmt.Errorf("consumer is closed")
	}

	// Subscribe to subject with queue group
	sub, err := c.conn.QueueSubscribe(c.config.Subject, c.config.QueueGroup, c.handleMessage)
	if err != nil {
		return fmt.Errorf("failed to subscribe: %w", err)
	}

	c.sub = sub
	return nil
}

// Stop stops the consumer
func (c *NATSConsumer) Stop() error {
	c.mu.Lock()
	defer c.mu.Unlock()

	if c.closed {
		return nil
	}

	c.closed = true
	c.cancel()

	if c.sub != nil {
		if err := c.sub.Unsubscribe(); err != nil {
			return err
		}
	}

	// Wait for in-flight messages to complete (with timeout)
	done := make(chan struct{})
	go func() {
		// Wait a bit for in-flight processing
		time.Sleep(2 * time.Second)
		close(done)
	}()

	select {
	case <-done:
	case <-time.After(5 * time.Second):
	}

	if c.conn != nil {
		c.conn.Drain()
		c.conn.Close()
	}

	return nil
}

// handleMessage processes incoming NATS messages
func (c *NATSConsumer) handleMessage(msg *nats.Msg) {
	startTime := time.Now()
	
	c.messagesReceived.Add(1)
	c.bytesReceived.Add(int64(len(msg.Data)))
	
	now := time.Now()
	c.lastMessageAt.Store(&now)

	// Parse message
	var rawMsg RawTelemetryMessage
	if err := json.Unmarshal(msg.Data, &rawMsg); err != nil {
		// Try to decode as raw binary if not JSON
		rawMsg = RawTelemetryMessage{
			ID:        msg.Header.Get("Nats-Msg-Id"),
			DeviceID:  msg.Header.Get("device_id"),
			TenantID:  msg.Header.Get("tenant_id"),
			Timestamp: time.Now().UnixMilli(),
			Payload:   msg.Data,
			Protocol:  msg.Header.Get("protocol"),
			ReceivedAt: time.Now(),
		}
		
		// Try to get IDs from headers
		if rawMsg.DeviceID == "" {
			rawMsg.DeviceID = msg.Header.Get("device_id")
		}
		if rawMsg.TenantID == "" {
			rawMsg.TenantID = msg.Header.Get("tenant_id")
		}
		if rawMsg.Protocol == "" {
			rawMsg.Protocol = msg.Header.Get("protocol")
		}
	}

	// Submit to worker pool for processing
	resultChan := make(chan ProcessingResult, 1)
	c.workerPool.Submit(ProcessingTask{
		Message:    rawMsg,
		Registry:   c.registry,
		ResultChan: resultChan,
	})

	// Handle result asynchronously
	go func() {
		result := <-resultChan
		_ = time.Since(startTime) // decodeTime
		
		if result.Error != nil {
			c.messagesFailed.Add(1)
			// Log error
		} else {
			c.messagesDecoded.Add(1)
		}
		
		// Store result
		if len(result.Readings) > 0 {
			// The worker pool handles storage
		}
	}()
}

// Stats returns current consumer metrics
func (c *NATSConsumer) Stats() IngestionMetrics {
	var lastMsg *time.Time
	if val := c.lastMessageAt.Load(); val != nil {
		if t, ok := val.(*time.Time); ok {
			lastMsg = t
		}
	}

	return IngestionMetrics{
		MessagesReceived:    c.messagesReceived.Load(),
		MessagesDecoded:     c.messagesDecoded.Load(),
		MessagesFailed:      c.messagesFailed.Load(),
		BytesReceived:       c.bytesReceived.Load(),
		LastMessageAt:       lastMsg,
	}
}

// IsHealthy returns true if consumer is healthy
func (c *NATSConsumer) IsHealthy() bool {
	c.mu.RLock()
	defer c.mu.RUnlock()
	
	if c.closed {
		return false
	}
	
	if c.conn == nil || !c.conn.IsConnected() {
		return false
	}
	
	return true
}