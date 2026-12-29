package shared

import (
	"context"
	"net/http"
	"strings"

	"github.com/google/uuid"
)

// =============================================================================
// TENANT CONTEXT
// =============================================================================

type tenantContextKey string

const (
	TenantContextKey tenantContextKey = "tenant_id"
	BypassRLSKey     tenantContextKey = "bypass_rls"
)

// TenantID returns the tenant ID from context
func TenantID(ctx context.Context) (uuid.UUID, error) {
	val := ctx.Value(TenantContextKey)
	if val == nil {
		return uuid.Nil, NewUnauthorizedError("tenant.TenantID", "tenant ID not found in context")
	}

	tenantID, ok := val.(uuid.UUID)
	if !ok {
		return uuid.Nil, NewInternalError("tenant.TenantID", "invalid tenant ID type in context", nil)
	}

	if tenantID == uuid.Nil {
		return uuid.Nil, NewUnauthorizedError("tenant.TenantID", "tenant ID is nil")
	}

	return tenantID, nil
}

// MustTenantID returns tenant ID or panics (use only when guaranteed to exist)
func MustTenantID(ctx context.Context) uuid.UUID {
	id, err := TenantID(ctx)
	if err != nil {
		panic(err)
	}
	return id
}

// WithTenantID adds tenant ID to context
func WithTenantID(ctx context.Context, tenantID uuid.UUID) context.Context {
	return context.WithValue(ctx, TenantContextKey, tenantID)
}

// BypassRLS returns whether RLS should be bypassed
func BypassRLS(ctx context.Context) bool {
	val := ctx.Value(BypassRLSKey)
	if val == nil {
		return false
	}
	bypass, _ := val.(bool)
	return bypass
}

// WithBypassRLS adds RLS bypass to context
func WithBypassRLS(ctx context.Context) context.Context {
	return context.WithValue(ctx, BypassRLSKey, true)
}

// =============================================================================
// TENANT MIDDLEWARE
// =============================================================================

// TenantMiddleware extracts tenant from request and adds to context
func TenantMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Try header first
		tenantHeader := r.Header.Get("X-Tenant-ID")
		if tenantHeader == "" {
			// Try from JWT claims (would be set by auth middleware)
			tenantHeader = r.Header.Get("X-Tenant-Claim")
		}

		if tenantHeader != "" {
			tenantID, err := uuid.Parse(tenantHeader)
			if err != nil {
				http.Error(w, "Invalid tenant ID", http.StatusBadRequest)
				return
			}
			ctx := WithTenantID(r.Context(), tenantID)
			next.ServeHTTP(w, r.WithContext(ctx))
			return
		}

		// Try subdomain (tenant.rutapulso.com)
		host := r.Host
		if idx := strings.Index(host, "."); idx > 0 {
			subdomain := host[:idx]
			if subdomain != "api" && subdomain != "app" && subdomain != "www" {
				// In real implementation, lookup tenant by subdomain
				// For now, require explicit header
			}
		}

		http.Error(w, "Tenant ID required", http.StatusBadRequest)
	})
}

// =============================================================================
// TENANT VALIDATION
// =============================================================================

// ValidateTenantAccess checks if tenant can access resource
func ValidateTenantAccess(ctx context.Context, resourceTenantID uuid.UUID) error {
	currentTenant, err := TenantID(ctx)
	if err != nil {
		return err
	}

	if currentTenant != resourceTenantID {
		return NewForbiddenError("tenant.ValidateAccess", "access denied: tenant mismatch")
	}
	return nil
}

// =============================================================================
// TENANT CONFIG
// =============================================================================

type TenantConfig struct {
	ID        uuid.UUID      `json:"id"`
	Name      string         `json:"name"`
	Country   string         `json:"country"`   // CO, CL, MX, AR
	Currency  string         `json:"currency"`  // COP, CLP, MXN, ARS, USD
	Timezone  string         `json:"timezone"`  // America/Bogota, etc.
	Locale    string         `json:"locale"`    // es-CO, es-CL, es-MX, es-AR, en-US
	Subdomain string         `json:"subdomain"` // tenant subdomain
	Active    bool           `json:"active"`
	Settings  TenantSettings `json:"settings"`
}

type TenantSettings struct {
	EinvoicingProvider string          `json:"einvoicing_provider"` // carvajal, tecnoimpresores, etc.
	AccountingStandard string          `json:"accounting_standard"` // NIIF_PLENAS, IFRS, NIF, RT_FACPCE
	Features           map[string]bool `json:"features"`
	Limits             TenantLimits    `json:"limits"`
}

type TenantLimits struct {
	MaxVehicles  int `json:"max_vehicles"`
	MaxDrivers   int `json:"max_drivers"`
	MaxUsers     int `json:"max_users"`
	MaxStorageGB int `json:"max_storage_gb"`
	APIRateLimit int `json:"api_rate_limit"` // requests per minute
}
