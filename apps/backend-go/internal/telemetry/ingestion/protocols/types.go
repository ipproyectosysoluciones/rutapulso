package protocols

import (
	"time"
)

// DecodedTelemetry represents a decoded telemetry reading (matches nats.DecodedTelemetry)
type DecodedTelemetry struct {
	ID          string            `json:"id"`
	TenantID    string            `json:"tenant_id"`
	DeviceID    string            `json:"device_id"`
	VehicleID   *string           `json:"vehicle_id,omitempty"`
	ReadingType string            `json:"reading_type"`
	Value       float64           `json:"value,omitempty"`
	StringValue string            `json:"string_value,omitempty"`
	Location    *GPSLocation      `json:"location,omitempty"`
	Timestamp   time.Time         `json:"timestamp"`
	Metadata    map[string]string `json:"metadata,omitempty"`
	RawPayload  []byte            `json:"raw_payload,omitempty"`
	DecodedAt   time.Time         `json:"decoded_at"`
}

// GPSLocation represents a GPS location
type GPSLocation struct {
	Latitude  float64   `json:"latitude"`
	Longitude float64   `json:"longitude"`
	Altitude  float64   `json:"altitude,omitempty"`
	Accuracy  float64   `json:"accuracy,omitempty"`
	Speed     float64   `json:"speed,omitempty"`
	Heading   float64   `json:"heading,omitempty"`
	Timestamp time.Time `json:"timestamp"`
}
