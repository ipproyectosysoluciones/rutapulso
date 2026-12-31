package shared

import (
	"context"
	"fmt"
	"net/http"
	"strings"

	"github.com/google/uuid"
)

// =============================================================================
// CORRELATION ID
// =============================================================================

type correlationIDKey string

const (
	CorrelationIDHeader                  = "X-Correlation-ID"
	CorrelationIDKey    correlationIDKey = "correlation_id"
)

// CorrelationID returns the correlation ID from context
func CorrelationID(ctx context.Context) string {
	val := ctx.Value(CorrelationIDKey)
	if val == nil {
		return ""
	}
	id, _ := val.(string)
	return id
}

// WithCorrelationID adds correlation ID to context
func WithCorrelationID(ctx context.Context, correlationID string) context.Context {
	return context.WithValue(ctx, CorrelationIDKey, correlationID)
}

// GenerateCorrelationID generates a new correlation ID
func GenerateCorrelationID() string {
	return fmt.Sprintf("%s-%s", uuid.New().String()[:8], uuid.New().String()[:8])
}

// =============================================================================
// CORRELATION MIDDLEWARE
// =============================================================================

// CorrelationMiddleware extracts or generates correlation ID
func CorrelationMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		correlationID := r.Header.Get(CorrelationIDHeader)
		if correlationID == "" {
			correlationID = GenerateCorrelationID()
		}

		// Add to response header for tracing
		w.Header().Set(CorrelationIDHeader, correlationID)

		ctx := WithCorrelationID(r.Context(), correlationID)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

// =============================================================================
// HTTP CLIENT WITH CORRELATION
// =============================================================================

// RoundTripper adds correlation ID to outgoing requests
type CorrelationRoundTripper struct {
	Base http.RoundTripper
}

func (c *CorrelationRoundTripper) RoundTrip(req *http.Request) (*http.Response, error) {
	correlationID := CorrelationID(req.Context())
	if correlationID != "" {
		req.Header.Set(CorrelationIDHeader, correlationID)
	}
	if c.Base != nil {
		return c.Base.RoundTrip(req)
	}
	return http.DefaultTransport.RoundTrip(req)
}

// NewHTTPClientWithCorrelation creates an HTTP client that propagates correlation ID
func NewHTTPClientWithCorrelation(base *http.Client) *http.Client {
	if base == nil {
		base = &http.Client{}
	}
	base.Transport = &CorrelationRoundTripper{Base: base.Transport}
	return base
}

// =============================================================================
// LOGGING HELPERS
// =============================================================================

// LogFields returns standard logging fields with correlation ID
func LogFields(ctx context.Context) map[string]any {
	fields := map[string]any{
		"correlation_id": CorrelationID(ctx),
	}

	if tenantID, err := TenantID(ctx); err == nil {
		fields["tenant_id"] = tenantID.String()
	}

	return fields
}

// =============================================================================
// GRPC METADATA
// =============================================================================

// GRPCMetadataKey for gRPC metadata
const GRPCMetadataKey = "x-correlation-id"

// WithGRPCCorrelationID adds correlation ID to gRPC context
func WithGRPCCorrelationID(ctx context.Context, correlationID string) context.Context {
	// In real implementation, use grpc/metadata
	return WithCorrelationID(ctx, correlationID)
}

// GRPCCorrelationIDFromContext extracts correlation ID from gRPC context
func GRPCCorrelationIDFromContext(ctx context.Context) string {
	return CorrelationID(ctx)
}

// =============================================================================
// UTILITIES
// =============================================================================

// ExtractCorrelationID extracts correlation ID from various sources
func ExtractCorrelationID(headers http.Header) string {
	// Try standard header
	if id := headers.Get(CorrelationIDHeader); id != "" {
		return id
	}

	// Try alternative headers
	for _, h := range []string{"X-Request-ID", "X-Trace-ID"} {
		if id := headers.Get(h); id != "" {
			return id
		}
	}

	// Try traceparent (W3C) - parse and return trace-id
	if traceparent := headers.Get("Traceparent"); traceparent != "" {
		if traceID, _, ok := ParseTraceparent(traceparent); ok {
			return traceID
		}
	}

	return ""
}

// ParseTraceparent parses W3C traceparent header
// Format: version-trace-id-parent-id-flags
func ParseTraceparent(traceparent string) (traceID, parentID string, ok bool) {
	parts := strings.Split(traceparent, "-")
	if len(parts) != 4 {
		return "", "", false
	}
	// parts[0] = version
	// parts[1] = trace-id
	// parts[2] = parent-id
	// parts[3] = flags
	return parts[1], parts[2], true
}
