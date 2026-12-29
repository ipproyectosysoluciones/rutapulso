package apigateway

import (
	"context"
	"crypto/rsa"
	"net/http"
	"strings"
	"sync"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/ipproyectosysoluciones/rutapulso/backend-go/internal/shared"
	"github.com/lestrrat-go/jwx/v4/jwk"
	"go.uber.org/zap"
)

// JWKSClient handles fetching and caching JWKS keys
type JWKSClient struct {
	url       string
	client    *http.Client
	keySet    jwk.Set
	mu        sync.RWMutex
	lastFetch time.Time
	cacheTTL  time.Duration
	logger    *zap.Logger
}

// NewJWKSClient creates a new JWKS client
func NewJWKSClient(url string, logger *zap.Logger) *JWKSClient {
	return &JWKSClient{
		url:      url,
		client:   &http.Client{Timeout: 10 * time.Second},
		cacheTTL: 1 * time.Hour,
		logger:   logger,
	}
}

// GetKey returns the RSA public key for the given key ID
func (j *JWKSClient) GetKey(kid string) (interface{}, error) {
	j.mu.RLock()
	if j.keySet != nil {
		if key, ok := j.keySet.LookupKeyID(kid); ok {
			pubKey, err := jwk.Export[*rsa.PublicKey](key)
			if err == nil && pubKey != nil {
				j.mu.RUnlock()
				return pubKey, nil
			}
		}
	}
	j.mu.RUnlock()

	// Fetch fresh keys
	return j.fetchKeys(kid)
}

func (j *JWKSClient) fetchKeys(kid string) (interface{}, error) {
	j.mu.Lock()
	defer j.mu.Unlock()

	// Double-check after acquiring write lock
	if j.keySet != nil {
		if key, ok := j.keySet.LookupKeyID(kid); ok {
			pubKey, err := jwk.Export[*rsa.PublicKey](key)
			if err == nil && pubKey != nil {
				return pubKey, nil
			}
		}
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, j.url, nil)
	if err != nil {
		return nil, err
	}

	resp, err := j.client.Do(req)
	if err != nil {
		return nil, err
	}
	defer func() { _ = resp.Body.Close() }()

	if resp.StatusCode != http.StatusOK {
		return nil, ErrJWKSFetchFailed
	}

	// Parse JWKS
	keySet, err := jwk.ParseReader(resp.Body)
	if err != nil {
		return nil, err
	}

	j.keySet = keySet
	j.lastFetch = time.Now()

	// Find the specific key
	if key, ok := keySet.LookupKeyID(kid); ok {
		pubKey, err := jwk.Export[*rsa.PublicKey](key)
		if err == nil && pubKey != nil {
			return pubKey, nil
		}
	}

	return nil, ErrKeyNotFound
}

// AuthMiddleware creates a JWT authentication middleware
func AuthMiddleware(cfg AuthConfig) func(http.Handler) http.Handler {
	// If auth is disabled, return a no-op middleware
	if !cfg.Enabled {
		return func(next http.Handler) http.Handler {
			return next
		}
	}

	logger, _ := zap.NewProduction()
	jwksClient := NewJWKSClient(cfg.JWKSURL, logger)

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Extract token from header
			authHeader := r.Header.Get(cfg.TokenHeader)
			if authHeader == "" {
				writeError(w, http.StatusUnauthorized, "missing authorization header")
				return
			}

			// Parse Bearer token
			parts := strings.SplitN(authHeader, " ", 2)
			if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") {
				writeError(w, http.StatusUnauthorized, "invalid authorization header format")
				return
			}

			tokenString := parts[1]

			// Parse and validate token
			token, err := jwt.Parse(tokenString, func(token *jwt.Token) (interface{}, error) {
				// Validate signing method
				if _, ok := token.Method.(*jwt.SigningMethodRSA); !ok {
					return nil, ErrInvalidSigningMethod
				}

				// Get key ID from token header
				kid, ok := token.Header["kid"].(string)
				if !ok {
					return nil, ErrMissingKeyID
				}

				return jwksClient.GetKey(kid)
			},
				jwt.WithIssuer(cfg.Issuer),
				jwt.WithAudience(cfg.Audience),
				jwt.WithValidMethods([]string{jwt.SigningMethodRS256.Name}),
			)

			if err != nil {
				logger.Warn("Token validation failed", zap.Error(err))
				writeError(w, http.StatusUnauthorized, "invalid token")
				return
			}

			if !token.Valid {
				writeError(w, http.StatusUnauthorized, "token is not valid")
				return
			}

			// Extract claims and add to context
			claims, ok := token.Claims.(jwt.MapClaims)
			if !ok {
				writeError(w, http.StatusUnauthorized, "invalid token claims")
				return
			}

			// Add user info to context
			ctx := context.WithValue(r.Context(), shared.UserClaimsKey, claims)
			ctx = context.WithValue(ctx, shared.UserIDKey, claims["sub"])

			// Call next handler with enriched context
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

func writeError(w http.ResponseWriter, status int, message string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_, _ = w.Write([]byte(`{"error":"` + message + `"}`))
}

// Custom errors
var (
	ErrJWKSFetchFailed      = &AuthError{Message: "failed to fetch JWKS"}
	ErrKeyNotFound          = &AuthError{Message: "key not found in JWKS"}
	ErrInvalidSigningMethod = &AuthError{Message: "invalid signing method"}
	ErrMissingKeyID         = &AuthError{Message: "missing key ID in token header"}
)

type AuthError struct {
	Message string
}

func (e *AuthError) Error() string {
	return e.Message
}
