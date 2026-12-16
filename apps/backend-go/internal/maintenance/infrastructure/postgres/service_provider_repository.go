package postgres

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/domain"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/interfaces"
	infrastructure "github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/maintenance/infrastructure/sqlc"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
)

// ServiceProviderRepository implements interfaces.ServiceProviderRepository
type ServiceProviderRepository struct {
	db      *pgxpool.Pool
	queries *infrastructure.Queries
}

// NewServiceProviderRepository creates a new service provider repository
func NewServiceProviderRepository(db *pgxpool.Pool) *ServiceProviderRepository {
	return &ServiceProviderRepository{
		db:      db,
		queries: infrastructure.New(db),
	}
}

// Compile-time interface check
var _ interfaces.ServiceProviderRepository = (*ServiceProviderRepository)(nil)

func (r *ServiceProviderRepository) Create(ctx context.Context, provider *domain.ServiceProvider) error {
	dbProvider := toDBProvider(provider)
	_, err := r.queries.CreateServiceProvider(ctx, infrastructure.CreateServiceProviderParams{
		ID:           dbProvider.ID,
		TenantID:     dbProvider.TenantID,
		Name:         dbProvider.Name,
		Code:         dbProvider.Code,
		Type:         dbProvider.Type,
		ContactName:  dbProvider.ContactName,
		Email:        dbProvider.Email,
		Phone:        dbProvider.Phone,
		Address:      dbProvider.Address,
		TaxID:        dbProvider.TaxID,
		IsActive:     dbProvider.IsActive,
		Rating:       dbProvider.Rating,
		Notes:        dbProvider.Notes,
	})
	if err != nil {
		return fmt.Errorf("create service provider: %w", err)
	}
	return nil
}

func (r *ServiceProviderRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.ServiceProvider, error) {
	provider, err := r.queries.GetServiceProviderByID(ctx, infrastructure.GetServiceProviderByIDParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.ServiceProviderRepository.GetByID", "service provider not found")
		}
		return nil, fmt.Errorf("get service provider by id: %w", err)
	}
	return toDomainProvider(&provider), nil
}

func (r *ServiceProviderRepository) GetByCode(ctx context.Context, code string) (*domain.ServiceProvider, error) {
	provider, err := r.queries.GetServiceProviderByCode(ctx, infrastructure.GetServiceProviderByCodeParams{
		Code:    code,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.ServiceProviderRepository.GetByCode", "service provider not found")
		}
		return nil, fmt.Errorf("get service provider by code: %w", err)
	}
	return toDomainProvider(&provider), nil
}

func (r *ServiceProviderRepository) GetByType(ctx context.Context, providerType string) ([]domain.ServiceProvider, error) {
	providers, err := r.queries.GetServiceProvidersByType(ctx, infrastructure.GetServiceProvidersByTypeParams{
		Column1: r.getTenantID(ctx),
		Type:    infrastructure.ProviderType(providerType),
	})
	if err != nil {
		return nil, fmt.Errorf("get service providers by type: %w", err)
	}

	domainProviders := make([]domain.ServiceProvider, len(providers))
	for i := range providers {
		domainProviders[i] = *toDomainProvider(&providers[i])
	}
	return domainProviders, nil
}

func (r *ServiceProviderRepository) GetActiveProviders(ctx context.Context) ([]domain.ServiceProvider, error) {
	providers, err := r.queries.GetActiveServiceProviders(ctx, r.getTenantID(ctx))
	if err != nil {
		return nil, fmt.Errorf("get active service providers: %w", err)
	}

	domainProviders := make([]domain.ServiceProvider, len(providers))
	for i := range providers {
		domainProviders[i] = *toDomainProvider(&providers[i])
	}
	return domainProviders, nil
}

func (r *ServiceProviderRepository) Update(ctx context.Context, provider *domain.ServiceProvider) error {
	dbProvider := toDBProvider(provider)
	_, err := r.queries.UpdateServiceProvider(ctx, infrastructure.UpdateServiceProviderParams{
		ID:           dbProvider.ID,
		Column2:      dbProvider.TenantID,
		Name:         dbProvider.Name,
		Type:         dbProvider.Type,
		ContactName:  dbProvider.ContactName,
		Email:        dbProvider.Email,
		Phone:        dbProvider.Phone,
		Address:      dbProvider.Address,
		TaxID:        dbProvider.TaxID,
		IsActive:     dbProvider.IsActive,
		Rating:       dbProvider.Rating,
		Notes:        dbProvider.Notes,
	})
	if err != nil {
		return fmt.Errorf("update service provider: %w", err)
	}
	return nil
}

func (r *ServiceProviderRepository) Delete(ctx context.Context, id uuid.UUID) error {
	err := r.queries.SoftDeleteServiceProvider(ctx, infrastructure.SoftDeleteServiceProviderParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return fmt.Errorf("delete service provider: %w", err)
	}
	return nil
}

func (r *ServiceProviderRepository) List(ctx context.Context, filter interfaces.ProviderFilter, page shared.PageRequest) (*shared.PageResponse[domain.ServiceProvider], error) {
	limit := page.Limit
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}

	offset := 0
	if page.Cursor != "" {
		decoded, err := shared.DecodeCursor(page.Cursor)
		if err != nil {
			return nil, err
		}
		offset = decoded
	}

	var providerType infrastructure.ProviderType
	if filter.Type != nil {
		providerType = infrastructure.ProviderType(*filter.Type)
	}

	var isActive bool
	if filter.IsActive != nil {
		isActive = *filter.IsActive
	}

	providers, err := r.queries.ListServiceProviders(ctx, infrastructure.ListServiceProvidersParams{
		Column1: r.getTenantID(ctx),
		Column2: providerType,
		Column3: isActive,
		Column4: filter.Search,
		Column5: pgtype.Numeric{Valid: false},
		Limit:   int32(limit),
		Offset:  int32(offset),
	})
	if err != nil {
		return nil, fmt.Errorf("list service providers: %w", err)
	}

	domainProviders := make([]domain.ServiceProvider, len(providers))
	for i := range providers {
		domainProviders[i] = *toDomainProvider(&providers[i])
	}

	total, err := r.queries.CountServiceProviders(ctx, infrastructure.CountServiceProvidersParams{
		Column1: r.getTenantID(ctx),
		Column2: providerType,
		Column3: isActive,
		Column4: filter.Search,
		Column5: pgtype.Numeric{Valid: false},
	})
	if err != nil {
		return nil, fmt.Errorf("count service providers: %w", err)
	}

	hasMore := int64(len(domainProviders)) == int64(limit)
	var nextCursor *shared.Cursor
	if hasMore {
		next := shared.EncodeCursor(offset + limit)
		nextCursor = &next
	}

	return &shared.PageResponse[domain.ServiceProvider]{
		Data:       domainProviders,
		NextCursor: nextCursor,
		HasMore:    hasMore,
		TotalCount: &total,
	}, nil
}

// Helper functions
func (r *ServiceProviderRepository) getTenantID(ctx context.Context) uuid.UUID {
	tenantID, _ := shared.TenantID(ctx)
	return tenantID
}

// Conversion helpers
func toDBProvider(p *domain.ServiceProvider) *infrastructure.ServiceProvider {
	return &infrastructure.ServiceProvider{
		ID:          p.ID,
		TenantID:    p.TenantID,
		Name:        p.Name,
		Code:        p.Code,
		Type:        infrastructure.ProviderType(p.Type),
		ContactName: pgtype.Text{String: p.ContactName, Valid: p.ContactName != ""},
		Email:       pgtype.Text{String: p.Email, Valid: p.Email != ""},
		Phone:       pgtype.Text{String: p.Phone, Valid: p.Phone != ""},
		Address:     pgtype.Text{String: p.Address, Valid: p.Address != ""},
		TaxID:       pgtype.Text{String: p.TaxID, Valid: p.TaxID != ""},
		IsActive:    p.IsActive,
		Rating:      pgtype.Numeric{Valid: p.Rating > 0},
		Notes:       pgtype.Text{String: p.Notes, Valid: p.Notes != ""},
	}
}

func toDomainProvider(p *infrastructure.ServiceProvider) *domain.ServiceProvider {
	if p == nil {
		return nil
	}
	var rating float64
	if p.Rating.Valid {
		ratingStr := fmt.Sprintf("%v", p.Rating)
		if ratingStr != "" {
			fmt.Sscanf(ratingStr, "%f", &rating)
		}
	}

	return &domain.ServiceProvider{
		ID:          p.ID,
		TenantID:    p.TenantID,
		Name:        p.Name,
		Code:        p.Code,
		Type:        string(p.Type),
		ContactName: p.ContactName.String,
		Email:       p.Email.String,
		Phone:       p.Phone.String,
		Address:     p.Address.String,
		TaxID:       p.TaxID.String,
		IsActive:    p.IsActive,
		Rating:      rating,
		Notes:       p.Notes.String,
		CreatedAt:   p.CreatedAt,
		UpdatedAt:   p.UpdatedAt,
		DeletedAt:   timePtrFromNull(p.DeletedAt),
	}
}