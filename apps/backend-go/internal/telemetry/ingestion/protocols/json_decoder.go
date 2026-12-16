package protocols

import (
	"encoding/json"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// JSONPayload represents the standard JSON telemetry payload
type JSONPayload struct {
	DeviceID  string                 `json:"device_id"`
	Timestamp int64                  `json:"timestamp"` // Unix ms
	Type      string                 `json:"type"`      // location, speed, rpm, fuel, dtc, harsh, etc.
	Value     float64                `json:"value,omitempty"`
	StringVal string                 `json:"string_value,omitempty"`
	Location  *JSONLocation          `json:"location,omitempty"`
	Metadata  map[string]string      `json:"metadata,omitempty"`
}

type JSONLocation struct {
	Latitude  float64 `json:"latitude"`
	Longitude float64 `json:"longitude"`
	Altitude  float64 `json:"altitude,omitempty"`
	Accuracy  float64 `json:"accuracy,omitempty"`
	Speed     float64 `json:"speed,omitempty"`
	Heading   float64 `json:"heading,omitempty"`
}

// JSONDecoder implements ProtocolDecoder for standard JSON payloads
type JSONDecoder struct{}

// NewJSONDecoder creates a new JSON decoder
func NewJSONDecoder() *JSONDecoder {
	return &JSONDecoder{}
}

// ProtocolName returns the protocol name
func (d *JSONDecoder) ProtocolName() string {
	return "json"
}

// CanDecode checks if payload is valid JSON
func (d *JSONDecoder) CanDecode(payload []byte) bool {
	var js json.RawMessage
	return json.Unmarshal(payload, &js) == nil
}

// Decode decodes JSON payload into telemetry readings
func (d *JSONDecoder) Decode(deviceIDStr, tenantIDStr string, payload []byte, timestamp int64) ([]DecodedTelemetry, error) {
	var jsonPayload JSONPayload
	if err := json.Unmarshal(payload, &jsonPayload); err != nil {
		return nil, fmt.Errorf("failed to unmarshal JSON: %w", err)
	}

	// Parse IDs
	if err := uuid.Validate(deviceIDStr); err != nil {
		return nil, fmt.Errorf("invalid device ID: %w", err)
	}

	if err := uuid.Validate(tenantIDStr); err != nil {
		return nil, fmt.Errorf("invalid tenant ID: %w", err)
	}

	// Determine reading type
	readingType, err := domain.ParseReadingType(jsonPayload.Type)
	if err != nil {
		// Default to custom if unknown
		readingType = domain.ReadingTypeCustom
	}

	// Parse timestamp
	ts := time.UnixMilli(timestamp)
	if ts.IsZero() {
		ts = time.Now().UTC()
	}

	// Create location if present
	var location *GPSLocation
	if jsonPayload.Location != nil {
		loc, err := domain.NewGPSLocation(jsonPayload.Location.Latitude, jsonPayload.Location.Longitude)
		if err == nil {
			loc.Altitude = jsonPayload.Location.Altitude
			loc.Accuracy = jsonPayload.Location.Accuracy
			loc.Speed = jsonPayload.Location.Speed
			loc.Heading = jsonPayload.Location.Heading
			loc.Timestamp = ts
			location = &GPSLocation{
				Latitude:  loc.Latitude,
				Longitude: loc.Longitude,
				Altitude:  loc.Altitude,
				Accuracy:  loc.Accuracy,
				Speed:     loc.Speed,
				Heading:   loc.Heading,
				Timestamp: loc.Timestamp,
			}
		}
	}

	// Build metadata
	metadata := jsonPayload.Metadata
	if metadata == nil {
		metadata = make(map[string]string)
	}
	metadata["protocol"] = "json"
	if jsonPayload.StringVal != "" {
		metadata["string_value"] = jsonPayload.StringVal
	}

	reading := DecodedTelemetry{
		ID:          uuid.New().String(),
		TenantID:    tenantIDStr,
		DeviceID:    deviceIDStr,
		ReadingType: readingType.String(),
		Value:       jsonPayload.Value,
		StringValue: jsonPayload.StringVal,
		Location:    location,
		Timestamp:   ts,
		Metadata:    metadata,
		RawPayload:  nil,
		DecodedAt:   time.Now().UTC(),
	}

	// If location reading, ensure type is LOCATION
	if location != nil && readingType != domain.ReadingTypeLocation {
		reading.ReadingType = "location"
	}

	return []DecodedTelemetry{reading}, nil
}

// BatchJSONPayload for batch JSON messages
type BatchJSONPayload struct {
	DeviceID  string        `json:"device_id"`
	TenantID  string        `json:"tenant_id"`
	Readings  []JSONPayload `json:"readings"`
}

// DecodeBatch decodes a batch of JSON readings
func (d *JSONDecoder) DecodeBatch(deviceIDStr, tenantIDStr string, payload []byte) ([]DecodedTelemetry, error) {
	var batch BatchJSONPayload
	if err := json.Unmarshal(payload, &batch); err != nil {
		return nil, fmt.Errorf("failed to unmarshal batch JSON: %w", err)
	}

	if len(batch.Readings) == 0 {
		return nil, shared.NewValidationError("JSONDecoder.DecodeBatch", "empty readings array", nil)
	}

	var allReadings []DecodedTelemetry
	for _, reading := range batch.Readings {
		// Override device/tenant from batch if not set in individual reading
		if batch.DeviceID != "" && reading.DeviceID == "" {
			reading.DeviceID = batch.DeviceID
		}
		if batch.TenantID != "" && reading.Metadata == nil {
			reading.Metadata = make(map[string]string)
		}
		if batch.TenantID != "" {
			reading.Metadata["batch_tenant_id"] = batch.TenantID
		}

		readings, err := d.Decode(reading.DeviceID, batch.TenantID, mustMarshal(reading), reading.Timestamp)
		if err != nil {
			// Log error but continue with other readings
			continue
		}
		allReadings = append(allReadings, readings...)
	}

	if len(allReadings) == 0 {
		return nil, fmt.Errorf("no valid readings in batch")
	}

	return allReadings, nil
}

func mustMarshal(v interface{}) []byte {
	data, _ := json.Marshal(v)
	return data
}