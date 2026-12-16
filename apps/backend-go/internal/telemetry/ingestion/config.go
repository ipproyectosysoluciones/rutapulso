package ingestion

import (
	"time"

	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/ingestion/nats"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/ingestion/timescale"
)

// Config holds the ingestion pipeline configuration
type Config struct {
	// NATS configuration
	NATS nats.NATSConfig `json:"nats"`

	// TimescaleDB configuration
	TimescaleDB timescale.TimescaleDBConfig `json:"timescaledb"`

	// Worker configuration
	Worker nats.WorkerConfig `json:"worker"`

	// Protocol configuration
	Protocols ProtocolsConfig `json:"protocols"`
}

// ProtocolsConfig holds protocol decoder settings
type ProtocolsConfig struct {
	EnableJSON      bool `json:"enable_json"`
	EnableConcox    bool `json:"enable_concox"`
	EnableQueclink  bool `json:"enable_queclink"`
	EnableCoban     bool `json:"enable_coban"`
	EnableJ1939     bool `json:"enable_j1939"`
	EnableOBDII     bool `json:"enable_obdii"`
	EnableTPMS      bool `json:"enable_tpms"`
}

// DefaultConfig returns a default configuration
func DefaultConfig() *Config {
	return &Config{
		NATS: nats.NATSConfig{
			URL:            "nats://localhost:4222",
			Subject:        "telemetry.>",
			QueueGroup:     "telemetry-ingestion",
			MaxReconnect:   -1,
			ReconnectWait:  2 * time.Second,
			MaxPending:     10000,
			MaxAckPending:  1000,
		},
		TimescaleDB: timescale.TimescaleDBConfig{
			Host:            "localhost",
			Port:            5432,
			Database:        "telemetry",
			Username:        "telemetry",
			Password:        "telemetry",
			MaxConns:        20,
			MinConns:        5,
			MaxConnLifetime: 1 * time.Hour,
			MaxConnIdleTime: 30 * time.Minute,
			BatchSize:       1000,
			BatchTimeout:    100 * time.Millisecond,
		},
		Worker: nats.WorkerConfig{
			NumWorkers:     8,
			BufferSize:     10000,
			FlushInterval:  500 * time.Millisecond,
			MaxRetries:     3,
			RetryBackoff:   100 * time.Millisecond,
			EnableMetrics:  true,
		},
		Protocols: ProtocolsConfig{
			EnableJSON:     true,
			EnableConcox:   true,
			EnableQueclink: true,
			EnableCoban:    true,
			EnableJ1939:    true,
			EnableOBDII:    true,
			EnableTPMS:     true,
		},
	}
}