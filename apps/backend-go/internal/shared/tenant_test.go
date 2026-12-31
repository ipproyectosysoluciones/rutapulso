package shared

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/google/uuid"
)

func TestTenantID_FromContext(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	ctx := WithTenantID(context.Background(), tenantID)

	id, err := TenantID(ctx)
	if err != nil {
		t.Fatalf("TenantID failed: %v", err)
	}
	if id != tenantID {
		t.Errorf("TenantID = %s, want %s", id, tenantID)
	}
}

func TestTenantID_Missing(t *testing.T) {
	t.Parallel()

	_, err := TenantID(context.Background())
	if err == nil {
		t.Error("Expected error for missing tenant ID")
	}
	if !IsUnauthorized(err) {
		t.Errorf("Error should be unauthorized, got %v", err)
	}
}

func TestTenantID_InvalidType(t *testing.T) {
	t.Parallel()

	ctx := context.WithValue(context.Background(), TenantContextKey, "not-a-uuid")
	_, err := TenantID(ctx)
	if err == nil {
		t.Error("Expected error for invalid tenant ID type")
	}
	if !IsInternal(err) {
		t.Errorf("Error should be internal, got %v", err)
	}
}

func TestMustTenantID(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	ctx := WithTenantID(context.Background(), tenantID)

	id := MustTenantID(ctx)
	if id != tenantID {
		t.Errorf("MustTenantID = %s, want %s", id, tenantID)
	}
}

func TestMustTenantID_Panic(t *testing.T) {
	t.Parallel()

	defer func() {
		if r := recover(); r == nil {
			t.Error("MustTenantID should panic when tenant ID missing")
		}
	}()

	MustTenantID(context.Background())
}

func TestWithTenantID(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	ctx := WithTenantID(context.Background(), tenantID)

	val := ctx.Value(TenantContextKey)
	if val != tenantID {
		t.Errorf("Context value = %v, want %v", val, tenantID)
	}
}

func TestBypassRLS(t *testing.T) {
	t.Parallel()

	ctx := context.Background()
	if BypassRLS(ctx) {
		t.Error("BypassRLS should be false by default")
	}

	ctx = WithBypassRLS(ctx)
	if !BypassRLS(ctx) {
		t.Error("BypassRLS should be true after WithBypassRLS")
	}
}

func TestValidateTenantAccess(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	otherTenantID := uuid.New()

	ctx := WithTenantID(context.Background(), tenantID)

	// Same tenant - should pass
	err := ValidateTenantAccess(ctx, tenantID)
	if err != nil {
		t.Errorf("ValidateTenantAccess failed for same tenant: %v", err)
	}

	// Different tenant - should fail
	err = ValidateTenantAccess(ctx, otherTenantID)
	if err == nil {
		t.Error("ValidateTenantAccess should fail for different tenant")
	}
	if !IsForbidden(err) {
		t.Errorf("Error should be forbidden, got %v", err)
	}
}

func TestValidateTenantAccess_NoTenant(t *testing.T) {
	t.Parallel()

	err := ValidateTenantAccess(context.Background(), uuid.New())
	if err == nil {
		t.Error("Expected error for missing tenant")
	}
	if !IsUnauthorized(err) {
		t.Errorf("Error should be unauthorized, got %v", err)
	}
}

func TestTenantMiddleware(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()

	tests := []struct {
		name         string
		headers      map[string]string
		wantStatus   int
		wantTenantID uuid.UUID
	}{
		{
			name:         "valid X-Tenant-ID header",
			headers:      map[string]string{"X-Tenant-ID": tenantID.String()},
			wantStatus:   http.StatusOK,
			wantTenantID: tenantID,
		},
		{
			name:       "missing header",
			headers:    map[string]string{},
			wantStatus: http.StatusBadRequest,
		},
		{
			name:       "invalid UUID",
			headers:    map[string]string{"X-Tenant-ID": "not-a-uuid"},
			wantStatus: http.StatusBadRequest,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			req := httptest.NewRequest(http.MethodGet, "/test", nil)
			for k, v := range tt.headers {
				req.Header.Set(k, v)
			}

			w := httptest.NewRecorder()

			handler := TenantMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				tenantID, err := TenantID(r.Context())
				if err != nil {
					http.Error(w, err.Error(), http.StatusInternalServerError)
					return
				}
				if tenantID != tt.wantTenantID {
					http.Error(w, "tenant mismatch", http.StatusInternalServerError)
					return
				}
				w.WriteHeader(http.StatusOK)
			}))

			handler.ServeHTTP(w, req)

			if w.Code != tt.wantStatus {
				t.Errorf("Status = %d, want %d", w.Code, tt.wantStatus)
			}
		})
	}
}

func TestTenantConfig(t *testing.T) {
	t.Parallel()

	config := TenantConfig{
		ID:        uuid.New(),
		Name:      "Test Tenant",
		Country:   "CO",
		Currency:  "COP",
		Timezone:  "America/Bogota",
		Locale:    "es-CO",
		Subdomain: "test",
		Active:    true,
		Settings: TenantSettings{
			EinvoicingProvider: "carvajal",
			AccountingStandard: "NIIF_PLENAS",
			Features: map[string]bool{
				"telemetry": true,
				"whatsapp":  true,
			},
			Limits: TenantLimits{
				MaxVehicles:  1000,
				MaxDrivers:   500,
				MaxUsers:     50,
				MaxStorageGB: 100,
				APIRateLimit: 1000,
			},
		},
	}

	if config.Country != "CO" {
		t.Errorf("Country = %s, want CO", config.Country)
	}
	if config.Settings.AccountingStandard != "NIIF_PLENAS" {
		t.Errorf("AccountingStandard = %s, want NIIF_PLENAS", config.Settings.AccountingStandard)
	}
	if config.Settings.Limits.MaxVehicles != 1000 {
		t.Errorf("MaxVehicles = %d, want 1000", config.Settings.Limits.MaxVehicles)
	}
}
