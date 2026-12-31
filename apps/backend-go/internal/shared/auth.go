package shared

import (
	"context"
)

// =============================================================================
// AUTH CONTEXT
// =============================================================================

type userClaimsKey string
type userIDKey string

const (
	UserClaimsKey userClaimsKey = "user_claims"
	UserIDKey     userIDKey     = "user_id"
)

// UserClaims returns the user claims from context
func UserClaims(ctx context.Context) (map[string]any, error) {
	val := ctx.Value(UserClaimsKey)
	if val == nil {
		return nil, nil
	}
	claims, ok := val.(map[string]any)
	if !ok {
		return nil, nil
	}
	return claims, nil
}

// UserID returns the user ID from context
func UserID(ctx context.Context) (string, error) {
	val := ctx.Value(UserIDKey)
	if val == nil {
		return "", nil
	}
	id, ok := val.(string)
	if !ok {
		return "", nil
	}
	return id, nil
}

// WithUserClaims adds user claims to context
func WithUserClaims(ctx context.Context, claims map[string]any) context.Context {
	return context.WithValue(ctx, UserClaimsKey, claims)
}

// WithUserID adds user ID to context
func WithUserID(ctx context.Context, userID string) context.Context {
	return context.WithValue(ctx, UserIDKey, userID)
}
