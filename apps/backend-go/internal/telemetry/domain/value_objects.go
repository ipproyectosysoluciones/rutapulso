package domain

import (
	"math"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// =============================================================================
// DEVICE TYPE
// =============================================================================

type DeviceType string

const (
	DeviceTypeOBDII       DeviceType = "OBDII"
	DeviceTypeJ1939       DeviceType = "J1939"
	DeviceTypeTPMS        DeviceType = "TPMS"
	DeviceTypeGPS         DeviceType = "GPS"
	DeviceTypeCamera      DeviceType = "CAMERA"
	DeviceTypeFuelSensor  DeviceType = "FUEL_SENSOR"
	DeviceTypeTemperature DeviceType = "TEMPERATURE"
	DeviceTypeDoor        DeviceType = "DOOR"
	DeviceTypeCustom      DeviceType = "CUSTOM"
)

func ParseDeviceType(s string) (DeviceType, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "OBDII", "OBD-II":
		return DeviceTypeOBDII, nil
	case "J1939":
		return DeviceTypeJ1939, nil
	case "TPMS":
		return DeviceTypeTPMS, nil
	case "GPS", "TRACKER":
		return DeviceTypeGPS, nil
	case "CAMERA", "DASHCAM":
		return DeviceTypeCamera, nil
	case "FUEL_SENSOR", "FUEL":
		return DeviceTypeFuelSensor, nil
	case "TEMPERATURE", "TEMP":
		return DeviceTypeTemperature, nil
	case "DOOR":
		return DeviceTypeDoor, nil
	case "CUSTOM", "PROPRIETARY":
		return DeviceTypeCustom, nil
	default:
		return "", shared.NewValidationError("domain.ParseDeviceType", "invalid device type", nil).
			WithDetail("value", s)
	}
}

func (dt DeviceType) String() string {
	return string(dt)
}

func (dt DeviceType) Valid() bool {
	switch dt {
	case DeviceTypeOBDII, DeviceTypeJ1939, DeviceTypeTPMS, DeviceTypeGPS,
		DeviceTypeCamera, DeviceTypeFuelSensor, DeviceTypeTemperature,
		DeviceTypeDoor, DeviceTypeCustom:
		return true
	default:
		return false
	}
}

func (dt DeviceType) DefaultProtocol() string {
	switch dt {
	case DeviceTypeOBDII:
		return "OBDII"
	case DeviceTypeJ1939:
		return "J1939"
	case DeviceTypeTPMS:
		return "TPMS"
	case DeviceTypeGPS:
		return "MQTT"
	case DeviceTypeCamera:
		return "RTSP"
	case DeviceTypeFuelSensor:
		return "MODBUS"
	case DeviceTypeTemperature:
		return "MODBUS"
	case DeviceTypeDoor:
		return "GPIO"
	case DeviceTypeCustom:
		return "CUSTOM"
	default:
		return "UNKNOWN"
	}
}

// =============================================================================
// DEVICE STATUS
// =============================================================================

type DeviceStatus string

const (
	DeviceStatusOnline         DeviceStatus = "ONLINE"
	DeviceStatusOffline        DeviceStatus = "OFFLINE"
	DeviceStatusProvisioning   DeviceStatus = "PROVISIONING"
	DeviceStatusError          DeviceStatus = "ERROR"
	DeviceStatusMaintenance    DeviceStatus = "MAINTENANCE"
	DeviceStatusDecommissioned DeviceStatus = "DECOMMISSIONED"
)

func ParseDeviceStatus(s string) (DeviceStatus, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "ONLINE", "ACTIVO":
		return DeviceStatusOnline, nil
	case "OFFLINE", "INACTIVO":
		return DeviceStatusOffline, nil
	case "PROVISIONING", "PROVISIONANDO":
		return DeviceStatusProvisioning, nil
	case "ERROR":
		return DeviceStatusError, nil
	case "MAINTENANCE", "MANTENIMIENTO":
		return DeviceStatusMaintenance, nil
	case "DECOMMISSIONED", "BAJA", "DESACTIVADO":
		return DeviceStatusDecommissioned, nil
	default:
		return "", shared.NewValidationError("domain.ParseDeviceStatus", "invalid device status", nil).
			WithDetail("value", s)
	}
}

func (ds DeviceStatus) String() string {
	return string(ds)
}

func (ds DeviceStatus) Valid() bool {
	switch ds {
	case DeviceStatusOnline, DeviceStatusOffline, DeviceStatusProvisioning,
		DeviceStatusError, DeviceStatusMaintenance, DeviceStatusDecommissioned:
		return true
	default:
		return false
	}
}

func (ds DeviceStatus) IsActive() bool {
	return ds == DeviceStatusOnline || ds == DeviceStatusProvisioning
}

// =============================================================================
// TELEMETRY READING TYPES
// =============================================================================

type ReadingType string

const (
	ReadingTypeLocation        ReadingType = "LOCATION"
	ReadingTypeSpeed           ReadingType = "SPEED"
	ReadingTypeHeading         ReadingType = "HEADING"
	ReadingTypeAltitude        ReadingType = "ALTITUDE"
	ReadingTypeEngineRPM       ReadingType = "ENGINE_RPM"
	ReadingTypeEngineTemp      ReadingType = "ENGINE_TEMP"
	ReadingTypeFuelLevel       ReadingType = "FUEL_LEVEL"
	ReadingTypeFuelConsumption ReadingType = "FUEL_CONSUMPTION"
	ReadingTypeOdometer        ReadingType = "ODOMETER"
	ReadingTypeEngineHours     ReadingType = "ENGINE_HOURS"
	ReadingTypeDTC             ReadingType = "DTC"
	ReadingTypeVoltage         ReadingType = "VOLTAGE"
	ReadingTypeCurrent         ReadingType = "CURRENT"
	ReadingTypeTemperature     ReadingType = "TEMPERATURE"
	ReadingTypePressure        ReadingType = "PRESSURE"
	ReadingTypeHumidity        ReadingType = "HUMIDITY"
	ReadingTypeDoorStatus      ReadingType = "DOOR_STATUS"
	ReadingTypeIgnition        ReadingType = "IGNITION"
	ReadingTypeIdleTime        ReadingType = "IDLE_TIME"
	ReadingTypeHarshEvent      ReadingType = "HARSH_EVENT"
	ReadingTypeCustom          ReadingType = "CUSTOM"
)

func (rt ReadingType) String() string {
	return string(rt)
}

func (rt ReadingType) Valid() bool {
	switch rt {
	case ReadingTypeLocation, ReadingTypeSpeed, ReadingTypeHeading, ReadingTypeAltitude,
		ReadingTypeEngineRPM, ReadingTypeEngineTemp, ReadingTypeFuelLevel,
		ReadingTypeFuelConsumption, ReadingTypeOdometer, ReadingTypeEngineHours,
		ReadingTypeDTC, ReadingTypeVoltage, ReadingTypeCurrent,
		ReadingTypeTemperature, ReadingTypePressure, ReadingTypeHumidity,
		ReadingTypeDoorStatus, ReadingTypeIgnition, ReadingTypeIdleTime,
		ReadingTypeHarshEvent, ReadingTypeCustom:
		return true
	default:
		return false
	}
}

func (rt ReadingType) Unit() string {
	switch rt {
	case ReadingTypeLocation:
		return "lat/lng"
	case ReadingTypeSpeed:
		return "km/h"
	case ReadingTypeHeading:
		return "degrees"
	case ReadingTypeAltitude:
		return "meters"
	case ReadingTypeEngineRPM:
		return "RPM"
	case ReadingTypeEngineTemp:
		return "°C"
	case ReadingTypeFuelLevel:
		return "%"
	case ReadingTypeFuelConsumption:
		return "L/100km"
	case ReadingTypeOdometer:
		return "km"
	case ReadingTypeEngineHours:
		return "hours"
	case ReadingTypeDTC:
		return "code"
	case ReadingTypeVoltage:
		return "V"
	case ReadingTypeCurrent:
		return "A"
	case ReadingTypeTemperature:
		return "°C"
	case ReadingTypePressure:
		return "bar"
	case ReadingTypeHumidity:
		return "%"
	case ReadingTypeDoorStatus:
		return "bool"
	case ReadingTypeIgnition:
		return "bool"
	case ReadingTypeIdleTime:
		return "seconds"
	case ReadingTypeHarshEvent:
		return "g-force"
	default:
		return ""
	}
}

func (rt ReadingType) IsNumeric() bool {
	switch rt {
	case ReadingTypeSpeed, ReadingTypeHeading, ReadingTypeAltitude,
		ReadingTypeEngineRPM, ReadingTypeEngineTemp, ReadingTypeFuelLevel,
		ReadingTypeFuelConsumption, ReadingTypeOdometer, ReadingTypeEngineHours,
		ReadingTypeVoltage, ReadingTypeCurrent, ReadingTypeTemperature,
		ReadingTypePressure, ReadingTypeHumidity, ReadingTypeIdleTime:
		return true
	default:
		return false
	}
}

func ParseReadingType(s string) (ReadingType, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "LOCATION", "GPS", "POSITION":
		return ReadingTypeLocation, nil
	case "SPEED", "VELOCITY":
		return ReadingTypeSpeed, nil
	case "HEADING", "COURSE", "BEARING":
		return ReadingTypeHeading, nil
	case "ALTITUDE", "ELEVATION":
		return ReadingTypeAltitude, nil
	case "ENGINE_RPM", "RPM":
		return ReadingTypeEngineRPM, nil
	case "ENGINE_TEMP", "ENGINE_TEMPERATURE", "COOLANT_TEMP":
		return ReadingTypeEngineTemp, nil
	case "FUEL_LEVEL", "FUEL":
		return ReadingTypeFuelLevel, nil
	case "FUEL_CONSUMPTION", "CONSUMPTION":
		return ReadingTypeFuelConsumption, nil
	case "ODOMETER", "MILEAGE":
		return ReadingTypeOdometer, nil
	case "ENGINE_HOURS", "HOURS":
		return ReadingTypeEngineHours, nil
	case "DTC", "FAULT_CODE", "ERROR_CODE":
		return ReadingTypeDTC, nil
	case "VOLTAGE", "BATTERY_VOLTAGE":
		return ReadingTypeVoltage, nil
	case "CURRENT", "AMPERAGE":
		return ReadingTypeCurrent, nil
	case "TEMPERATURE", "TEMP":
		return ReadingTypeTemperature, nil
	case "PRESSURE", "TIRE_PRESSURE", "OIL_PRESSURE":
		return ReadingTypePressure, nil
	case "HUMIDITY":
		return ReadingTypeHumidity, nil
	case "DOOR_STATUS", "DOOR":
		return ReadingTypeDoorStatus, nil
	case "IGNITION", "ENGINE_ON":
		return ReadingTypeIgnition, nil
	case "IDLE_TIME", "IDLE":
		return ReadingTypeIdleTime, nil
	case "HARSH_EVENT", "HARSH_BRAKING", "HARSH_ACCEL", "HARSH_CORNERING":
		return ReadingTypeHarshEvent, nil
	default:
		return "", shared.NewValidationError("domain.ParseReadingType", "invalid reading type", nil).
			WithDetail("value", s)
	}
}

// =============================================================================
// GEOFENCE TYPES
// =============================================================================

type GeofenceType string

const (
	GeofenceTypeCircle   GeofenceType = "CIRCLE"
	GeofenceTypePolygon  GeofenceType = "POLYGON"
	GeofenceTypeCorridor GeofenceType = "CORRIDOR"
)

func (gt GeofenceType) String() string {
	return string(gt)
}

func (gt GeofenceType) Valid() bool {
	switch gt {
	case GeofenceTypeCircle, GeofenceTypePolygon, GeofenceTypeCorridor:
		return true
	default:
		return false
	}
}

func ParseGeofenceType(s string) (GeofenceType, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "CIRCLE", "CIRCULO":
		return GeofenceTypeCircle, nil
	case "POLYGON", "POLIGONO":
		return GeofenceTypePolygon, nil
	case "CORRIDOR", "CORREDOR":
		return GeofenceTypeCorridor, nil
	default:
		return "", shared.NewValidationError("domain.ParseGeofenceType", "invalid geofence type", nil).
			WithDetail("value", s)
	}
}

type GeofenceEvent string

const (
	GeofenceEventEnter    GeofenceEvent = "ENTER"
	GeofenceEventExit     GeofenceEvent = "EXIT"
	GeofenceEventDwell    GeofenceEvent = "DWELL"
	GeofenceEventSpeeding GeofenceEvent = "SPEEDING"
)

func (ge GeofenceEvent) String() string {
	return string(ge)
}

func (ge GeofenceEvent) Valid() bool {
	switch ge {
	case GeofenceEventEnter, GeofenceEventExit, GeofenceEventDwell, GeofenceEventSpeeding:
		return true
	default:
		return false
	}
}

func ParseGeofenceEvent(s string) (GeofenceEvent, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "ENTER", "ENTRADA":
		return GeofenceEventEnter, nil
	case "EXIT", "SALIDA":
		return GeofenceEventExit, nil
	case "DWELL", "PERMANENCIA":
		return GeofenceEventDwell, nil
	case "SPEEDING", "EXCESO_VELOCIDAD":
		return GeofenceEventSpeeding, nil
	default:
		return "", shared.NewValidationError("domain.ParseGeofenceEvent", "invalid geofence event", nil).
			WithDetail("value", s)
	}
}

// =============================================================================
// HARSH EVENT TYPES
// =============================================================================

type HarshEventType string

const (
	HarshEventTypeHardBraking   HarshEventType = "HARD_BRAKING"
	HarshEventTypeHardAccel     HarshEventType = "HARD_ACCELERATION"
	HarshEventTypeHardCornering HarshEventType = "HARD_CORNERING"
	HarshEventTypeSpeeding      HarshEventType = "SPEEDING"
	HarshEventTypeImpact        HarshEventType = "IMPACT"
	HarshEventTypeRollover      HarshEventType = "ROLLOVER"
)

func (het HarshEventType) String() string {
	return string(het)
}

func (het HarshEventType) Valid() bool {
	switch het {
	case HarshEventTypeHardBraking, HarshEventTypeHardAccel, HarshEventTypeHardCornering,
		HarshEventTypeSpeeding, HarshEventTypeImpact, HarshEventTypeRollover:
		return true
	default:
		return false
	}
}

func (het HarshEventType) Severity() int {
	switch het {
	case HarshEventTypeImpact, HarshEventTypeRollover:
		return 4
	case HarshEventTypeHardBraking, HarshEventTypeHardAccel:
		return 3
	case HarshEventTypeHardCornering, HarshEventTypeSpeeding:
		return 2
	default:
		return 1
	}
}

// =============================================================================
// DEVICE IDENTIFIER
// =============================================================================

var deviceIDRegex = regexp.MustCompile(`^[A-Z0-9]{8,20}$`)

type DeviceID string

func ParseDeviceID(s string) (DeviceID, error) {
	trimmed := strings.ToUpper(strings.TrimSpace(s))
	if !deviceIDRegex.MatchString(trimmed) {
		return "", shared.NewValidationError("domain.ParseDeviceID", "invalid device ID format", nil).
			WithDetail("value", s).
			WithDetail("expected_format", "8-20 alphanumeric characters")
	}
	return DeviceID(trimmed), nil
}

func GenerateDeviceID() DeviceID {
	return DeviceID(uuid.New().String()[:12])
}

func (did DeviceID) String() string {
	return string(did)
}

func (did DeviceID) Valid() bool {
	return deviceIDRegex.MatchString(string(did))
}

// =============================================================================
// GPS COORDINATES
// =============================================================================

type GPSLocation struct {
	Latitude  float64   `json:"latitude"`
	Longitude float64   `json:"longitude"`
	Altitude  float64   `json:"altitude,omitempty"`
	Accuracy  float64   `json:"accuracy,omitempty"`
	Speed     float64   `json:"speed,omitempty"`
	Heading   float64   `json:"heading,omitempty"`
	Timestamp time.Time `json:"timestamp"`
}

func NewGPSLocation(lat, lng float64) (GPSLocation, error) {
	if lat < -90 || lat > 90 {
		return GPSLocation{}, shared.NewValidationError("domain.NewGPSLocation", "latitude out of range [-90, 90]", nil).
			WithDetail("latitude", lat)
	}
	if lng < -180 || lng > 180 {
		return GPSLocation{}, shared.NewValidationError("domain.NewGPSLocation", "longitude out of range [-180, 180]", nil).
			WithDetail("longitude", lng)
	}
	return GPSLocation{
		Latitude:  lat,
		Longitude: lng,
		Timestamp: time.Now().UTC(),
	}, nil
}

func (g GPSLocation) Valid() bool {
	return g.Latitude >= -90 && g.Latitude <= 90 && g.Longitude >= -180 && g.Longitude <= 180
}

func (g GPSLocation) DistanceTo(other GPSLocation) float64 {
	const R = 6371000 // Earth radius in meters
	lat1 := g.Latitude * math.Pi / 180
	lat2 := other.Latitude * math.Pi / 180
	dLat := (other.Latitude - g.Latitude) * math.Pi / 180
	dLon := (other.Longitude - g.Longitude) * math.Pi / 180

	a := math.Sin(dLat/2)*math.Sin(dLat/2) + math.Cos(lat1)*math.Cos(lat2)*math.Sin(dLon/2)*math.Sin(dLon/2)
	c := 2 * math.Atan2(math.Sqrt(a), math.Sqrt(1-a))
	return R * c
}

// =============================================================================
// TELEMETRY READING
// =============================================================================

type TelemetryReading struct {
	ID          uuid.UUID         `json:"id"`
	TenantID    uuid.UUID         `json:"tenant_id"`
	DeviceID    uuid.UUID         `json:"device_id"`
	VehicleID   *uuid.UUID        `json:"vehicle_id,omitempty"`
	ReadingType ReadingType       `json:"reading_type"`
	Value       float64           `json:"value,omitempty"`
	StringValue string            `json:"string_value,omitempty"`
	Location    *GPSLocation      `json:"location,omitempty"`
	Timestamp   time.Time         `json:"timestamp"`
	Metadata    map[string]string `json:"metadata,omitempty"`
	CreatedAt   time.Time         `json:"created_at"`
}

func NewTelemetryReading(
	tenantID, deviceID uuid.UUID,
	readingType ReadingType,
	value float64,
	stringValue string,
	location *GPSLocation,
) (*TelemetryReading, error) {
	if !readingType.Valid() {
		return nil, shared.NewValidationError("domain.NewTelemetryReading", "invalid reading type", nil).
			WithDetail("reading_type", readingType.String())
	}

	now := time.Now().UTC()
	return &TelemetryReading{
		ID:          uuid.New(),
		TenantID:    tenantID,
		DeviceID:    deviceID,
		ReadingType: readingType,
		Value:       value,
		StringValue: stringValue,
		Location:    location,
		Timestamp:   now,
		CreatedAt:   now,
	}, nil
}

func (tr *TelemetryReading) IsLocation() bool {
	return tr.ReadingType == ReadingTypeLocation && tr.Location != nil
}

func (tr *TelemetryReading) IsDTC() bool {
	return tr.ReadingType == ReadingTypeDTC
}

func (tr *TelemetryReading) IsHarshEvent() bool {
	return tr.ReadingType == ReadingTypeHarshEvent
}
