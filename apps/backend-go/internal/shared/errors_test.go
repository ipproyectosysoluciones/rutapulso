package shared

import (
	"errors"
	"testing"
)

func TestErrorCodes(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		code     ErrorCode
		expected string
	}{
		{"Validation", ErrCodeValidation, "ERR_VALIDATION"},
		{"NotFound", ErrCodeNotFound, "ERR_NOT_FOUND"},
		{"Conflict", ErrCodeConflict, "ERR_CONFLICT"},
		{"Unauthorized", ErrCodeUnauthorized, "ERR_UNAUTHORIZED"},
		{"Forbidden", ErrCodeForbidden, "ERR_FORBIDDEN"},
		{"Internal", ErrCodeInternal, "ERR_INTERNAL"},
		{"Unavailable", ErrCodeUnavailable, "ERR_UNAVAILABLE"},
		{"Timeout", ErrCodeTimeout, "ERR_TIMEOUT"},
		{"RateLimited", ErrCodeRateLimited, "ERR_RATE_LIMITED"},
		{"PreconditionFailed", ErrCodePrecondition, "ERR_PRECONDITION_FAILED"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			if string(tt.code) != tt.expected {
				t.Errorf("ErrorCode %s = %s, want %s", tt.name, tt.code, tt.expected)
			}
		})
	}
}

func TestAppError_Error(t *testing.T) {
	t.Parallel()

	err := NewValidationError("fleet.CreateVehicle", "invalid VIN", nil)
	expected := "fleet.CreateVehicle: invalid VIN"
	if err.Error() != expected {
		t.Errorf("Error() = %q, want %q", err.Error(), expected)
	}
}

func TestAppError_ErrorWithWrapped(t *testing.T) {
	t.Parallel()

	wrapped := errors.New("database connection failed")
	err := NewInternalError("fleet.CreateVehicle", "failed to create", wrapped)
	expected := "fleet.CreateVehicle: failed to create: database connection failed"
	if err.Error() != expected {
		t.Errorf("Error() = %q, want %q", err.Error(), expected)
	}
}

func TestAppError_Unwrap(t *testing.T) {
	t.Parallel()

	wrapped := errors.New("original error")
	err := NewInternalError("op", "message", wrapped)
	if !errors.Is(err, wrapped) {
		t.Error("Unwrap() should return wrapped error")
	}
}

func TestAppError_WithDetail(t *testing.T) {
	t.Parallel()

	err := NewValidationError("op", "message", nil).
		WithDetail("field", "vin").
		WithDetail("value", "invalid")

	if err.Details == nil {
		t.Fatal("Details should not be nil")
	}
	if err.Details["field"] != "vin" {
		t.Errorf("Details[field] = %v, want 'vin'", err.Details["field"])
	}
	if err.Details["value"] != "invalid" {
		t.Errorf("Details[value] = %v, want 'invalid'", err.Details["value"])
	}
}

func TestErrorConstructors(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		err      *AppError
		code     ErrorCode
		checkMsg bool
	}{
		{
			name:     "ValidationError",
			err:      NewValidationError("op", "invalid input", nil),
			code:     ErrCodeValidation,
			checkMsg: true,
		},
		{
			name:     "NotFoundError",
			err:      NewNotFoundError("op", "vehicle not found"),
			code:     ErrCodeNotFound,
			checkMsg: true,
		},
		{
			name:     "ConflictError",
			err:      NewConflictError("op", "duplicate VIN", nil),
			code:     ErrCodeConflict,
			checkMsg: true,
		},
		{
			name:     "UnauthorizedError",
			err:      NewUnauthorizedError("op", "invalid token"),
			code:     ErrCodeUnauthorized,
			checkMsg: true,
		},
		{
			name:     "ForbiddenError",
			err:      NewForbiddenError("op", "insufficient permissions"),
			code:     ErrCodeForbidden,
			checkMsg: true,
		},
		{
			name:     "InternalError",
			err:      NewInternalError("op", "db error", nil),
			code:     ErrCodeInternal,
			checkMsg: true,
		},
		{
			name:     "UnavailableError",
			err:      NewUnavailableError("op", "service down", nil),
			code:     ErrCodeUnavailable,
			checkMsg: true,
		},
		{
			name:     "TimeoutError",
			err:      NewTimeoutError("op", "request timeout", nil),
			code:     ErrCodeTimeout,
			checkMsg: true,
		},
		{
			name:     "RateLimitedError",
			err:      NewRateLimitedError("op", "too many requests"),
			code:     ErrCodeRateLimited,
			checkMsg: true,
		},
		{
			name:     "PreconditionFailedError",
			err:      NewPreconditionFailedError("op", "version mismatch"),
			code:     ErrCodePrecondition,
			checkMsg: true,
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			if tt.err.Code != tt.code {
				t.Errorf("Code = %s, want %s", tt.err.Code, tt.code)
			}
			if tt.checkMsg && tt.err.Message == "" {
				t.Error("Message should not be empty")
			}
			if tt.err.Op != "op" {
				t.Errorf("Op = %s, want 'op'", tt.err.Op)
			}
		})
	}
}

func TestIsCode(t *testing.T) {
	t.Parallel()

	err := NewValidationError("op", "invalid", nil)

	if !IsCode(err, ErrCodeValidation) {
		t.Error("IsCode should return true for matching code")
	}
	if IsCode(err, ErrCodeNotFound) {
		t.Error("IsCode should return false for non-matching code")
	}
	if IsCode(nil, ErrCodeValidation) {
		t.Error("IsCode should return false for nil error")
	}
}

func TestIsHelpers(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name     string
		err      error
		checkFn  func(error) bool
		expected bool
	}{
		{"IsNotFound", NewNotFoundError("op", "not found"), IsNotFound, true},
		{"IsNotFound (different)", NewValidationError("op", "invalid", nil), IsNotFound, false},
		{"IsConflict", NewConflictError("op", "conflict", nil), IsConflict, true},
		{"IsValidation", NewValidationError("op", "invalid", nil), IsValidation, true},
		{"IsUnauthorized", NewUnauthorizedError("op", "unauthorized"), IsUnauthorized, true},
		{"IsForbidden", NewForbiddenError("op", "forbidden"), IsForbidden, true},
		{"IsInternal", NewInternalError("op", "internal", nil), IsInternal, true},
		{"IsUnavailable", NewUnavailableError("op", "unavailable", nil), IsUnavailable, true},
		{"IsTimeout", NewTimeoutError("op", "timeout", nil), IsTimeout, true},
		{"IsRateLimited", NewRateLimitedError("op", "rate limited"), IsRateLimited, true},
		{"IsPreconditionFailed", NewPreconditionFailedError("op", "precondition"), IsPreconditionFailed, true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Parallel()
			result := tt.checkFn(tt.err)
			if result != tt.expected {
				t.Errorf("%s = %v, want %v", tt.name, result, tt.expected)
			}
		})
	}
}

func TestWrap(t *testing.T) {
	t.Parallel()

	original := NewNotFoundError("fleet.GetVehicle", "vehicle not found")
	wrapped := Wrap(original, "api.HandleRequest", "failed to handle request")

	if wrapped == nil {
		t.Fatal("Wrap should not return nil for non-nil error")
	}
	if wrapped.Op != "api.HandleRequest -> fleet.GetVehicle" {
		t.Errorf("Op = %q, want %q", wrapped.Op, "api.HandleRequest -> fleet.GetVehicle")
	}
	if wrapped.Message != "failed to handle request: vehicle not found" {
		t.Errorf("Message = %q, want %q", wrapped.Message, "failed to handle request: vehicle not found")
	}
	if !errors.Is(wrapped, original) {
		t.Error("Wrapped error should wrap original")
	}
}

func TestWrap_Nil(t *testing.T) {
	t.Parallel()

	result := Wrap(nil, "op", "message")
	if result != nil {
		t.Error("Wrap(nil) should return nil")
	}
}

func TestJoin(t *testing.T) {
	t.Parallel()

	err1 := NewValidationError("op1", "error 1", nil)
	err2 := NewNotFoundError("op2", "error 2")
	err3 := NewConflictError("op3", "error 3", nil)

	joined := Join(err1, err2, err3)
	if joined == nil {
		t.Fatal("Join should not return nil for multiple errors")
	}

	// Check all errors are in the joined error
	if !errors.Is(joined, err1) {
		t.Error("Joined error should contain err1")
	}
	if !errors.Is(joined, err2) {
		t.Error("Joined error should contain err2")
	}
	if !errors.Is(joined, err3) {
		t.Error("Joined error should contain err3")
	}
}

func TestJoin_Single(t *testing.T) {
	t.Parallel()

	err := NewValidationError("op", "error", nil)
	joined := Join(err)
	if joined != err {
		t.Error("Join with single error should return the same error")
	}
}

func TestJoin_Nil(t *testing.T) {
	t.Parallel()

	joined := Join(nil, nil, nil)
	if joined != nil {
		t.Error("Join with all nil should return nil")
	}
}

func TestJoin_Mixed(t *testing.T) {
	t.Parallel()

	err := NewValidationError("op", "error", nil)
	joined := Join(nil, err, nil)
	if joined != err {
		t.Error("Join with mixed nil and error should return the error")
	}
}
