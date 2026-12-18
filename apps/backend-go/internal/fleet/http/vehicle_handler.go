package http

import (
	"encoding/json"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/application"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// VehicleHandler handles HTTP requests for vehicles
type VehicleHandler struct {
	useCase *application.VehicleUseCase
}

// NewVehicleHandler creates a new vehicle handler
func NewVehicleHandler(useCase *application.VehicleUseCase) *VehicleHandler {
	return &VehicleHandler{useCase: useCase}
}

// RouteHandler returns the chi router with vehicle routes
func (h *VehicleHandler) RouteHandler() chi.Router {
	r := chi.NewRouter()

	r.Post("/", h.CreateVehicle)
	r.Get("/", h.ListVehicles)
	r.Get("/{id}", h.GetVehicle)
	r.Patch("/{id}", h.UpdateVehicle)
	r.Delete("/{id}", h.DeleteVehicle)
	r.Post("/{id}/odometer", h.UpdateOdometer)

	return r
}

// CreateVehicle handles POST /vehicles
func (h *VehicleHandler) CreateVehicle(w http.ResponseWriter, r *http.Request) {
	var req CreateVehicleRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		shared.WriteErrorResponse(w, shared.NewValidationError("http.CreateVehicle", "invalid request body", err))
		return
	}

	tenantID, err := shared.TenantID(r.Context())
	if err != nil {
		shared.WriteErrorResponse(w, err)
		return
	}

	cmd := application.CreateVehicleCommand{
		TenantID:            tenantID,
		FleetID:             req.FleetID,
		VIN:                 req.VIN,
		LicensePlate:        req.LicensePlate,
		LicensePlateCountry: req.LicensePlateCountry,
		VehicleType:         req.VehicleType,
		Brand:               req.Brand,
		Model:               req.Model,
		Year:                req.Year,
		Engine:              req.Engine,
		Transmission:        req.Transmission,
		TareWeight:          req.TareWeight,
		PayloadCapacity:     req.PayloadCapacity,
		AxleConfig:          req.AxleConfig,
		FuelType:            req.FuelType,
		Color:               req.Color,
		Notes:               req.Notes,
	}

	result, err := h.useCase.CreateVehicle(r.Context(), cmd)
	if err != nil {
		shared.WriteErrorResponse(w, err)
		return
	}

	shared.WriteJSONResponse(w, http.StatusCreated, toVehicleResponse(result.Vehicle))
}

// GetVehicle handles GET /vehicles/{id}
func (h *VehicleHandler) GetVehicle(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		shared.WriteErrorResponse(w, shared.NewValidationError("http.GetVehicle", "invalid vehicle ID", err))
		return
	}

	query := application.GetVehicleQuery{ID: id}
	vehicle, err := h.useCase.GetVehicle(r.Context(), query)
	if err != nil {
		shared.WriteErrorResponse(w, err)
		return
	}

	shared.WriteJSONResponse(w, http.StatusOK, toVehicleResponse(vehicle))
}

// ListVehicles handles GET /vehicles
func (h *VehicleHandler) ListVehicles(w http.ResponseWriter, r *http.Request) {
	filter := parseVehicleFilter(r)
	page := shared.ParsePageRequest(r)

	query := application.ListVehiclesQuery{
		Filter: filter,
		Page:   page,
	}

	response, err := h.useCase.ListVehicles(r.Context(), query)
	if err != nil {
		shared.WriteErrorResponse(w, err)
		return
	}

	// Convert vehicles to response format
	vehicles := make([]VehicleResponse, len(response.Data))
	for i, v := range response.Data {
		vehicles[i] = toVehicleResponse(&v)
	}

	result := shared.PageResponse[VehicleResponse]{
		Data:       vehicles,
		NextCursor: response.NextCursor,
		HasMore:    response.HasMore,
		TotalCount: response.TotalCount,
	}

	shared.WriteJSONResponse(w, http.StatusOK, result)
}

// UpdateVehicle handles PATCH /vehicles/{id}
func (h *VehicleHandler) UpdateVehicle(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		shared.WriteErrorResponse(w, shared.NewValidationError("http.UpdateVehicle", "invalid vehicle ID", err))
		return
	}

	var req UpdateVehicleRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		shared.WriteErrorResponse(w, shared.NewValidationError("http.UpdateVehicle", "invalid request body", err))
		return
	}

	cmd := application.UpdateVehicleCommand{
		ID: id,
	}

	if req.FleetID != nil {
		cmd.FleetID = req.FleetID
	}
	if req.LicensePlate != nil {
		cmd.LicensePlate = req.LicensePlate
	}
	if req.LicensePlateCountry != nil {
		cmd.LicensePlateCountry = req.LicensePlateCountry
	}
	if req.VehicleType != nil {
		cmd.VehicleType = req.VehicleType
	}
	if req.Brand != nil {
		cmd.Brand = req.Brand
	}
	if req.Model != nil {
		cmd.Model = req.Model
	}
	if req.Year != nil {
		cmd.Year = req.Year
	}
	if req.Engine != nil {
		cmd.Engine = req.Engine
	}
	if req.Transmission != nil {
		cmd.Transmission = req.Transmission
	}
	if req.TareWeight != nil {
		cmd.TareWeight = req.TareWeight
	}
	if req.PayloadCapacity != nil {
		cmd.PayloadCapacity = req.PayloadCapacity
	}
	if req.AxleConfig != nil {
		cmd.AxleConfig = req.AxleConfig
	}
	if req.FuelType != nil {
		cmd.FuelType = req.FuelType
	}
	if req.Color != nil {
		cmd.Color = req.Color
	}
	if req.Notes != nil {
		cmd.Notes = req.Notes
	}
	if req.Status != nil {
		cmd.Status = req.Status
	}

	vehicle, err := h.useCase.UpdateVehicle(r.Context(), cmd)
	if err != nil {
		shared.WriteErrorResponse(w, err)
		return
	}

	shared.WriteJSONResponse(w, http.StatusOK, toVehicleResponse(vehicle))
}

// DeleteVehicle handles DELETE /vehicles/{id}
func (h *VehicleHandler) DeleteVehicle(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		shared.WriteErrorResponse(w, shared.NewValidationError("http.DeleteVehicle", "invalid vehicle ID", err))
		return
	}

	cmd := application.DeleteVehicleCommand{ID: id}
	if err := h.useCase.DeleteVehicle(r.Context(), cmd); err != nil {
		shared.WriteErrorResponse(w, err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

// UpdateOdometer handles POST /vehicles/{id}/odometer
func (h *VehicleHandler) UpdateOdometer(w http.ResponseWriter, r *http.Request) {
	idStr := chi.URLParam(r, "id")
	id, err := uuid.Parse(idStr)
	if err != nil {
		shared.WriteErrorResponse(w, shared.NewValidationError("http.UpdateOdometer", "invalid vehicle ID", err))
		return
	}

	var req UpdateOdometerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		shared.WriteErrorResponse(w, shared.NewValidationError("http.UpdateOdometer", "invalid request body", err))
		return
	}

	cmd := application.UpdateOdometerCommand{
		VehicleID: id,
		Value:     req.Value,
		Source:    req.Source,
	}

	reading, err := h.useCase.UpdateOdometer(r.Context(), cmd)
	if err != nil {
		shared.WriteErrorResponse(w, err)
		return
	}

	shared.WriteJSONResponse(w, http.StatusOK, toOdometerReadingResponse(reading))
}

// Request/Response types

// CreateVehicleRequest represents the request to create a vehicle
type CreateVehicleRequest struct {
	FleetID             *uuid.UUID `json:"fleet_id,omitempty"`
	VIN                 string     `json:"vin"`
	LicensePlate        string     `json:"license_plate"`
	LicensePlateCountry string     `json:"license_plate_country"`
	VehicleType         string     `json:"vehicle_type"`
	Brand               string     `json:"brand"`
	Model               string     `json:"model"`
	Year                int        `json:"year"`
	Engine              string     `json:"engine,omitempty"`
	Transmission        string     `json:"transmission,omitempty"`
	TareWeight          int64      `json:"tare_weight,omitempty"`
	PayloadCapacity     int64      `json:"payload_capacity,omitempty"`
	AxleConfig          string     `json:"axle_config,omitempty"`
	FuelType            string     `json:"fuel_type,omitempty"`
	Color               string     `json:"color,omitempty"`
	Notes               string     `json:"notes,omitempty"`
}

// UpdateVehicleRequest represents the request to update a vehicle
type UpdateVehicleRequest struct {
	FleetID             *uuid.UUID `json:"fleet_id,omitempty"`
	LicensePlate        *string    `json:"license_plate,omitempty"`
	LicensePlateCountry *string    `json:"license_plate_country,omitempty"`
	VehicleType         *string    `json:"vehicle_type,omitempty"`
	Brand               *string    `json:"brand,omitempty"`
	Model               *string    `json:"model,omitempty"`
	Year                *int       `json:"year,omitempty"`
	Engine              *string    `json:"engine,omitempty"`
	Transmission        *string    `json:"transmission,omitempty"`
	TareWeight          *int64     `json:"tare_weight,omitempty"`
	PayloadCapacity     *int64     `json:"payload_capacity,omitempty"`
	AxleConfig          *string    `json:"axle_config,omitempty"`
	FuelType            *string    `json:"fuel_type,omitempty"`
	Color               *string    `json:"color,omitempty"`
	Notes               *string    `json:"notes,omitempty"`
	Status              *string    `json:"status,omitempty"`
}

// UpdateOdometerRequest represents the request to update odometer
type UpdateOdometerRequest struct {
	Value  int64  `json:"value"`
	Source string `json:"source"`
}

// VehicleResponse represents the HTTP response for a vehicle
type VehicleResponse struct {
	ID                   uuid.UUID  `json:"id"`
	TenantID             uuid.UUID  `json:"tenant_id"`
	FleetID              *uuid.UUID `json:"fleet_id,omitempty"`
	VIN                  string     `json:"vin"`
	LicensePlate         string     `json:"license_plate"`
	LicensePlateCountry  string     `json:"license_plate_country"`
	VehicleType          string     `json:"vehicle_type"`
	Brand                string     `json:"brand"`
	Model                string     `json:"model"`
	Year                 int        `json:"year"`
	Engine               string     `json:"engine,omitempty"`
	Transmission         string     `json:"transmission,omitempty"`
	TareWeight           int64      `json:"tare_weight,omitempty"`
	PayloadCapacity      int64      `json:"payload_capacity,omitempty"`
	AxleConfig           string     `json:"axle_config,omitempty"`
	FuelType             string     `json:"fuel_type,omitempty"`
	Color                string     `json:"color,omitempty"`
	Status               string     `json:"status"`
	Odometer             int64      `json:"odometer"`
	EngineHours          int64      `json:"engine_hours,omitempty"`
	Notes                string     `json:"notes,omitempty"`
	CreatedAt            string     `json:"created_at"`
	UpdatedAt            string     `json:"updated_at"`
	DeletedAt            *string    `json:"deleted_at,omitempty"`
}

// OdometerReadingResponse represents the HTTP response for an odometer reading
type OdometerReadingResponse struct {
	VehicleID uuid.UUID `json:"vehicle_id"`
	Value     int64     `json:"value"`
	Source    string    `json:"source"`
	Timestamp string    `json:"timestamp"`
}

// toVehicleResponse converts a domain vehicle to HTTP response
func toVehicleResponse(v *domain.Vehicle) VehicleResponse {
	resp := VehicleResponse{
		ID:                  v.ID,
		TenantID:            v.TenantID,
		FleetID:             v.FleetID,
		VIN:                 string(v.VIN),
		LicensePlate:        v.LicensePlate.Value,
		LicensePlateCountry: v.LicensePlate.Country,
		VehicleType:         string(v.VehicleType),
		Brand:               v.Brand,
		Model:               v.Model,
		Year:                v.Year,
		Engine:              v.Engine,
		Transmission:        v.Transmission,
		TareWeight:          v.TareWeight,
		PayloadCapacity:     v.PayloadCapacity,
		AxleConfig:          v.AxleConfig,
		FuelType:            v.FuelType,
		Color:               v.Color,
		Status:              string(v.Status),
		Odometer:            v.Odometer,
		EngineHours:         v.EngineHours,
		Notes:               v.Notes,
		CreatedAt:           v.CreatedAt.Format("2006-01-02T15:04:05Z07:00"),
		UpdatedAt:           v.UpdatedAt.Format("2006-01-02T15:04:05Z07:00"),
	}
	if v.DeletedAt != nil {
		deletedAt := v.DeletedAt.Format("2006-01-02T15:04:05Z07:00")
		resp.DeletedAt = &deletedAt
	}
	return resp
}

// toOdometerReadingResponse converts a domain odometer reading to HTTP response
func toOdometerReadingResponse(r *domain.OdometerReading) OdometerReadingResponse {
	return OdometerReadingResponse{
		VehicleID: r.VehicleID,
		Value:     r.Value,
		Source:    r.Source,
		Timestamp: r.Timestamp.Format("2006-01-02T15:04:05Z07:00"),
	}
}

// parseVehicleFilter parses query parameters into VehicleFilter
func parseVehicleFilter(r *http.Request) interfaces.VehicleFilter {
	filter := interfaces.VehicleFilter{}

	if fleetIDStr := r.URL.Query().Get("fleet_id"); fleetIDStr != "" {
		if fleetID, err := uuid.Parse(fleetIDStr); err == nil {
			filter.FleetID = &fleetID
		}
	}

	if vehicleTypeStr := r.URL.Query().Get("vehicle_type"); vehicleTypeStr != "" {
		vt := domain.VehicleType(vehicleTypeStr)
		filter.VehicleType = &vt
	}

	if statusStr := r.URL.Query().Get("status"); statusStr != "" {
		vs := domain.VehicleStatus(statusStr)
		filter.Status = &vs
	}

	if driverIDStr := r.URL.Query().Get("driver_id"); driverIDStr != "" {
		if driverID, err := uuid.Parse(driverIDStr); err == nil {
			filter.DriverID = &driverID
		}
	}

	if search := r.URL.Query().Get("search"); search != "" {
		filter.Search = search
	}

	if hasAssignmentStr := r.URL.Query().Get("has_assignment"); hasAssignmentStr != "" {
		if hasAssignment, err := strconv.ParseBool(hasAssignmentStr); err == nil {
			filter.HasAssignment = &hasAssignment
		}
	}

	if odometerMinStr := r.URL.Query().Get("odometer_min"); odometerMinStr != "" {
		if odometerMin, err := strconv.ParseInt(odometerMinStr, 10, 64); err == nil {
			filter.OdometerMin = &odometerMin
		}
	}

	if odometerMaxStr := r.URL.Query().Get("odometer_max"); odometerMaxStr != "" {
		if odometerMax, err := strconv.ParseInt(odometerMaxStr, 10, 64); err == nil {
			filter.OdometerMax = &odometerMax
		}
	}

	return filter
}