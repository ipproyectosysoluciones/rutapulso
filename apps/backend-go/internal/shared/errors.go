package shared

import (
	"errors"
	"fmt"
)

// =============================================================================
// ERROR CODES (Stable, used across services)
// =============================================================================

type ErrorCode string

const (
	ErrCodeValidation     ErrorCode = "ERR_VALIDATION"
	ErrCodeNotFound       ErrorCode = "ERR_NOT_FOUND"
	ErrCodeConflict       ErrorCode = "ERR_CONFLICT"
	ErrCodeUnauthorized   ErrorCode = "ERR_UNAUTHORIZED"
	ErrCodeForbidden      ErrorCode = "ERR_FORBIDDEN"
	ErrCodeInternal       ErrorCode = "ERR_INTERNAL"
	ErrCodeUnavailable    ErrorCode = "ERR_UNAVAILABLE"
	ErrCodeTimeout        ErrorCode = "ERR_TIMEOUT"
	ErrCodeRateLimited    ErrorCode = "ERR_RATE_LIMITED"
	ErrCodePrecondition   ErrorCode = "ERR_PRECONDITION_FAILED"
)

// =============================================================================
// APP ERROR (Structured error with code, message, details)
// =============================================================================

type AppError struct {
	Code    ErrorCode
	Message string
	Op      string        // Operation that failed (e.g., "fleet.CreateVehicle")
	Err     error         // Wrapped error
	Details map[string]any // Additional context
}

func (e *AppError) Error() string {
	if e.Err != nil {
		return fmt.Sprintf("%s: %s: %v", e.Op, e.Message, e.Err)
	}
	return fmt.Sprintf("%s: %s", e.Op, e.Message)
}

func (e *AppError) Unwrap() error {
	return e.Err
}

func (e *AppError) WithDetail(key string, value any) *AppError {
	if e.Details == nil {
		e.Details = make(map[string]any)
	}
	e.Details[key] = value
	return e
}

// =============================================================================
// ERROR CONSTRUCTORS
// =============================================================================

func NewValidationError(op, message string, err error) *AppError {
	return &AppError{
		Code:    ErrCodeValidation,
		Message: message,
		Op:      op,
		Err:     err,
	}
}

func NewNotFoundError(op, message string) *AppError {
	return &AppError{
		Code:    ErrCodeNotFound,
		Message: message,
		Op:      op,
	}
}

func NewConflictError(op, message string, err error) *AppError {
	return &AppError{
		Code:    ErrCodeConflict,
		Message: message,
		Op:      op,
		Err:     err,
	}
}

func NewUnauthorizedError(op, message string) *AppError {
	return &AppError{
		Code:    ErrCodeUnauthorized,
		Message: message,
		Op:      op,
	}
}

func NewForbiddenError(op, message string) *AppError {
	return &AppError{
		Code:    ErrCodeForbidden,
		Message: message,
		Op:      op,
	}
}

func NewInternalError(op, message string, err error) *AppError {
	return &AppError{
		Code:    ErrCodeInternal,
		Message: message,
		Op:      op,
		Err:     err,
	}
}

func NewUnavailableError(op, message string, err error) *AppError {
	return &AppError{
		Code:    ErrCodeUnavailable,
		Message: message,
		Op:      op,
		Err:     err,
	}
}

func NewTimeoutError(op, message string, err error) *AppError {
	return &AppError{
		Code:    ErrCodeTimeout,
		Message: message,
		Op:      op,
		Err:     err,
	}
}

func NewRateLimitedError(op, message string) *AppError {
	return &AppError{
		Code:    ErrCodeRateLimited,
		Message: message,
		Op:      op,
	}
}

func NewPreconditionFailedError(op, message string) *AppError {
	return &AppError{
		Code:    ErrCodePrecondition,
		Message: message,
		Op:      op,
	}
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

// IsCode checks if error has specific code
func IsCode(err error, code ErrorCode) bool {
	var appErr *AppError
	if errors.As(err, &appErr) {
		return appErr.Code == code
	}
	return false
}

// IsNotFound checks if error is NotFound
func IsNotFound(err error) bool {
	return IsCode(err, ErrCodeNotFound)
}

// IsConflict checks if error is Conflict
func IsConflict(err error) bool {
	return IsCode(err, ErrCodeConflict)
}

// IsValidation checks if error is Validation
func IsValidation(err error) bool {
	return IsCode(err, ErrCodeValidation)
}

// IsUnauthorized checks if error is Unauthorized
func IsUnauthorized(err error) bool {
	return IsCode(err, ErrCodeUnauthorized)
}

// IsForbidden checks if error is Forbidden
func IsForbidden(err error) bool {
	return IsCode(err, ErrCodeForbidden)
}

// IsInternal checks if error is Internal
func IsInternal(err error) bool {
	return IsCode(err, ErrCodeInternal)
}

// IsUnavailable checks if error is Unavailable
func IsUnavailable(err error) bool {
	return IsCode(err, ErrCodeUnavailable)
}

// IsTimeout checks if error is Timeout
func IsTimeout(err error) bool {
	return IsCode(err, ErrCodeTimeout)
}

// IsRateLimited checks if error is RateLimited
func IsRateLimited(err error) bool {
	return IsCode(err, ErrCodeRateLimited)
}

// IsPreconditionFailed checks if error is PreconditionFailed
func IsPreconditionFailed(err error) bool {
	return IsCode(err, ErrCodePrecondition)
}

// Wrap wraps an error with operation context
func Wrap(err error, op, message string) *AppError {
	if err == nil {
		return nil
	}
	var appErr *AppError
	if errors.As(err, &appErr) {
		appErr.Op = op + " -> " + appErr.Op
		appErr.Message = message + ": " + appErr.Message
		return appErr
	}
	return &AppError{
		Code:    ErrCodeInternal,
		Message: message,
		Op:      op,
		Err:     err,
	}
}

// Join combines multiple errors into one
func Join(errs ...error) error {
	var validErrs []error
	for _, err := range errs {
		if err != nil {
			validErrs = append(validErrs, err)
		}
	}
	if len(validErrs) == 0 {
		return nil
	}
	if len(validErrs) == 1 {
		return validErrs[0]
	}
	return errors.Join(validErrs...)
}