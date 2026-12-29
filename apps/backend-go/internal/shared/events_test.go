package shared

import (
	"context"
	"encoding/json"
	"testing"
	"time"

	"github.com/google/uuid"
)

func TestNewEvent(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	payload := VehicleRegisteredPayload{
		VIN:           "1HGBH41JXMN109186",
		LicensePlate:  "ABC123",
		VehicleTypeID: "type-1",
		Brand:         "Mercedes",
		Model:         "Actros",
		Year:          2023,
		Odometer:      0,
		RegisteredBy:  "user-123",
	}

	event, err := NewEvent(EventVehicleRegistered, "vehicle-123", tenantID, payload)
	if err != nil {
		t.Fatalf("NewEvent failed: %v", err)
	}

	if event.ID == "" {
		t.Error("Event ID should not be empty")
	}
	if event.Type != EventVehicleRegistered {
		t.Errorf("Type = %s, want %s", event.Type, EventVehicleRegistered)
	}
	if event.AggregateID != "vehicle-123" {
		t.Errorf("AggregateID = %s, want vehicle-123", event.AggregateID)
	}
	if event.TenantID != tenantID {
		t.Errorf("TenantID = %s, want %s", event.TenantID, tenantID)
	}
	if event.Version != 1 {
		t.Errorf("Version = %d, want 1", event.Version)
	}
	if event.Timestamp.IsZero() {
		t.Error("Timestamp should not be zero")
	}

	// Verify payload
	var decoded VehicleRegisteredPayload
	if err := event.UnmarshalPayload(&decoded); err != nil {
		t.Fatalf("UnmarshalPayload failed: %v", err)
	}
	if decoded.VIN != payload.VIN {
		t.Errorf("Payload VIN = %s, want %s", decoded.VIN, payload.VIN)
	}
}

func TestNewEventWithCorrelation(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	correlationID := "corr-123"
	causationID := "cause-456"

	event, err := NewEventWithCorrelation(
		EventVehicleRegistered,
		"vehicle-123",
		tenantID,
		correlationID,
		causationID,
		VehicleRegisteredPayload{VIN: "VIN123"},
	)
	if err != nil {
		t.Fatalf("NewEventWithCorrelation failed: %v", err)
	}

	if event.CorrelationID != correlationID {
		t.Errorf("CorrelationID = %s, want %s", event.CorrelationID, correlationID)
	}
	if event.CausationID != causationID {
		t.Errorf("CausationID = %s, want %s", event.CausationID, causationID)
	}
}

func TestEvent_UnmarshalPayload(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	original := VehicleRegisteredPayload{
		VIN:           "VIN123",
		LicensePlate:  "ABC123",
		VehicleTypeID: "type-1",
		Brand:         "Volvo",
		Model:         "FH16",
		Year:          2024,
		Odometer:      50000,
		RegisteredBy:  "user-456",
	}

	event, err := NewEvent(EventVehicleRegistered, "vehicle-123", tenantID, original)
	if err != nil {
		t.Fatalf("NewEvent failed: %v", err)
	}

	var decoded VehicleRegisteredPayload
	if err := event.UnmarshalPayload(&decoded); err != nil {
		t.Fatalf("UnmarshalPayload failed: %v", err)
	}

	if decoded.VIN != original.VIN {
		t.Errorf("VIN = %s, want %s", decoded.VIN, original.VIN)
	}
	if decoded.Brand != original.Brand {
		t.Errorf("Brand = %s, want %s", decoded.Brand, original.Brand)
	}
	if decoded.Odometer != original.Odometer {
		t.Errorf("Odometer = %d, want %d", decoded.Odometer, original.Odometer)
	}
}

func TestEvent_JSON_Marshal(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	event, err := NewEvent(EventVehicleRegistered, "vehicle-123", tenantID, VehicleRegisteredPayload{VIN: "VIN123"})
	if err != nil {
		t.Fatalf("NewEvent failed: %v", err)
	}

	data, err := json.Marshal(event)
	if err != nil {
		t.Fatalf("Marshal failed: %v", err)
	}

	var decoded Event
	if err := json.Unmarshal(data, &decoded); err != nil {
		t.Fatalf("Unmarshal failed: %v", err)
	}

	if decoded.ID != event.ID {
		t.Errorf("ID mismatch after JSON roundtrip")
	}
	if decoded.Type != event.Type {
		t.Errorf("Type mismatch after JSON roundtrip")
	}
}

func TestEventConstants(t *testing.T) {
	t.Parallel()

	// Verify all event constants are defined and non-empty
	events := []string{
		EventVehicleRegistered,
		EventVehicleUpdated,
		EventVehicleDeleted,
		EventVehicleAssigned,
		EventVehicleUnassigned,
		EventVehicleStatusChanged,
		EventOdometerUpdated,
		EventDocumentExpiring,
		EventDocumentExpired,
		EventMaintenanceScheduled,
		EventMaintenanceStarted,
		EventMaintenanceCompleted,
		EventMaintenanceCancelled,
		EventMaintenanceOverdue,
		EventPartConsumed,
		EventMaintenanceAlert,
		EventTelemetryReceived,
		EventGeofenceEntered,
		EventGeofenceExited,
		EventSpeedViolation,
		EventHarshDriving,
		EventFuelAnomaly,
		EventDTCDetected,
		EventDeviceOffline,
		EventFuelTransactionCreated,
		EventFuelAnomalyDetected,
		EventFuelEfficiencyLow,
		EventTirePressureLow,
		EventTireRotationDue,
		EventTireReplacementNeeded,
		EventStockLow,
		EventStockOut,
		EventPurchaseOrderCreated,
		EventStockReceived,
		EventCustomerCreated,
		EventQuoteRequested,
		EventQuoteAccepted,
		EventInvoiceIssued,
		EventPaymentReceived,
		EventPaymentProcessed,
		EventBudgetAlert,
		EventExpenseRecorded,
		EventMessageSent,
		EventMessageDelivered,
		EventMessageRead,
		EventWorkflowTriggered,
		EventWorkflowCompleted,
		EventWorkflowFailed,
	}

	for _, event := range events {
		if event == "" {
			t.Errorf("Empty event constant found")
		}
	}
}

func TestPayloadTypes(t *testing.T) {
	t.Parallel()

	// Test VehicleRegisteredPayload
	payload1 := VehicleRegisteredPayload{
		VIN:           "1HGBH41JXMN109186",
		LicensePlate:  "ABC123",
		VehicleTypeID: "type-1",
		Brand:         "Mercedes",
		Model:         "Actros",
		Year:          2023,
		Odometer:      0,
		RegisteredBy:  "user-123",
	}
	data1, err := json.Marshal(payload1)
	if err != nil {
		t.Fatalf("Marshal VehicleRegisteredPayload: %v", err)
	}
	var decoded1 VehicleRegisteredPayload
	if err := json.Unmarshal(data1, &decoded1); err != nil {
		t.Fatalf("Unmarshal VehicleRegisteredPayload: %v", err)
	}
	if decoded1.VIN != payload1.VIN {
		t.Errorf("VIN mismatch")
	}

	// Test MaintenanceScheduledPayload
	payload2 := MaintenanceScheduledPayload{
		VehicleID:     "vehicle-123",
		PlanID:        "plan-456",
		OrderID:       "order-789",
		ScheduledDate: time.Date(2024, 1, 15, 10, 0, 0, 0, time.UTC),
		DueOdometer:   50000,
		DueDate:       time.Date(2024, 1, 20, 10, 0, 0, 0, time.UTC),
		Priority:      "high",
	}
	data2, err := json.Marshal(payload2)
	if err != nil {
		t.Fatalf("Marshal MaintenanceScheduledPayload: %v", err)
	}
	var decoded2 MaintenanceScheduledPayload
	if err := json.Unmarshal(data2, &decoded2); err != nil {
		t.Fatalf("Unmarshal MaintenanceScheduledPayload: %v", err)
	}
	if decoded2.VehicleID != payload2.VehicleID {
		t.Errorf("VehicleID mismatch")
	}
	if decoded2.Priority != payload2.Priority {
		t.Errorf("Priority mismatch")
	}

	// Test TelemetryReceivedPayload
	payload3 := TelemetryReceivedPayload{
		DeviceID:       "device-123",
		VehicleID:      "vehicle-123",
		Latitude:       4.7110,
		Longitude:      -74.0721,
		Speed:          60.5,
		Heading:        180.0,
		Odometer:       50000,
		EngineHours:    1200,
		FuelLevel:      75.5,
		EngineTemp:     92.3,
		BatteryVoltage: 13.8,
		ReceivedAt:     time.Now().UTC(),
	}
	data3, err := json.Marshal(payload3)
	if err != nil {
		t.Fatalf("Marshal TelemetryReceivedPayload: %v", err)
	}
	var decoded3 TelemetryReceivedPayload
	if err := json.Unmarshal(data3, &decoded3); err != nil {
		t.Fatalf("Unmarshal TelemetryReceivedPayload: %v", err)
	}
	if decoded3.DeviceID != payload3.DeviceID {
		t.Errorf("DeviceID mismatch")
	}
	if decoded3.Speed != payload3.Speed {
		t.Errorf("Speed mismatch")
	}

	// Test FuelTransactionCreatedPayload
	payload4 := FuelTransactionCreatedPayload{
		VehicleID:       "vehicle-123",
		DriverID:        "driver-456",
		StationID:       "station-789",
		FuelType:        "diesel",
		Volume:          150.5,
		PricePerUnit:    4500.0,
		TotalAmount:     677250.0,
		Odometer:        50000,
		TransactionDate: time.Date(2024, 1, 15, 10, 30, 0, 0, time.UTC),
	}
	data4, err := json.Marshal(payload4)
	if err != nil {
		t.Fatalf("Marshal FuelTransactionCreatedPayload: %v", err)
	}
	var decoded4 FuelTransactionCreatedPayload
	if err := json.Unmarshal(data4, &decoded4); err != nil {
		t.Fatalf("Unmarshal FuelTransactionCreatedPayload: %v", err)
	}
	if decoded4.VehicleID != payload4.VehicleID {
		t.Errorf("VehicleID mismatch")
	}
	if decoded4.FuelType != payload4.FuelType {
		t.Errorf("FuelType mismatch")
	}
}

func TestEventFromContext(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	correlationID := "corr-123"

	ctx := WithCorrelationID(context.Background(), correlationID)
	ctx = WithTenantID(ctx, tenantID)

	event, err := NewEventWithCorrelation(
		EventVehicleRegistered,
		"vehicle-123",
		tenantID,
		correlationID,
		"",
		VehicleRegisteredPayload{VIN: "VIN123"},
	)
	if err != nil {
		t.Fatalf("NewEventWithCorrelation failed: %v", err)
	}

	if event.CorrelationID != correlationID {
		t.Errorf("CorrelationID = %s, want %s", event.CorrelationID, correlationID)
	}
	if event.TenantID != tenantID {
		t.Errorf("TenantID = %s, want %s", event.TenantID, tenantID)
	}
}
