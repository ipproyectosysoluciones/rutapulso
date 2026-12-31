package application

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/telemetry/interfaces"
)

// DrivingScoreUseCase handles driving score business logic
type DrivingScoreUseCase struct {
	repo           interfaces.DrivingScoreRepository
	tripRepo       interfaces.TripRepository
	readingRepo    interfaces.TelemetryReadingRepository
	eventPublisher interfaces.EventPublisher
}

// NewDrivingScoreUseCase creates a new driving score use case
func NewDrivingScoreUseCase(
	repo interfaces.DrivingScoreRepository,
	tripRepo interfaces.TripRepository,
	readingRepo interfaces.TelemetryReadingRepository,
	eventPublisher interfaces.EventPublisher,
) *DrivingScoreUseCase {
	return &DrivingScoreUseCase{
		repo:           repo,
		tripRepo:       tripRepo,
		readingRepo:    readingRepo,
		eventPublisher: eventPublisher,
	}
}

// CalculateDrivingScore calculates driving score for a vehicle in a period
func (uc *DrivingScoreUseCase) CalculateDrivingScore(ctx context.Context, input CalculateScoreInput) (*domain.DrivingScore, error) {
	// Get trips in period
	trips, err := uc.tripRepo.GetTripsInRange(ctx, input.VehicleID, input.From, input.To)
	if err != nil {
		return nil, fmt.Errorf("get trips: %w", err)
	}

	if len(trips) == 0 {
		return nil, fmt.Errorf("no trips in period")
	}

	// Get readings for harsh events
	readings, err := uc.readingRepo.GetInRange(ctx, input.VehicleID, input.From, input.To, []domain.ReadingType{
		domain.ReadingTypeHarshEvent,
		domain.ReadingTypeSpeed,
		domain.ReadingTypeIdleTime,
	})
	if err != nil {
		return nil, fmt.Errorf("get readings: %w", err)
	}

	// Calculate scores
	score := domain.NewDrivingScore(input.TenantID, input.VehicleID, input.From, input.To)
	if input.DriverID != nil {
		score.DriverID = input.DriverID
	}

	var totalDistance float64
	var totalDuration int64
	var totalTrips, harshBraking, harshAccel, harshCorner, speeding, idleTime int64

	for _, trip := range trips {
		if trip.Status != domain.TripStatusCompleted {
			continue
		}
		totalTrips++
		totalDistance += trip.Distance / 1000 // convert to km
		totalDuration += trip.Duration
		idleTime += trip.IdleTime
		harshBraking += int64(trip.HarshEvents) // simplified
	}

	for _, reading := range readings {
		switch reading.ReadingType {
		case domain.ReadingTypeHarshEvent:
			if reading.StringValue != "" {
				switch domain.HarshEventType(reading.StringValue) {
				case domain.HarshEventTypeHardBraking:
					harshBraking++
				case domain.HarshEventTypeHardAccel:
					harshAccel++
				case domain.HarshEventTypeHardCornering:
					harshCorner++
				case domain.HarshEventTypeSpeeding:
					speeding++
				}
			}
		case domain.ReadingTypeIdleTime:
			idleTime += int64(reading.Value)
		}
	}

	// Calculate scores (0-100, higher is better)
	score.TotalDistance = totalDistance
	score.TotalTrips = int(totalTrips)
	score.TotalDuration = totalDuration
	score.HarshBrakingCount = int(harshBraking)
	score.HarshAccelCount = int(harshAccel)
	score.HarshCornerCount = int(harshCorner)
	score.SpeedingCount = int(speeding)
	score.IdleTime = idleTime

	// Simple scoring algorithm
	score.SpeedScore = calculateSpeedScore(speeding, totalTrips)
	score.BrakingScore = calculateBrakingScore(harshBraking, totalTrips)
	score.AccelerationScore = calculateAccelerationScore(harshAccel, totalTrips)
	score.CorneringScore = calculateCorneringScore(harshCorner, totalTrips)
	score.IdleScore = calculateIdleScore(idleTime, totalDuration)

	score.CalculateOverall()

	if err := uc.repo.Create(ctx, score); err != nil {
		return nil, fmt.Errorf("create driving score: %w", err)
	}

	// Publish event
	if uc.eventPublisher != nil {
		_ = uc.eventPublisher.Publish(ctx, "telemetry.driving_score.calculated", score)
	}

	return score, nil
}

// GetDrivingScore retrieves a driving score by ID
func (uc *DrivingScoreUseCase) GetDrivingScore(ctx context.Context, id uuid.UUID) (*domain.DrivingScore, error) {
	return uc.repo.GetByID(ctx, id)
}

// GetLatestDrivingScore gets the latest driving score for a vehicle
func (uc *DrivingScoreUseCase) GetLatestDrivingScore(ctx context.Context, vehicleID uuid.UUID) (*domain.DrivingScore, error) {
	return uc.repo.GetLatestByVehicleID(ctx, vehicleID)
}

// GetDrivingScores gets driving scores for a vehicle
func (uc *DrivingScoreUseCase) GetDrivingScores(ctx context.Context, vehicleID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.DrivingScore], error) {
	return uc.repo.GetByVehicleID(ctx, vehicleID, page)
}

// GetDrivingScoresByDriver gets driving scores for a driver
func (uc *DrivingScoreUseCase) GetDrivingScoresByDriver(ctx context.Context, driverID uuid.UUID, page shared.PageRequest) (*shared.PageResponse[domain.DrivingScore], error) {
	return uc.repo.GetByDriverID(ctx, driverID, page)
}

// GetDrivingScoresInRange gets driving scores in a date range
func (uc *DrivingScoreUseCase) GetDrivingScoresInRange(ctx context.Context, vehicleID uuid.UUID, from, to time.Time) ([]domain.DrivingScore, error) {
	return uc.repo.GetInRange(ctx, vehicleID, from, to)
}

// ListDrivingScores lists driving scores with filters
func (uc *DrivingScoreUseCase) ListDrivingScores(ctx context.Context, filter interfaces.DrivingScoreFilter, page shared.PageRequest) (*shared.PageResponse[domain.DrivingScore], error) {
	return uc.repo.List(ctx, filter, page)
}

// Helper functions
func calculateSpeedScore(speeding, totalTrips int64) float64 {
	if totalTrips == 0 {
		return 100
	}
	rate := float64(speeding) / float64(totalTrips)
	score := 100 - rate*20
	if score < 0 {
		return 0
	}
	return score
}

func calculateBrakingScore(harshBraking, totalTrips int64) float64 {
	if totalTrips == 0 {
		return 100
	}
	rate := float64(harshBraking) / float64(totalTrips)
	score := 100 - rate*25
	if score < 0 {
		return 0
	}
	return score
}

func calculateAccelerationScore(harshAccel, totalTrips int64) float64 {
	if totalTrips == 0 {
		return 100
	}
	rate := float64(harshAccel) / float64(totalTrips)
	score := 100 - rate*25
	if score < 0 {
		return 0
	}
	return score
}

func calculateCorneringScore(harshCorner, totalTrips int64) float64 {
	if totalTrips == 0 {
		return 100
	}
	rate := float64(harshCorner) / float64(totalTrips)
	score := 100 - rate*20
	if score < 0 {
		return 0
	}
	return score
}

func calculateIdleScore(idleTime, totalDuration int64) float64 {
	if totalDuration == 0 {
		return 100
	}
	rate := float64(idleTime) / float64(totalDuration)
	score := 100 - rate*30
	if score < 0 {
		return 0
	}
	return score
}

// Input types
type CalculateScoreInput struct {
	TenantID  uuid.UUID
	VehicleID uuid.UUID
	DriverID  *uuid.UUID
	From      time.Time
	To        time.Time
}
