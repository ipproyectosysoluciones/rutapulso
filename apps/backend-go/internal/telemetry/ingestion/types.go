package ingestion

import (
	"encoding/json"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/domain"
)

// RawTelemetryMessage represents a raw message received from NATS
type RawTelemetryMessage struct {
	ID        string                 `json:"id"`
	DeviceID  string                 `json:"device_id"`
	TenantID  string                 `json:"tenant_id"`
	Timestamp int64                  `json:"timestamp"` // Unix timestamp in milliseconds
	Payload   json.RawMessage        `json:"payload"`
	Protocol  string                 `json:"protocol"` // json, concox, queclink, coban, j1939, obdii, tpms
	Metadata  map[string]string      `json:"metadata,omitempty"`
	ReceivedAt time.Time             `json:"received_at"`
}

// DecodedTelemetry represents a decoded telemetry reading ready for storage
type DecodedTelemetry struct {
	ID          uuid.UUID            `json:"id"`
	TenantID    uuid.UUID            `json:"tenant_id"`
	DeviceID    uuid.UUID            `json:"device_id"`
	VehicleID   *uuid.UUID           `json:"vehicle_id,omitempty"`
	ReadingType domain.ReadingType   `json:"reading_type"`
	Value       float64              `json:"value,omitempty"`
	StringValue string               `json:"string_value,omitempty"`
	Location    *domain.GPSLocation  `json:"location,omitempty"`
	Timestamp   time.Time            `json:"timestamp"`
	Metadata    map[string]string    `json:"metadata,omitempty"`
	RawPayload  []byte               `json:"raw_payload,omitempty"`
	DecodedAt   time.Time            `json:"decoded_at"`
}

// BatchTelemetry represents a batch of decoded telemetry for bulk insert
type BatchTelemetry struct {
	Readings   []DecodedTelemetry `json:"readings"`
	BatchID    uuid.UUID          `json:"batch_id"`
	CreatedAt  time.Time          `json:"created_at"`
	DeviceIDs  []uuid.UUID        `json:"device_ids"`
}

// ProtocolDecoder defines the interface for protocol decoders
type ProtocolDecoder interface {
	// Decode decodes raw payload into telemetry readings
	Decode(deviceID string, tenantID string, payload []byte, timestamp int64) ([]DecodedTelemetry, error)

	// ProtocolName returns the protocol name
	ProtocolName() string

	// CanDecode checks if this decoder can handle the payload
	CanDecode(payload []byte) bool
}

// IngestionMetrics tracks ingestion pipeline metrics
type IngestionMetrics struct {
	MessagesReceived   int64 `json:"messages_received"`
	MessagesDecoded    int64 `json:"messages_decoded"`
	MessagesFailed     int64 `json:"messages_failed"`
	MessagesStored     int64 `json:"messages_stored"`
	BytesReceived      int64 `json:"bytes_received"`
	DecodeErrors       int64 `json:"decode_errors"`
	StorageErrors      int64 `json:"storage_errors"`
	AvgDecodeLatencyMs float64 `json:"avg_decode_latency_ms"`
	AvgStorageLatencyMs float64 `json:"avg_storage_latency_ms"`
	BufferUtilization  float64 `json:"buffer_utilization"`
	ActiveWorkers      int     `json:"active_workers"`
	LastMessageAt      *time.Time `json:"last_message_at"`
}

// ProcessingContext carries context through the pipeline
type ProcessingContext struct {
	MessageID   string
	DeviceID    string
	TenantID    string
	Timestamp   int64
	Protocol    string
	Attempt     int
	StartTime   time.Time
	Metadata    map[string]string
}

// Result represents the result of processing a message
type ProcessingResult struct {
	Readings     []DecodedTelemetry
	Error        error
	DecodeTimeMs float64
	StoreTimeMs  float64
}