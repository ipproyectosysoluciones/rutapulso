package shared

import (
	"encoding/json"
	"errors"
	"net/http"
	"strconv"
)

// =============================================================================
// HTTP RESPONSE HELPERS
// =============================================================================

// WriteJSONResponse writes a JSON response with the given status code
func WriteJSONResponse(w http.ResponseWriter, statusCode int, data any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(statusCode)
	if data != nil {
		if err := json.NewEncoder(w).Encode(data); err != nil {
			_ = err
		}
	}
}

// WriteErrorResponse writes an error response based on the error type
func WriteErrorResponse(w http.ResponseWriter, err error) {
	var appErr *AppError
	if !errors.As(err, &appErr) {
		WriteJSONResponse(w, http.StatusInternalServerError, ErrorResponse{
			Code:    ErrCodeInternal,
			Message: "internal server error",
		})
		return
	}

	statusCode := httpStatusFromErrorCode(appErr.Code)
	WriteJSONResponse(w, statusCode, ErrorResponse{
		Code:    appErr.Code,
		Message: appErr.Message,
		Details: appErr.Details,
	})
}

// ErrorResponse represents an error response body
type ErrorResponse struct {
	Code    ErrorCode      `json:"code"`
	Message string         `json:"message"`
	Details map[string]any `json:"details,omitempty"`
}

// httpStatusFromErrorCode maps error codes to HTTP status codes
func httpStatusFromErrorCode(code ErrorCode) int {
	switch code {
	case ErrCodeValidation:
		return http.StatusBadRequest
	case ErrCodeNotFound:
		return http.StatusNotFound
	case ErrCodeConflict:
		return http.StatusConflict
	case ErrCodeUnauthorized:
		return http.StatusUnauthorized
	case ErrCodeForbidden:
		return http.StatusForbidden
	case ErrCodeUnavailable:
		return http.StatusServiceUnavailable
	case ErrCodeTimeout:
		return http.StatusGatewayTimeout
	case ErrCodeRateLimited:
		return http.StatusTooManyRequests
	case ErrCodePrecondition:
		return http.StatusPreconditionFailed
	default:
		return http.StatusInternalServerError
	}
}

// =============================================================================
// PAGINATION HELPERS
// =============================================================================

// ParsePageRequest parses pagination parameters from request
func ParsePageRequest(r *http.Request) PageRequest {
	limit := 20

	if limitStr := r.URL.Query().Get("limit"); limitStr != "" {
		if l, err := strconv.Atoi(limitStr); err == nil && l > 0 && l <= 100 {
			limit = l
		}
	}

	cursor := r.URL.Query().Get("cursor")

	return PageRequest{
		Limit:  limit,
		Cursor: Cursor(cursor),
	}
}
