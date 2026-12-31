package postgres

import (
	"context"
	"database/sql"
	"fmt"

	"github.com/google/uuid"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/domain"
	infrastructure "github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/infrastructure/sqlc"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/fleet/interfaces"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

// DocumentRepository implements interfaces.DocumentRepository
type DocumentRepository struct {
	db      *pgxpool.Pool
	queries *infrastructure.Queries
}

// NewDocumentRepository creates a new document repository
func NewDocumentRepository(db *pgxpool.Pool) *DocumentRepository {
	return &DocumentRepository{
		db:      db,
		queries: infrastructure.New(db),
	}
}

// Compile-time interface check
var _ interfaces.DocumentRepository = (*DocumentRepository)(nil)

func (r *DocumentRepository) Create(ctx context.Context, doc *domain.VehicleDocument) error {
	dbDoc := toDBDocument(doc)
	_, err := r.queries.CreateVehicleDocument(ctx, infrastructure.CreateVehicleDocumentParams{
		ID:            dbDoc.ID,
		TenantID:      dbDoc.TenantID,
		VehicleID:     dbDoc.VehicleID,
		Type:          dbDoc.Type,
		Number:        dbDoc.Number,
		IssueDate:     dbDoc.IssueDate,
		ExpiryDate:    dbDoc.ExpiryDate,
		IssuingEntity: dbDoc.IssuingEntity,
		FileUrl:       dbDoc.FileUrl,
		Status:        dbDoc.Status,
		Notes:         dbDoc.Notes,
	})
	if err != nil {
		return fmt.Errorf("create vehicle document: %w", err)
	}
	return nil
}

func (r *DocumentRepository) GetByID(ctx context.Context, id uuid.UUID) (*domain.VehicleDocument, error) {
	doc, err := r.queries.GetVehicleDocumentByID(ctx, infrastructure.GetVehicleDocumentByIDParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		if err == sql.ErrNoRows {
			return nil, shared.NewNotFoundError("postgres.DocumentRepository.GetByID", "document not found")
		}
		return nil, fmt.Errorf("get document by id: %w", err)
	}
	return toDomainDocument(&doc), nil
}

func (r *DocumentRepository) GetByVehicleID(ctx context.Context, vehicleID uuid.UUID) ([]domain.VehicleDocument, error) {
	docs, err := r.queries.GetVehicleDocumentsByVehicleID(ctx, infrastructure.GetVehicleDocumentsByVehicleIDParams{
		VehicleID: vehicleID,
		Column2:   r.getTenantID(ctx),
	})
	if err != nil {
		return nil, fmt.Errorf("get documents by vehicle id: %w", err)
	}

	domainDocs := make([]domain.VehicleDocument, len(docs))
	for i := range docs {
		domainDocs[i] = *toDomainDocument(&docs[i])
	}
	return domainDocs, nil
}

func (r *DocumentRepository) Update(ctx context.Context, doc *domain.VehicleDocument) error {
	dbDoc := toDBDocument(doc)
	_, err := r.queries.UpdateVehicleDocument(ctx, infrastructure.UpdateVehicleDocumentParams{
		ID:            dbDoc.ID,
		Column2:       dbDoc.TenantID,
		Type:          dbDoc.Type,
		Number:        dbDoc.Number,
		IssueDate:     dbDoc.IssueDate,
		ExpiryDate:    dbDoc.ExpiryDate,
		IssuingEntity: dbDoc.IssuingEntity,
		FileUrl:       dbDoc.FileUrl,
		Status:        dbDoc.Status,
		Notes:         dbDoc.Notes,
	})
	if err != nil {
		return fmt.Errorf("update vehicle document: %w", err)
	}
	return nil
}

func (r *DocumentRepository) Delete(ctx context.Context, id uuid.UUID) error {
	err := r.queries.SoftDeleteVehicleDocument(ctx, infrastructure.SoftDeleteVehicleDocumentParams{
		ID:      id,
		Column2: r.getTenantID(ctx),
	})
	if err != nil {
		return fmt.Errorf("delete vehicle document: %w", err)
	}
	return nil
}

func (r *DocumentRepository) GetExpiringDocuments(ctx context.Context, withinDays int) ([]domain.VehicleDocument, error) {
	rows, err := r.queries.GetExpiringDocuments(ctx, infrastructure.GetExpiringDocumentsParams{
		Column1: r.getTenantID(ctx),
		Column2: pgtype.Text{String: fmt.Sprintf("%d", withinDays), Valid: true},
		Limit:   100,
	})
	if err != nil {
		return nil, fmt.Errorf("get expiring documents: %w", err)
	}

	domainDocs := make([]domain.VehicleDocument, len(rows))
	for i := range rows {
		domainDocs[i] = *toDomainDocumentFromExpiringRow(&rows[i])
	}
	return domainDocs, nil
}

func (r *DocumentRepository) GetExpiredDocuments(ctx context.Context) ([]domain.VehicleDocument, error) {
	rows, err := r.queries.GetExpiredDocuments(ctx, infrastructure.GetExpiredDocumentsParams{
		Column1: r.getTenantID(ctx),
		Limit:   100,
	})
	if err != nil {
		return nil, fmt.Errorf("get expired documents: %w", err)
	}

	domainDocs := make([]domain.VehicleDocument, len(rows))
	for i := range rows {
		domainDocs[i] = *toDomainDocumentFromExpiredRow(&rows[i])
	}
	return domainDocs, nil
}

// Helper functions
func (r *DocumentRepository) getTenantID(ctx context.Context) uuid.UUID {
	tenantID, _ := shared.TenantID(ctx)
	return tenantID
}

// Conversion helpers
func toDBDocument(d *domain.VehicleDocument) *infrastructure.VehicleDocument {
	return &infrastructure.VehicleDocument{
		ID:            d.ID,
		TenantID:      d.TenantID,
		VehicleID:     d.VehicleID,
		Type:          infrastructure.DocumentType(d.Type),
		Number:        d.Number,
		IssueDate:     pgtype.Date{Time: d.IssueDate, Valid: !d.IssueDate.IsZero()},
		ExpiryDate:    pgtype.Date{Time: d.ExpiryDate, Valid: !d.ExpiryDate.IsZero()},
		IssuingEntity: pgtype.Text{String: d.IssuingEntity, Valid: d.IssuingEntity != ""},
		FileUrl:       pgtype.Text{String: d.FileURL, Valid: d.FileURL != ""},
		Status:        d.Status,
		Notes:         pgtype.Text{String: d.Notes, Valid: d.Notes != ""},
	}
}

func toDomainDocument(d *infrastructure.VehicleDocument) *domain.VehicleDocument {
	if d == nil {
		return nil
	}
	return &domain.VehicleDocument{
		ID:            d.ID,
		TenantID:      d.TenantID,
		VehicleID:     d.VehicleID,
		Type:          domain.DocumentType(d.Type),
		Number:        d.Number,
		IssueDate:     d.IssueDate.Time,
		ExpiryDate:    d.ExpiryDate.Time,
		IssuingEntity: d.IssuingEntity.String,
		FileURL:       d.FileUrl.String,
		Status:        d.Status,
		Notes:         d.Notes.String,
		CreatedAt:     d.CreatedAt,
		UpdatedAt:     d.UpdatedAt,
		DeletedAt:     timePtrFromNull(d.DeletedAt),
	}
}

func toDomainDocumentFromExpiringRow(d *infrastructure.GetExpiringDocumentsRow) *domain.VehicleDocument {
	if d == nil {
		return nil
	}
	return &domain.VehicleDocument{
		ID:            d.ID,
		TenantID:      d.TenantID,
		VehicleID:     d.VehicleID,
		Type:          domain.DocumentType(d.Type),
		Number:        d.Number,
		IssueDate:     d.IssueDate.Time,
		ExpiryDate:    d.ExpiryDate.Time,
		IssuingEntity: d.IssuingEntity.String,
		FileURL:       d.FileUrl.String,
		Status:        d.Status,
		Notes:         d.Notes.String,
		CreatedAt:     d.CreatedAt,
		UpdatedAt:     d.UpdatedAt,
		DeletedAt:     timePtrFromNull(d.DeletedAt),
	}
}

func toDomainDocumentFromExpiredRow(d *infrastructure.GetExpiredDocumentsRow) *domain.VehicleDocument {
	if d == nil {
		return nil
	}
	return &domain.VehicleDocument{
		ID:            d.ID,
		TenantID:      d.TenantID,
		VehicleID:     d.VehicleID,
		Type:          domain.DocumentType(d.Type),
		Number:        d.Number,
		IssueDate:     d.IssueDate.Time,
		ExpiryDate:    d.ExpiryDate.Time,
		IssuingEntity: d.IssuingEntity.String,
		FileURL:       d.FileUrl.String,
		Status:        d.Status,
		Notes:         d.Notes.String,
		CreatedAt:     d.CreatedAt,
		UpdatedAt:     d.UpdatedAt,
		DeletedAt:     timePtrFromNull(d.DeletedAt),
	}
}
