package apigateway

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"

	"github.com/golang-jwt/jwt/v5"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func TestAuthMiddleware_MissingHeader(t *testing.T) {
	cfg := AuthConfig{
		Enabled:     true,
		TokenHeader: "Authorization",
	}

	handler := AuthMiddleware(cfg)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))

	req := httptest.NewRequest(http.MethodGet, "/api/test", nil)
	w := httptest.NewRecorder()

	handler.ServeHTTP(w, req)

	assert.Equal(t, http.StatusUnauthorized, w.Code)
	assert.Contains(t, w.Body.String(), "missing authorization header")
}

func TestAuthMiddleware_InvalidHeaderFormat(t *testing.T) {
	cfg := AuthConfig{
		Enabled:     true,
		TokenHeader: "Authorization",
	}

	handler := AuthMiddleware(cfg)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
	}))

	req := httptest.NewRequest(http.MethodGet, "/api/test", nil)
	req.Header.Set("Authorization", "InvalidFormat")
	w := httptest.NewRecorder()

	handler.ServeHTTP(w, req)

	assert.Equal(t, http.StatusUnauthorized, w.Code)
	assert.Contains(t, w.Body.String(), "invalid authorization header format")
}

func TestAuthMiddleware_Disabled(t *testing.T) {
	cfg := AuthConfig{
		Enabled: false,
	}

	nextCalled := false
	handler := AuthMiddleware(cfg)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		nextCalled = true
		w.WriteHeader(http.StatusOK)
	}))

	req := httptest.NewRequest(http.MethodGet, "/api/test", nil)
	w := httptest.NewRecorder()

	handler.ServeHTTP(w, req)

	assert.Equal(t, http.StatusOK, w.Code)
	assert.True(t, nextCalled)
}

func TestWriteError(t *testing.T) {
	w := httptest.NewRecorder()
	writeError(w, http.StatusBadRequest, "test error")

	assert.Equal(t, http.StatusBadRequest, w.Code)
	assert.Equal(t, `{"error":"test error"}`, w.Body.String())
	assert.Equal(t, "application/json", w.Header().Get("Content-Type"))
}

// TestJWTTokenCreation tests creating a valid JWT for testing
func TestJWTTokenCreation(t *testing.T) {
	// Create a test token with RS256
	// Note: This test requires a private key - in real tests we'd use a test key
	token := jwt.NewWithClaims(jwt.SigningMethodRS256, jwt.MapClaims{
		"sub":   "test-user-123",
		"iss":   "http://keycloak:8080/realms/rutapulso",
		"aud":   "rutapulso-api",
		"exp":   9999999999,
		"roles": []string{"admin", "user"},
	})

	// We can't sign without a private key, but we can verify the structure
	assert.Equal(t, jwt.SigningMethodRS256, token.Method)
	claims := token.Claims.(jwt.MapClaims)
	assert.Equal(t, "test-user-123", claims["sub"])
	assert.Equal(t, "http://keycloak:8080/realms/rutapulso", claims["iss"])
	assert.Equal(t, "rutapulso-api", claims["aud"])
}

// TestContextKeys tests the shared context keys
func TestContextKeys(t *testing.T) {
	ctx := context.Background()

	// Test UserClaimsKey
	claims := map[string]any{"sub": "user-123", "role": "admin"}
	ctx = shared.WithUserClaims(ctx, claims)
	retrieved, err := shared.UserClaims(ctx)
	require.NoError(t, err)
	assert.Equal(t, claims, retrieved)

	// Test UserIDKey
	ctx = shared.WithUserID(ctx, "user-123")
	userID, err := shared.UserID(ctx)
	require.NoError(t, err)
	assert.Equal(t, "user-123", userID)
}
