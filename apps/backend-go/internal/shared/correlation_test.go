package shared

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/google/uuid"
)

func TestCorrelationID_FromContext(t *testing.T) {
	t.Parallel()

	correlationID := "test-correlation-123"
	ctx := WithCorrelationID(context.Background(), correlationID)

	id := CorrelationID(ctx)
	if id != correlationID {
		t.Errorf("CorrelationID = %s, want %s", id, correlationID)
	}
}

func TestCorrelationID_Missing(t *testing.T) {
	t.Parallel()

	id := CorrelationID(context.Background())
	if id != "" {
		t.Errorf("CorrelationID should be empty when missing, got %s", id)
	}
}

func TestWithCorrelationID(t *testing.T) {
	t.Parallel()

	correlationID := "test-correlation-123"
	ctx := WithCorrelationID(context.Background(), correlationID)

	val := ctx.Value(CorrelationIDKey)
	if val != correlationID {
		t.Errorf("Context value = %v, want %v", val, correlationID)
	}
}

func TestGenerateCorrelationID(t *testing.T) {
	t.Parallel()

	id1 := GenerateCorrelationID()
	id2 := GenerateCorrelationID()

	if id1 == "" {
		t.Error("GenerateCorrelationID should not return empty string")
	}
	if id1 == id2 {
		t.Error("GenerateCorrelationID should return unique IDs")
	}
	// Format: 8chars-8chars
	parts := splitCorrelationID(id1)
	if len(parts) != 2 || len(parts[0]) != 8 || len(parts[1]) != 8 {
		t.Errorf("Unexpected format: %s", id1)
	}
}

func splitCorrelationID(id string) []string {
	// Simple split by dash
	var parts []string
	current := ""
	for _, c := range id {
		if c == '-' {
			parts = append(parts, current)
			current = ""
		} else {
			current += string(c)
		}
	}
	parts = append(parts, current)
	return parts
}

func TestCorrelationMiddleware(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		header     string
		wantStatus int
		wantHeader string
	}{
		{
			name:       "with existing correlation ID",
			header:     "existing-correlation-id",
			wantStatus: http.StatusOK,
			wantHeader: "existing-correlation-id",
		},
		{
			name:       "without header (generates new)",
			header:     "",
			wantStatus: http.StatusOK,
			wantHeader: "", // will be generated
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()

			req := httptest.NewRequest(http.MethodGet, "/test", nil)
			if tt.header != "" {
				req.Header.Set(CorrelationIDHeader, tt.header)
			}

			w := httptest.NewRecorder()

			handler := CorrelationMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				id := CorrelationID(r.Context())
				if id == "" {
					http.Error(w, "missing correlation ID", http.StatusInternalServerError)
					return
				}
				w.WriteHeader(http.StatusOK)
			}))

			handler.ServeHTTP(w, req)

			if w.Code != tt.wantStatus {
				t.Errorf("Status = %d, want %d", w.Code, tt.wantStatus)
			}

			// Check response header
			respHeader := w.Header().Get(CorrelationIDHeader)
			if tt.header != "" {
				if respHeader != tt.header {
					t.Errorf("Response header = %s, want %s", respHeader, tt.header)
				}
			} else {
				if respHeader == "" {
					t.Error("Response header should have generated correlation ID")
				}
			}
		})
	}
}

func TestCorrelationRoundTripper(t *testing.T) {
	t.Parallel()

	correlationID := "test-correlation-123"
	ctx := WithCorrelationID(context.Background(), correlationID)

	req := httptest.NewRequest(http.MethodGet, "http://example.com/test", nil)
	req = req.WithContext(ctx)

	roundTripper := &CorrelationRoundTripper{Base: nil}
	// We can't actually make HTTP request in unit test without server
	// Just verify header is set
	_, _ = roundTripper.RoundTrip(req)

	if req.Header.Get(CorrelationIDHeader) != correlationID {
		t.Errorf("Request header = %s, want %s", req.Header.Get(CorrelationIDHeader), correlationID)
	}
}

func TestCorrelationRoundTripper_NoCorrelation(t *testing.T) {
	t.Parallel()

	req := httptest.NewRequest(http.MethodGet, "http://example.com/test", nil)
	req = req.WithContext(context.Background())

	roundTripper := &CorrelationRoundTripper{Base: nil}
	_, _ = roundTripper.RoundTrip(req)

	if req.Header.Get(CorrelationIDHeader) != "" {
		t.Error("Request header should not have correlation ID when not in context")
	}
}

func TestNewHTTPClientWithCorrelation(t *testing.T) {
	t.Parallel()

	client := NewHTTPClientWithCorrelation(nil)
	if client == nil {
		t.Error("NewHTTPClientWithCorrelation should not return nil")
	}
	if client.Transport == nil {
		t.Error("Client should have transport")
	}
}

func TestLogFields(t *testing.T) {
	t.Parallel()

	tenantID := uuid.New()
	correlationID := "test-correlation-123"

	ctx := WithCorrelationID(context.Background(), correlationID)
	ctx = WithTenantID(ctx, tenantID)

	fields := LogFields(ctx)

	if fields["correlation_id"] != correlationID {
		t.Errorf("correlation_id = %v, want %s", fields["correlation_id"], correlationID)
	}
	if fields["tenant_id"] != tenantID.String() {
		t.Errorf("tenant_id = %v, want %s", fields["tenant_id"], tenantID.String())
	}
}

func TestLogFields_NoTenant(t *testing.T) {
	t.Parallel()

	correlationID := "test-correlation-123"
	ctx := WithCorrelationID(context.Background(), correlationID)

	fields := LogFields(ctx)

	if fields["correlation_id"] != correlationID {
		t.Errorf("correlation_id = %v, want %s", fields["correlation_id"], correlationID)
	}
	if _, ok := fields["tenant_id"]; ok {
		t.Error("tenant_id should not be present when not in context")
	}
}

func TestExtractCorrelationID(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		headers  http.Header
		expected string
	}{
		{
			name:     "standard header",
			headers:  make(http.Header),
			expected: "test-id-123",
		},
		{
			name:     "X-Request-ID fallback",
			headers:  make(http.Header),
			expected: "request-id-456",
		},
		{
			name:     "X-Trace-ID fallback",
			headers:  make(http.Header),
			expected: "trace-id-789",
		},
		{
			name:     "Traceparent fallback",
			headers:  make(http.Header),
			expected: "0af7651916cd43dd8448eb211c80319c",
		},
		{
			name:     "no headers",
			headers:  make(http.Header),
			expected: "",
		},
	}

	// Setup headers using Set() to ensure proper canonicalization
	for i := range tests {
		switch tests[i].name {
		case "standard header":
			tests[i].headers.Set(CorrelationIDHeader, "test-id-123")
		case "X-Request-ID fallback":
			tests[i].headers.Set("X-Request-ID", "request-id-456")
		case "X-Trace-ID fallback":
			tests[i].headers.Set("X-Trace-ID", "trace-id-789")
		case "Traceparent fallback":
			tests[i].headers.Set("Traceparent", "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203301-01")
		}
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			result := ExtractCorrelationID(tt.headers)
			if result != tt.expected {
				t.Errorf("ExtractCorrelationID = %s, want %s", result, tt.expected)
			}
		})
	}
}

func TestParseTraceparent(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name       string
		input      string
		wantTrace  string
		wantParent string
		wantOK     bool
	}{
		{
			name:       "valid traceparent",
			input:      "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203301-01",
			wantTrace:  "0af7651916cd43dd8448eb211c80319c",
			wantParent: "b7ad6b7169203301",
			wantOK:     true,
		},
		{
			name:   "invalid format (too few parts)",
			input:  "00-trace-id",
			wantOK: false,
		},
		{
			name:   "invalid format (too many parts)",
			input:  "00-trace-id-parent-id-flags-extra",
			wantOK: false,
		},
		{
			name:   "empty",
			input:  "",
			wantOK: false,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			traceID, parentID, ok := ParseTraceparent(tt.input)
			if ok != tt.wantOK {
				t.Errorf("ok = %v, want %v", ok, tt.wantOK)
			}
			if ok {
				if traceID != tt.wantTrace {
					t.Errorf("traceID = %s, want %s", traceID, tt.wantTrace)
				}
				if parentID != tt.wantParent {
					t.Errorf("parentID = %s, want %s", parentID, tt.wantParent)
				}
			}
		})
	}
}
