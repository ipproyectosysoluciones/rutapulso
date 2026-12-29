package domain

import (
	"encoding/json"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// =============================================================================
// DEVICE ENTITY
// =============================================================================

type Device struct {
	ID              uuid.UUID       `json:"id"`
	TenantID        uuid.UUID       `json:"tenant_id"`
	FleetID         *uuid.UUID      `json:"fleet_id,omitempty"`
	VehicleID       *uuid.UUID      `json:"vehicle_id,omitempty"`
	DeviceID        DeviceID        `json:"device_id"`
	Name            string          `json:"name"`
	Description     string          `json:"description,omitempty"`
	Type            DeviceType      `json:"type"`
	Protocol        string          `json:"protocol"` // OBDII, J1939, MQTT, etc.
	Status          DeviceStatus    `json:"status"`
	IMEI            string          `json:"imei,omitempty"`
	ICCID           string          `json:"iccid,omitempty"`
	FirmwareVersion string          `json:"firmware_version,omitempty"`
	HardwareVersion string          `json:"hardware_version,omitempty"`
	Config          json.RawMessage `json:"config,omitempty"` // protocol-specific config
	LastSeenAt      *time.Time      `json:"last_seen_at,omitempty"`
	LastLocation    *GPSLocation    `json:"last_location,omitempty"`
	LastReadingAt   *time.Time      `json:"last_reading_at,omitempty"`
	TotalReadings   int64           `json:"total_readings"`
	ErrorCount      int64           `json:"error_count"`
	LastError       string          `json:"last_error,omitempty"`
	CreatedAt       time.Time       `json:"created_at"`
	UpdatedAt       time.Time       `json:"updated_at"`
	DeletedAt       *time.Time      `json:"deleted_at,omitempty"`
}

func NewDevice(tenantID uuid.UUID, deviceID DeviceID, name string, deviceType DeviceType) (*Device, error) {
	if name == "" {
		return nil, ErrValidation("domain.NewDevice", "device name is required", nil)
	}
	if !deviceType.Valid() {
		return nil, ErrValidation("domain.NewDevice", "invalid device type", nil).
			WithDetail("type", deviceType.String())
	}
	if !deviceID.Valid() {
		return nil, ErrValidation("domain.NewDevice", "invalid device ID", nil).
			WithDetail("device_id", deviceID.String())
	}

	now := time.Now().UTC()
	return &Device{
		ID:            uuid.New(),
		TenantID:      tenantID,
		DeviceID:      deviceID,
		Name:          name,
		Type:          deviceType,
		Protocol:      deviceType.DefaultProtocol(),
		Status:        DeviceStatusProvisioning,
		Config:        json.RawMessage("{}"),
		TotalReadings: 0,
		ErrorCount:    0,
		CreatedAt:     now,
		UpdatedAt:     now,
	}, nil
}

func (d *Device) AssignToVehicle(vehicleID uuid.UUID) {
	d.VehicleID = &vehicleID
	d.UpdatedAt = time.Now().UTC()
}

func (d *Device) UnassignFromVehicle() {
	d.VehicleID = nil
	d.UpdatedAt = time.Now().UTC()
}

func (d *Device) AssignToFleet(fleetID uuid.UUID) {
	d.FleetID = &fleetID
	d.UpdatedAt = time.Now().UTC()
}

func (d *Device) UpdateStatus(status DeviceStatus) {
	d.Status = status
	d.UpdatedAt = time.Now().UTC()
}

func (d *Device) RecordReading(location *GPSLocation) {
	now := time.Now().UTC()
	d.LastSeenAt = &now
	d.LastReadingAt = &now
	d.TotalReadings++
	if location != nil {
		d.LastLocation = location
	}
	d.UpdatedAt = now
}

func (d *Device) RecordError(errMsg string) {
	d.ErrorCount++
	d.LastError = errMsg
	d.Status = DeviceStatusError
	d.UpdatedAt = time.Now().UTC()
}

func (d *Device) UpdateFirmware(version string) {
	d.FirmwareVersion = version
	d.UpdatedAt = time.Now().UTC()
}

func (d *Device) UpdateConfig(config json.RawMessage) {
	d.Config = config
	d.UpdatedAt = time.Now().UTC()
}

func (d *Device) SoftDelete() {
	now := time.Now().UTC()
	d.DeletedAt = &now
	d.Status = DeviceStatusDecommissioned
	d.UpdatedAt = now
}

func (d *Device) IsDeleted() bool {
	return d.DeletedAt != nil
}

func (d *Device) IsOnline() bool {
	return d.Status == DeviceStatusOnline && d.LastSeenAt != nil &&
		time.Since(*d.LastSeenAt) < 10*time.Minute
}

func (d *Device) CanReceiveCommands() bool {
	return d.Status == DeviceStatusOnline || d.Status == DeviceStatusProvisioning
}

// =============================================================================
// GEOFENCE ENTITY
// =============================================================================

type Geofence struct {
	ID          uuid.UUID    `json:"id"`
	TenantID    uuid.UUID    `json:"tenant_id"`
	FleetID     *uuid.UUID   `json:"fleet_id,omitempty"`
	Name        string       `json:"name"`
	Description string       `json:"description,omitempty"`
	Type        GeofenceType `json:"type"`
	// Circle: center + radius
	Center *GPSLocation `json:"center,omitempty"`
	Radius float64      `json:"radius,omitempty"` // meters
	// Polygon: vertices
	Vertices []GPSLocation `json:"vertices,omitempty"`
	// Corridor: route + buffer
	RouteID *uuid.UUID `json:"route_id,omitempty"`
	Buffer  float64    `json:"buffer,omitempty"` // meters
	// Common
	SpeedLimit *float64          `json:"speed_limit,omitempty"` // km/h
	IsActive   bool              `json:"is_active"`
	EventTypes []GeofenceEvent   `json:"event_types"`          // ENTER, EXIT, DWELL, SPEEDING
	DwellTime  int               `json:"dwell_time,omitempty"` // seconds for DWELL event
	Metadata   map[string]string `json:"metadata,omitempty"`
	CreatedAt  time.Time         `json:"created_at"`
	UpdatedAt  time.Time         `json:"updated_at"`
	DeletedAt  *time.Time        `json:"deleted_at,omitempty"`
}

func NewGeofence(tenantID uuid.UUID, name string, geofenceType GeofenceType) (*Geofence, error) {
	if name == "" {
		return nil, ErrValidation("domain.NewGeofence", "geofence name is required", nil)
	}
	if !geofenceType.Valid() {
		return nil, ErrValidation("domain.NewGeofence", "invalid geofence type", nil).
			WithDetail("type", geofenceType.String())
	}

	now := time.Now().UTC()
	return &Geofence{
		ID:         uuid.New(),
		TenantID:   tenantID,
		Name:       name,
		Type:       geofenceType,
		IsActive:   true,
		EventTypes: []GeofenceEvent{GeofenceEventEnter, GeofenceEventExit},
		CreatedAt:  now,
		UpdatedAt:  now,
	}, nil
}

func (g *Geofence) SetCircle(center GPSLocation, radius float64) error {
	if g.Type != GeofenceTypeCircle {
		return ErrValidation("domain.Geofence.SetCircle", "geofence is not a circle type", nil)
	}
	if radius <= 0 {
		return ErrValidation("domain.Geofence.SetCircle", "radius must be positive", nil).
			WithDetail("radius", radius)
	}
	centerCopy := center
	g.Center = &centerCopy
	g.Radius = radius
	g.UpdatedAt = time.Now().UTC()
	return nil
}

func (g *Geofence) SetPolygon(vertices []GPSLocation) error {
	if g.Type != GeofenceTypePolygon {
		return ErrValidation("domain.Geofence.SetPolygon", "geofence is not a polygon type", nil)
	}
	if len(vertices) < 3 {
		return ErrValidation("domain.Geofence.SetPolygon", "polygon must have at least 3 vertices", nil).
			WithDetail("vertices_count", len(vertices))
	}
	g.Vertices = vertices
	g.UpdatedAt = time.Now().UTC()
	return nil
}

func (g *Geofence) SetCorridor(routeID uuid.UUID, buffer float64) error {
	if g.Type != GeofenceTypeCorridor {
		return ErrValidation("domain.Geofence.SetCorridor", "geofence is not a corridor type", nil)
	}
	if buffer <= 0 {
		return ErrValidation("domain.Geofence.SetCorridor", "buffer must be positive", nil).
			WithDetail("buffer", buffer)
	}
	g.RouteID = &routeID
	g.Buffer = buffer
	g.UpdatedAt = time.Now().UTC()
	return nil
}

func (g *Geofence) AddEventType(event GeofenceEvent) {
	if !event.Valid() {
		return
	}
	for _, e := range g.EventTypes {
		if e == event {
			return
		}
	}
	g.EventTypes = append(g.EventTypes, event)
	g.UpdatedAt = time.Now().UTC()
}

func (g *Geofence) RemoveEventType(event GeofenceEvent) {
	for i, e := range g.EventTypes {
		if e == event {
			g.EventTypes = append(g.EventTypes[:i], g.EventTypes[i+1:]...)
			break
		}
	}
	g.UpdatedAt = time.Now().UTC()
}

func (g *Geofence) ContainsLocation(loc GPSLocation) bool {
	if !g.IsActive {
		return false
	}

	switch g.Type {
	case GeofenceTypeCircle:
		if g.Center == nil {
			return false
		}
		return g.Center.DistanceTo(loc) <= g.Radius

	case GeofenceTypePolygon:
		if len(g.Vertices) < 3 {
			return false
		}
		return pointInPolygon(loc, g.Vertices)

	case GeofenceTypeCorridor:
		// Simplified: check if near any vertex of the route
		// In production, would use proper corridor geometry
		return false

	default:
		return false
	}
}

func (g *Geofence) SetSpeedLimit(limit float64) error {
	if limit <= 0 {
		return ErrValidation("domain.Geofence.SetSpeedLimit", "speed limit must be positive", nil).
			WithDetail("limit", limit)
	}
	g.SpeedLimit = &limit
	g.UpdatedAt = time.Now().UTC()
	return nil
}

func (g *Geofence) SetDwellTime(seconds int) error {
	if seconds <= 0 {
		return ErrValidation("domain.Geofence.SetDwellTime", "dwell time must be positive", nil).
			WithDetail("seconds", seconds)
	}
	hasDwell := false
	for _, e := range g.EventTypes {
		if e == GeofenceEventDwell {
			hasDwell = true
			break
		}
	}
	if !hasDwell {
		g.EventTypes = append(g.EventTypes, GeofenceEventDwell)
	}
	g.DwellTime = seconds
	g.UpdatedAt = time.Now().UTC()
	return nil
}

func (g *Geofence) SoftDelete() {
	now := time.Now().UTC()
	g.DeletedAt = &now
	g.IsActive = false
	g.UpdatedAt = now
}

func (g *Geofence) IsDeleted() bool {
	return g.DeletedAt != nil
}

// Point-in-polygon algorithm (ray casting)
func pointInPolygon(point GPSLocation, vertices []GPSLocation) bool {
	inside := false
	n := len(vertices)
	for i, j := 0, n-1; i < n; j = i {
		vi := vertices[i]
		vj := vertices[j]
		intersect := ((vi.Longitude > point.Longitude) != (vj.Longitude > point.Longitude)) &&
			(point.Latitude < (vj.Latitude-vi.Latitude)*(point.Longitude-vi.Longitude)/(vj.Longitude-vi.Longitude)+vi.Latitude)
		if intersect {
			inside = !inside
		}
	}
	return inside
}

// =============================================================================
// ROUTE ENTITY
// =============================================================================

type Route struct {
	ID                uuid.UUID     `json:"id"`
	TenantID          uuid.UUID     `json:"tenant_id"`
	FleetID           *uuid.UUID    `json:"fleet_id,omitempty"`
	Name              string        `json:"name"`
	Description       string        `json:"description,omitempty"`
	Waypoints         []GPSLocation `json:"waypoints"`          // ordered waypoints
	TotalDistance     float64       `json:"total_distance"`     // meters
	EstimatedDuration int           `json:"estimated_duration"` // seconds
	IsActive          bool          `json:"is_active"`
	CreatedAt         time.Time     `json:"created_at"`
	UpdatedAt         time.Time     `json:"updated_at"`
	DeletedAt         *time.Time    `json:"deleted_at,omitempty"`
}

func NewRoute(tenantID uuid.UUID, name string, waypoints []GPSLocation) (*Route, error) {
	if name == "" {
		return nil, ErrValidation("domain.NewRoute", "route name is required", nil)
	}
	if len(waypoints) < 2 {
		return nil, ErrValidation("domain.NewRoute", "route must have at least 2 waypoints", nil).
			WithDetail("waypoints_count", len(waypoints))
	}

	now := time.Now().UTC()
	distance := 0.0
	for i := 1; i < len(waypoints); i++ {
		distance += waypoints[i-1].DistanceTo(waypoints[i])
	}

	return &Route{
		ID:            uuid.New(),
		TenantID:      tenantID,
		Name:          name,
		Waypoints:     waypoints,
		TotalDistance: distance,
		IsActive:      true,
		CreatedAt:     now,
		UpdatedAt:     now,
	}, nil
}

func (r *Route) SoftDelete() {
	now := time.Now().UTC()
	r.DeletedAt = &now
	r.IsActive = false
	r.UpdatedAt = now
}

// =============================================================================
// TRIP ENTITY
// =============================================================================

type TripStatus string

const (
	TripStatusPlanned    TripStatus = "PLANNED"
	TripStatusInProgress TripStatus = "IN_PROGRESS"
	TripStatusCompleted  TripStatus = "COMPLETED"
	TripStatusCancelled  TripStatus = "CANCELLED"
)

type Trip struct {
	ID            uuid.UUID    `json:"id"`
	TenantID      uuid.UUID    `json:"tenant_id"`
	VehicleID     uuid.UUID    `json:"vehicle_id"`
	DriverID      *uuid.UUID   `json:"driver_id,omitempty"`
	RouteID       *uuid.UUID   `json:"route_id,omitempty"`
	Name          string       `json:"name"`
	Status        TripStatus   `json:"status"`
	StartLocation GPSLocation  `json:"start_location"`
	EndLocation   *GPSLocation `json:"end_location,omitempty"`
	StartTime     time.Time    `json:"start_time"`
	EndTime       *time.Time   `json:"end_time,omitempty"`
	Distance      float64      `json:"distance"`      // meters
	Duration      int64        `json:"duration"`      // seconds
	AvgSpeed      float64      `json:"avg_speed"`     // km/h
	MaxSpeed      float64      `json:"max_speed"`     // km/h
	FuelConsumed  float64      `json:"fuel_consumed"` // liters
	IdleTime      int64        `json:"idle_time"`     // seconds
	HarshEvents   int          `json:"harsh_events_count"`
	CreatedAt     time.Time    `json:"created_at"`
	UpdatedAt     time.Time    `json:"updated_at"`
	DeletedAt     *time.Time   `json:"deleted_at,omitempty"`
}

func NewTrip(tenantID, vehicleID uuid.UUID, name string, startLocation GPSLocation) (*Trip, error) {
	if name == "" {
		return nil, ErrValidation("domain.NewTrip", "trip name is required", nil)
	}
	if !startLocation.Valid() {
		return nil, ErrValidation("domain.NewTrip", "invalid start location", nil)
	}

	now := time.Now().UTC()
	return &Trip{
		ID:            uuid.New(),
		TenantID:      tenantID,
		VehicleID:     vehicleID,
		Name:          name,
		Status:        TripStatusPlanned,
		StartLocation: startLocation,
		StartTime:     now,
		CreatedAt:     now,
		UpdatedAt:     now,
	}, nil
}

func (t *Trip) Start() error {
	if t.Status != TripStatusPlanned {
		return ErrValidation("domain.Trip.Start", "trip can only be started from PLANNED status", nil).
			WithDetail("current_status", string(t.Status))
	}
	t.Status = TripStatusInProgress
	t.StartTime = time.Now().UTC()
	t.UpdatedAt = time.Now().UTC()
	return nil
}

func (t *Trip) Complete(endLocation GPSLocation, distance float64, fuelConsumed float64, idleTime int64, harshEvents int) error {
	if t.Status != TripStatusInProgress {
		return ErrValidation("domain.Trip.Complete", "trip can only be completed from IN_PROGRESS status", nil).
			WithDetail("current_status", string(t.Status))
	}
	if !endLocation.Valid() {
		return ErrValidation("domain.Trip.Complete", "invalid end location", nil)
	}

	now := time.Now().UTC()
	t.Status = TripStatusCompleted
	t.EndLocation = &endLocation
	t.EndTime = &now
	t.Distance = distance
	t.Duration = int64(now.Sub(t.StartTime).Seconds())
	if t.Duration > 0 {
		t.AvgSpeed = (distance / 1000) / (float64(t.Duration) / 3600) // km/h
	}
	t.FuelConsumed = fuelConsumed
	t.IdleTime = idleTime
	t.HarshEvents = harshEvents
	t.UpdatedAt = now
	return nil
}

func (t *Trip) Cancel(reason string) error {
	if t.Status == TripStatusCompleted || t.Status == TripStatusCancelled {
		return ErrValidation("domain.Trip.Cancel", "trip already in final state", nil).
			WithDetail("current_status", string(t.Status))
	}
	t.Status = TripStatusCancelled
	t.UpdatedAt = time.Now().UTC()
	return nil
}

func (t *Trip) SoftDelete() {
	now := time.Now().UTC()
	t.DeletedAt = &now
	t.UpdatedAt = now
}

// =============================================================================
// ALERT ENTITY
// =============================================================================

type AlertSeverity string

const (
	AlertSeverityInfo     AlertSeverity = "INFO"
	AlertSeverityWarning  AlertSeverity = "WARNING"
	AlertSeverityCritical AlertSeverity = "CRITICAL"
)

func ParseAlertSeverity(s string) (AlertSeverity, error) {
	switch strings.ToUpper(strings.TrimSpace(s)) {
	case "INFO":
		return AlertSeverityInfo, nil
	case "WARNING", "WARN":
		return AlertSeverityWarning, nil
	case "CRITICAL", "CRIT":
		return AlertSeverityCritical, nil
	default:
		return "", shared.NewValidationError("domain.ParseAlertSeverity", "invalid alert severity", nil).
			WithDetail("value", s)
	}
}

func (as AlertSeverity) String() string {
	return string(as)
}

func (as AlertSeverity) Valid() bool {
	switch as {
	case AlertSeverityInfo, AlertSeverityWarning, AlertSeverityCritical:
		return true
	default:
		return false
	}
}

type AlertStatus string

const (
	AlertStatusActive       AlertStatus = "ACTIVE"
	AlertStatusAcknowledged AlertStatus = "ACKNOWLEDGED"
	AlertStatusResolved     AlertStatus = "RESOLVED"
	AlertStatusDismissed    AlertStatus = "DISMISSED"
)

type Alert struct {
	ID             uuid.UUID         `json:"id"`
	TenantID       uuid.UUID         `json:"tenant_id"`
	VehicleID      *uuid.UUID        `json:"vehicle_id,omitempty"`
	DeviceID       *uuid.UUID        `json:"device_id,omitempty"`
	GeofenceID     *uuid.UUID        `json:"geofence_id,omitempty"`
	RouteID        *uuid.UUID        `json:"route_id,omitempty"`
	Type           string            `json:"type"`     // geofence, harsh_event, dtc, speed, custom
	SubType        string            `json:"sub_type"` // enter, exit, hard_braking, dtc_p0300, etc
	Severity       AlertSeverity     `json:"severity"`
	Status         AlertStatus       `json:"status"`
	Title          string            `json:"title"`
	Message        string            `json:"message"`
	Location       *GPSLocation      `json:"location,omitempty"`
	TriggeredAt    time.Time         `json:"triggered_at"`
	AcknowledgedAt *time.Time        `json:"acknowledged_at,omitempty"`
	AcknowledgedBy *uuid.UUID        `json:"acknowledged_by,omitempty"`
	ResolvedAt     *time.Time        `json:"resolved_at,omitempty"`
	ResolvedBy     *uuid.UUID        `json:"resolved_by,omitempty"`
	Metadata       map[string]string `json:"metadata,omitempty"`
	CreatedAt      time.Time         `json:"created_at"`
	UpdatedAt      time.Time         `json:"updated_at"`
}

func NewAlert(
	tenantID uuid.UUID,
	alertType, subType string,
	severity AlertSeverity,
	title, message string,
	location *GPSLocation,
) *Alert {
	now := time.Now().UTC()
	return &Alert{
		ID:          uuid.New(),
		TenantID:    tenantID,
		Type:        alertType,
		SubType:     subType,
		Severity:    severity,
		Status:      AlertStatusActive,
		Title:       title,
		Message:     message,
		Location:    location,
		TriggeredAt: now,
		CreatedAt:   now,
		UpdatedAt:   now,
	}
}

func (a *Alert) Acknowledge(userID uuid.UUID) error {
	if a.Status != AlertStatusActive {
		return ErrValidation("domain.Alert.Acknowledge", "alert is not active", nil).
			WithDetail("current_status", string(a.Status))
	}
	now := time.Now().UTC()
	a.Status = AlertStatusAcknowledged
	a.AcknowledgedAt = &now
	a.AcknowledgedBy = &userID
	a.UpdatedAt = now
	return nil
}

func (a *Alert) Resolve(userID uuid.UUID) error {
	if a.Status == AlertStatusResolved || a.Status == AlertStatusDismissed {
		return ErrValidation("domain.Alert.Resolve", "alert already in final state", nil).
			WithDetail("current_status", string(a.Status))
	}
	now := time.Now().UTC()
	a.Status = AlertStatusResolved
	a.ResolvedAt = &now
	a.ResolvedBy = &userID
	a.UpdatedAt = now
	return nil
}

func (a *Alert) Dismiss(userID uuid.UUID) error {
	if a.Status == AlertStatusResolved || a.Status == AlertStatusDismissed {
		return ErrValidation("domain.Alert.Dismiss", "alert already in final state", nil).
			WithDetail("current_status", string(a.Status))
	}
	now := time.Now().UTC()
	a.Status = AlertStatusDismissed
	a.ResolvedAt = &now
	a.ResolvedBy = &userID
	a.UpdatedAt = now
	return nil
}

func (a *Alert) IsActive() bool {
	return a.Status == AlertStatusActive || a.Status == AlertStatusAcknowledged
}

// =============================================================================
// DRIVING SCORE ENTITY
// =============================================================================

type DrivingScore struct {
	ID                uuid.UUID  `json:"id"`
	TenantID          uuid.UUID  `json:"tenant_id"`
	VehicleID         uuid.UUID  `json:"vehicle_id"`
	DriverID          *uuid.UUID `json:"driver_id,omitempty"`
	PeriodStart       time.Time  `json:"period_start"`
	PeriodEnd         time.Time  `json:"period_end"`
	OverallScore      float64    `json:"overall_score"` // 0-100
	SpeedScore        float64    `json:"speed_score"`
	BrakingScore      float64    `json:"braking_score"`
	AccelerationScore float64    `json:"acceleration_score"`
	CorneringScore    float64    `json:"cornering_score"`
	IdleScore         float64    `json:"idle_score"`
	TotalDistance     float64    `json:"total_distance"` // km
	TotalTrips        int        `json:"total_trips"`
	TotalDuration     int64      `json:"total_duration"` // seconds
	HarshBrakingCount int        `json:"harsh_braking_count"`
	HarshAccelCount   int        `json:"harsh_accel_count"`
	HarshCornerCount  int        `json:"harsh_corner_count"`
	SpeedingCount     int        `json:"speeding_count"`
	IdleTime          int64      `json:"idle_time"` // seconds
	CreatedAt         time.Time  `json:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at"`
}

func NewDrivingScore(tenantID, vehicleID uuid.UUID, periodStart, periodEnd time.Time) *DrivingScore {
	now := time.Now().UTC()
	return &DrivingScore{
		ID:                uuid.New(),
		TenantID:          tenantID,
		VehicleID:         vehicleID,
		PeriodStart:       periodStart,
		PeriodEnd:         periodEnd,
		OverallScore:      100.0,
		SpeedScore:        100.0,
		BrakingScore:      100.0,
		AccelerationScore: 100.0,
		CorneringScore:    100.0,
		IdleScore:         100.0,
		CreatedAt:         now,
		UpdatedAt:         now,
	}
}

// =============================================================================
// TRIP STATS
// =============================================================================

type TripStats struct {
	TotalTrips       int     `json:"total_trips"`
	TotalDistance    float64 `json:"total_distance"` // km
	TotalDuration    int64   `json:"total_duration"` // seconds
	TotalFuel        float64 `json:"total_fuel"`     // liters
	AvgSpeed         float64 `json:"avg_speed"`
	MaxSpeed         float64 `json:"max_speed"`
	TotalIdleTime    int64   `json:"total_idle_time"`
	TotalHarshEvents int     `json:"total_harsh_events"`
}

func (ds *DrivingScore) CalculateOverall() {
	ds.OverallScore = (ds.SpeedScore + ds.BrakingScore + ds.AccelerationScore +
		ds.CorneringScore + ds.IdleScore) / 5.0
	if ds.OverallScore < 0 {
		ds.OverallScore = 0
	}
	if ds.OverallScore > 100 {
		ds.OverallScore = 100
	}
	ds.UpdatedAt = time.Now().UTC()
}

// =============================================================================
// ERROR HELPERS
// =============================================================================

func ErrValidation(op, message string, err error) *shared.AppError {
	return shared.NewValidationError(op, message, err)
}
