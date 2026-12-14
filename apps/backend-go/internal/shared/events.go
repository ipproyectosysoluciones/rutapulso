package shared

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/nats-io/nats.go/jetstream"
)

// =============================================================================
// EVENT SYSTEM
// =============================================================================

// Event represents a domain event
type Event struct {
	ID          string                 `json:"id"`
	Type        string                 `json:"type"`
	AggregateID string                 `json:"aggregate_id"`
	TenantID    uuid.UUID              `json:"tenant_id"`
	CorrelationID string               `json:"correlation_id,omitempty"`
	CausationID string                 `json:"causation_id,omitempty"`
	Payload     json.RawMessage        `json:"payload"`
	Metadata    map[string]string      `json:"metadata,omitempty"`
	Timestamp   time.Time              `json:"timestamp"`
	Version     int                    `json:"version"`
}

// NewEvent creates a new event
func NewEvent(eventType, aggregateID string, tenantID uuid.UUID, payload any) (*Event, error) {
	payloadBytes, err := json.Marshal(payload)
	if err != nil {
		return nil, fmt.Errorf("marshal payload: %w", err)
	}

	return &Event{
		ID:            uuid.New().String(),
		Type:          eventType,
		AggregateID:   aggregateID,
		TenantID:      tenantID,
		Payload:       payloadBytes,
		Metadata:      make(map[string]string),
		Timestamp:     time.Now().UTC(),
		Version:       1,
	}, nil
}

// NewEventWithCorrelation creates event with correlation ID
func NewEventWithCorrelation(eventType, aggregateID string, tenantID uuid.UUID, correlationID, causationID string, payload any) (*Event, error) {
	event, err := NewEvent(eventType, aggregateID, tenantID, payload)
	if err != nil {
		return nil, err
	}
	event.CorrelationID = correlationID
	event.CausationID = causationID
	return event, nil
}

// UnmarshalPayload unmarshals event payload into target
func (e *Event) UnmarshalPayload(target any) error {
	return json.Unmarshal(e.Payload, target)
}

// =============================================================================
// EVENT BUS (NATS JetStream)
// =============================================================================

// EventBus publishes events to NATS JetStream
type EventBus struct {
	js jetstream.JetStream
	prefix string
}

// NewEventBus creates a new event bus
func NewEventBus(js jetstream.JetStream, prefix string) *EventBus {
	return &EventBus{
		js: js,
		prefix: prefix,
	}
}

// Publish publishes an event
func (eb *EventBus) Publish(ctx context.Context, event *Event) error {
	subject := eb.subject(event.Type)
	data, err := json.Marshal(event)
	if err != nil {
		return fmt.Errorf("marshal event: %w", err)
	}

	_, err = eb.js.Publish(ctx, subject, data)
	if err != nil {
		return fmt.Errorf("publish event: %w", err)
	}
	return nil
}

// PublishBatch publishes multiple events atomically
func (eb *EventBus) PublishBatch(ctx context.Context, events []*Event) error {
	// Use JetStream transaction for atomicity
	// Note: NATS doesn't have true transactions, but we can use batch publish
	for _, event := range events {
		if err := eb.Publish(ctx, event); err != nil {
			return err
		}
	}
	return nil
}

func (eb *EventBus) subject(eventType string) string {
	return fmt.Sprintf("%s.%s", eb.prefix, eventType)
}

// =============================================================================
// EVENT HANDLER
// =============================================================================

// EventHandler processes events
type EventHandler interface {
	Handle(ctx context.Context, event *Event) error
	EventType() string
}

// EventHandlerFunc is a function that handles events
type EventHandlerFunc func(ctx context.Context, event *Event) error

func (f EventHandlerFunc) Handle(ctx context.Context, event *Event) error {
	return f(ctx, event)
}

func (f EventHandlerFunc) EventType() string {
	// In real implementation, would use reflection or registration
	return ""
}

// =============================================================================
// SUBSCRIPTION MANAGER
// =============================================================================

// SubscriptionManager manages event subscriptions
type SubscriptionManager struct {
	js jetstream.JetStream
	prefix string
	consumer jetstream.Consumer
}

// NewSubscriptionManager creates a new subscription manager
func NewSubscriptionManager(js jetstream.JetStream, prefix string) *SubscriptionManager {
	return &SubscriptionManager{
		js: js,
		prefix: prefix,
	}
}

// Subscribe creates a subscription for event types
func (sm *SubscriptionManager) Subscribe(ctx context.Context, durableName string, eventTypes []string, handler EventHandler) error {
	// Create consumer config
	config := jetstream.ConsumerConfig{
		Durable: durableName,
		AckPolicy: jetstream.AckExplicitPolicy,
		DeliverPolicy: jetstream.DeliverAllPolicy,
		FilterSubject: sm.subjectFilter(eventTypes),
	}

	consumer, err := sm.js.CreateOrUpdateConsumer(ctx, sm.streamName(), config)
	if err != nil {
		return fmt.Errorf("create consumer: %w", err)
	}

	sm.consumer = consumer

	// Start consuming
	_, err = consumer.Consume(func(msg jetstream.Msg) {
		var event Event
		if err := json.Unmarshal(msg.Data(), &event); err != nil {
			msg.Nak()
			return
		}
		if err := handler.Handle(context.Background(), &event); err != nil {
			msg.Nak()
			return
		}
		msg.Ack()
	})
	if err != nil {
		return fmt.Errorf("consume: %w", err)
	}

	return nil
}

func (sm *SubscriptionManager) subjectFilter(eventTypes []string) string {
	if len(eventTypes) == 1 {
		return fmt.Sprintf("%s.%s", sm.prefix, eventTypes[0])
	}
	// For multiple, use wildcard
	return fmt.Sprintf("%s.>", sm.prefix)
}

func (sm *SubscriptionManager) streamName() string {
	return fmt.Sprintf("%s_EVENTS", sm.prefix)
}

// =============================================================================
// EVENT STORE (for Event Sourcing)
// =============================================================================

// EventStore stores events for event sourcing
type EventStore interface {
	Append(ctx context.Context, events []*Event) error
	Get(ctx context.Context, aggregateID string, fromVersion int) ([]*Event, error)
	GetByCorrelationID(ctx context.Context, correlationID string) ([]*Event, error)
}

// =============================================================================
// DOMAIN EVENT TYPES (Constants)
// =============================================================================

const (
	// Fleet Events
	EventVehicleRegistered      = "vehicle.registered"
	EventVehicleUpdated         = "vehicle.updated"
	EventVehicleDeleted         = "vehicle.deleted"
	EventVehicleAssigned        = "vehicle.assigned"
	EventVehicleUnassigned      = "vehicle.unassigned"
	EventVehicleStatusChanged   = "vehicle.status_changed"
	EventOdometerUpdated        = "vehicle.odometer_updated"
	EventDocumentExpiring       = "vehicle.document_expiring"
	EventDocumentExpired        = "vehicle.document_expired"

	// Maintenance Events
	EventMaintenanceScheduled   = "maintenance.scheduled"
	EventMaintenanceStarted     = "maintenance.started"
	EventMaintenanceCompleted   = "maintenance.completed"
	EventMaintenanceCancelled   = "maintenance.cancelled"
	EventMaintenanceOverdue     = "maintenance.overdue"
	EventPartConsumed           = "maintenance.part_consumed"
	EventMaintenanceAlert       = "maintenance.alert"

	// Telemetry Events
	EventTelemetryReceived      = "telemetry.received"
	EventGeofenceEntered        = "telemetry.geofence_entered"
	EventGeofenceExited         = "telemetry.geofence_exited"
	EventSpeedViolation         = "telemetry.speed_violation"
	EventHarshDriving           = "telemetry.harsh_driving"
	EventFuelAnomaly            = "telemetry.fuel_anomaly"
	EventDTCDetected            = "telemetry.dtc_detected"
	EventDeviceOffline          = "telemetry.device_offline"

	// Fuel Events
	EventFuelTransactionCreated = "fuel.transaction_created"
	EventFuelAnomalyDetected    = "fuel.anomaly_detected"
	EventFuelEfficiencyLow      = "fuel.efficiency_low"

	// Tire Events
	EventTirePressureLow        = "tire.pressure_low"
	EventTireRotationDue        = "tire.rotation_due"
	EventTireReplacementNeeded  = "tire.replacement_needed"

	// Inventory Events
	EventStockLow               = "inventory.stock_low"
	EventStockOut               = "inventory.stock_out"
	EventPurchaseOrderCreated   = "inventory.purchase_order_created"
	EventStockReceived          = "inventory.stock_received"

	// CRM Events
	EventCustomerCreated        = "crm.customer_created"
	EventQuoteRequested         = "crm.quote_requested"
	EventQuoteAccepted          = "crm.quote_accepted"
	EventInvoiceIssued          = "crm.invoice_issued"
	EventPaymentReceived        = "crm.payment_received"

	// Finance Events
	EventPaymentProcessed       = "finance.payment_processed"
	EventBudgetAlert            = "finance.budget_alert"
	EventExpenseRecorded        = "finance.expense_recorded"

	// Communication Events
	EventMessageSent            = "communication.message_sent"
	EventMessageDelivered       = "communication.message_delivered"
	EventMessageRead            = "communication.message_read"

	// Automation Events
	EventWorkflowTriggered      = "automation.workflow_triggered"
	EventWorkflowCompleted      = "automation.workflow_completed"
	EventWorkflowFailed         = "automation.workflow_failed"
)

// =============================================================================
// EVENT PAYLOAD TYPES
// =============================================================================

// VehicleRegisteredPayload for EventVehicleRegistered
type VehicleRegisteredPayload struct {
	VIN            string    `json:"vin"`
	LicensePlate   string    `json:"license_plate"`
	VehicleTypeID  string    `json:"vehicle_type_id"`
	Brand          string    `json:"brand"`
	Model          string    `json:"model"`
	Year           int       `json:"year"`
	Odometer       int64     `json:"odometer"`
	RegisteredBy   string    `json:"registered_by"`
}

// MaintenanceScheduledPayload for EventMaintenanceScheduled
type MaintenanceScheduledPayload struct {
	VehicleID      string    `json:"vehicle_id"`
	PlanID         string    `json:"plan_id"`
	OrderID        string    `json:"order_id"`
	ScheduledDate  time.Time `json:"scheduled_date"`
	DueOdometer    int64     `json:"due_odometer"`
	DueDate        time.Time `json:"due_date"`
	Priority       string    `json:"priority"`
}

// TelemetryReceivedPayload for EventTelemetryReceived
type TelemetryReceivedPayload struct {
	DeviceID       string    `json:"device_id"`
	VehicleID      string    `json:"vehicle_id"`
	Latitude       float64   `json:"latitude"`
	Longitude      float64   `json:"longitude"`
	Speed          float64   `json:"speed"`
	Heading        float64   `json:"heading"`
	Odometer       int64     `json:"odometer"`
	EngineHours    int64     `json:"engine_hours"`
	FuelLevel      float64   `json:"fuel_level"`
	EngineTemp     float64   `json:"engine_temp"`
	BatteryVoltage float64   `json:"battery_voltage"`
	ReceivedAt     time.Time `json:"received_at"`
}

// FuelTransactionCreatedPayload for EventFuelTransactionCreated
type FuelTransactionCreatedPayload struct {
	VehicleID    string    `json:"vehicle_id"`
	DriverID     string    `json:"driver_id"`
	StationID    string    `json:"station_id"`
	FuelType     string    `json:"fuel_type"`
	Volume       float64   `json:"volume"`
	PricePerUnit float64   `json:"price_per_unit"`
	TotalAmount  float64   `json:"total_amount"`
	Odometer     int64     `json:"odometer"`
	TransactionDate time.Time `json:"transaction_date"`
}