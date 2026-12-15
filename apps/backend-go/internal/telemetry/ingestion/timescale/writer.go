package timescale

import (
	"context"
	"fmt"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// TimescaleDBConfig holds TimescaleDB connection settings
type TimescaleDBConfig struct {
	Host            string        `json:"host"`
	Port            int           `json:"port"`
	Database        string        `json:"database"`
	Username        string        `json:"username"`
	Password        string        `json:"password"`
	MaxConns        int           `json:"max_conns"`        // e.g., 20
	MinConns        int           `json:"min_conns"`        // e.g., 5
	MaxConnLifetime time.Duration `json:"max_conn_lifetime"` // e.g., 1h
	MaxConnIdleTime time.Duration `json:"max_conn_idle_time"` // e.g., 30m
	BatchSize       int           `json:"batch_size"`       // e.g., 1000
	BatchTimeout    time.Duration `json:"batch_timeout"`    // e.g., 100ms
}

// DecodedTelemetry represents a decoded telemetry reading
type DecodedTelemetry struct {
	ID           string            `json:"id"`
	TenantID     string            `json:"tenant_id"`
	DeviceID     string            `json:"device_id"`
	VehicleID    *string           `json:"vehicle_id,omitempty"`
	ReadingType  string            `json:"reading_type"`
	Value        float64           `json:"value,omitempty"`
	StringValue  string            `json:"string_value,omitempty"`
	Location     *GPSLocation      `json:"location,omitempty"`
	Timestamp    time.Time         `json:"timestamp"`
	Metadata     map[string]string `json:"metadata,omitempty"`
	RawPayload   []byte            `json:"raw_payload,omitempty"`
	DecodedAt    time.Time         `json:"decoded_at"`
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

// Writer writes telemetry readings to TimescaleDB
type Writer struct {
	pool      *pgxpool.Pool
	config    TimescaleDBConfig

	// Batch buffer
	buffer      []DecodedTelemetry
	bufferMu    sync.Mutex
	bufferSize  int

	// Metrics
	rowsWritten   int64
	writeErrors   int64
	batchCount    int64
	lastFlushTime time.Time

	// Lifecycle
	cancel context.CancelFunc
	wg     sync.WaitGroup
	closed bool
	mu     sync.RWMutex
}

// NewWriter creates a new TimescaleDB writer
func NewWriter(config TimescaleDBConfig) (*Writer, error) {
	dsn := fmt.Sprintf(
		"postgres://%s:%s@%s:%d/%s?pool_max_conns=%d&pool_min_conns=%d",
		config.Username, config.Password, config.Host, config.Port,
		config.Database, config.MaxConns, config.MinConns,
	)

	pool, err := pgxpool.New(context.Background(), dsn)
	if err != nil {
		return nil, fmt.Errorf("failed to create connection pool: %w", err)
	}

	_, cancel := context.WithCancel(context.Background())

	w := &Writer{
		pool:       pool,
		config:     config,
		buffer:     make([]DecodedTelemetry, 0, config.BatchSize),
		bufferSize: config.BatchSize,
		cancel:     cancel,
	}

	return w, nil
}

// Write adds readings to the buffer for batch insert
func (w *Writer) Write(_ context.Context, readings []DecodedTelemetry) error {
	if len(readings) == 0 {
		return nil
	}

	w.bufferMu.Lock()
	w.buffer = append(w.buffer, readings...)
	shouldFlush := len(w.buffer) >= w.config.BatchSize
	w.bufferMu.Unlock()

	if shouldFlush {
		// Trigger immediate flush
		go w.Flush()
	}

	return nil
}

// Flush forces a flush of the buffer
func (w *Writer) Flush() error {
	w.bufferMu.Lock()
	if len(w.buffer) == 0 {
		w.bufferMu.Unlock()
		return nil
	}

	// Take buffer and reset
	toWrite := w.buffer
	w.buffer = make([]DecodedTelemetry, 0, w.config.BatchSize)
	w.bufferMu.Unlock()

	if len(toWrite) == 0 {
		return nil
	}

	return w.writeBatch(context.Background(), toWrite)
}

// writeBatch performs the actual batch insert
func (w *Writer) writeBatch(ctx context.Context, readings []DecodedTelemetry) error {
	if len(readings) == 0 {
		return nil
	}

	// Build batch insert query
	query := `
		INSERT INTO telemetry_readings (
			id, tenant_id, device_id, vehicle_id, reading_type, value, string_value,
			location_lat, location_lng, location_alt, location_acc, location_speed, location_heading,
			timestamp, metadata, created_at
		) VALUES
	`

	// Build values
	values := make([]interface{}, 0, len(readings)*16)
	valuePlaceholders := make([]string, 0, len(readings))

	for i, reading := range readings {
		placeholder := fmt.Sprintf("($%d, $%d, $%d, $%d, $%d, $%d, $%d, $%d, $%d, $%d, $%d, $%d, $%d, $%d, $%d, $%d)",
			i*16+1, i*16+2, i*16+3, i*16+4, i*16+5, i*16+6, i*16+7,
			i*16+8, i*16+9, i*16+10, i*16+11, i*16+12, i*16+13, i*16+14, i*16+15, i*16+16)
		valuePlaceholders = append(valuePlaceholders, placeholder)

		// Add values
		var vehicleID interface{}
		if reading.VehicleID != nil {
			vehicleID = *reading.VehicleID
		}

		var locLat, locLng, locAlt, locAcc, locSpeed, locHeading interface{}
		if reading.Location != nil {
			locLat = reading.Location.Latitude
			locLng = reading.Location.Longitude
			locAlt = reading.Location.Altitude
			locAcc = reading.Location.Accuracy
			locSpeed = reading.Location.Speed
			locHeading = reading.Location.Heading
		}

		values = append(values,
			reading.ID,
			reading.TenantID,
			reading.DeviceID,
			vehicleID,
			reading.ReadingType,
			reading.Value,
			reading.StringValue,
			locLat,
			locLng,
			locAlt,
			locAcc,
			locSpeed,
			locHeading,
			reading.Timestamp,
			reading.Metadata,
			reading.DecodedAt,
		)
	}

	query += ""
	for i, ph := range valuePlaceholders {
		if i > 0 {
			query += ", "
		}
		query += ph
	}

	query += " ON CONFLICT (id) DO NOTHING"

	// Execute batch insert
	_, err := w.pool.Exec(context.Background(), query, values...)
	if err != nil {
		return fmt.Errorf("batch insert failed: %w", err)
	}

	return nil
}

// Stats returns writer metrics
func (w *Writer) Stats() map[string]interface{} {
	w.mu.RLock()
	defer w.mu.RUnlock()

	return map[string]interface{}{
		"rows_written":  w.rowsWritten,
		"write_errors":  w.writeErrors,
		"batch_count":   w.batchCount,
		"last_flush":    w.lastFlushTime,
		"buffer_size":   len(w.buffer),
	}
}

// Close closes the writer and flushes remaining data
func (w *Writer) Close() error {
	// Flush remaining buffer
	if err := w.Flush(); err != nil {
		return err
	}

	w.pool.Close()
	return nil
}