---
title: Operaciones — Códigos de Error y Manejo
owner: platform-team
sources:
  - apps/backend-go/internal/shared/errors.go
  - apps/frontend/src/app/core/
  - docs/PRD.md
verified: 9f56310
status: current
---

# Códigos de Error y Manejo

## Principios

1. **Códigos Estables:** Códigos de error inmutables, versionados, nunca cambian semánticamente
2. **Internacionalización:** Mensajes en inglés (código) + localización en frontend
3. **Contextualización:** Incluir `request_id`, `tenant_id`, `user_id` para debugging
4. **Seguridad:** No exponer detalles internos (stack traces, SQL, secretos) en errores de cliente
5. **Observabilidad:** Todos los errores loggeados estructuradamente con severity apropiado

## Catálogo de Códigos de Error (Global)

| Código | HTTP Status | Categoría | Descripción | Reintentable | Acción Cliente |
|--------|-------------|-----------|-------------|--------------|----------------|
| `ERR_VALIDATION` | 400 | Client | Datos de entrada inválidos | No | Mostrar errores de campo |
| `ERR_INVALID_INPUT` | 400 | Client | Formato/malformed request | No | Corregir payload |
| `ERR_MISSING_FIELD` | 400 | Client | Campo requerido ausente | No | Completar campo |
| `ERR_UNAUTHORIZED` | 401 | Auth | Token inválido/expirado/ausente | No | Redirect login / Refresh token |
| `ERR_TOKEN_EXPIRED` | 401 | Auth | Access token expirado | Sí (auto) | Usar refresh token |
| `ERR_TOKEN_INVALID` | 401 | Auth | Firma inválida, issuer/audience mismatch | No | Re-login |
| `ERR_MFA_REQUIRED` | 401 | Auth | MFA requerido para esta acción | No | Challenge MFA |
| `ERR_FORBIDDEN` | 403 | AuthZ | Permisos insuficientes | No | Mostrar "Sin permisos" |
| `ERR_TENANT_MISMATCH` | 403 | AuthZ | Token tenant ≠ Request tenant | No | Verificar contexto |
| `ERR_RESOURCE_NOT_FOUND` | 404 | Client | Recurso no existe | No | Mostrar 404 / Redirect |
| `ERR_CONFLICT` | 409 | Client | Conflicto de estado (optimistic lock) | Sí | Reintentar con versión fresca |
| `ERR_DUPLICATE` | 409 | Client | Recurso ya existe (unique constraint) | No | Mostrar "Ya existe" |
| `ERR_RATE_LIMITED` | 429 | Client | Rate limit excedido | Sí (backoff) | Esperar + Retry-After |
| `ERR_INTERNAL` | 500 | Server | Error interno inesperado | Sí | Reintentar / Contactar soporte |
| `ERR_UNAVAILABLE` | 503 | Server | Servicio temporalmente no disponible | Sí | Reintentar con backoff |
| `ERR_TIMEOUT` | 504 | Server | Timeout en dependencia downstream | Sí | Reintentar |
| `ERR_DEPENDENCY_FAILED` | 502 | Server | Dependencia externa falló (Gov API, Proveedor) | Sí | Reintentar / Fallback |
| `ERR_NOT_IMPLEMENTED` | 501 | Server | Funcionalidad no implementada | No | N/A |
| `ERR_FEATURE_DISABLED` | 503 | Server | Feature flag deshabilitado | No | Mostrar "No disponible" |
| `ERR_QUOTA_EXCEEDED` | 429 | Client | Cuota excedida (storage, API calls) | No | Upgrade / Limpieza |
| `ERR_DATA_INTEGRITY` | 500 | Server | Violación integridad datos (FK, CHECK) | No | Alertar on-call |
| `ERR_ENCRYPTION_FAILED` | 500 | Server | Fallo cifrado/descifrado (Vault) | Sí | Alertar on-call |
| `ERR_AUDIT_LOG_FAILED` | 500 | Server | No se pudo escribir audit log | Sí | Alertar on-call (crítico) |

## Estructura de Error (API Response)

```json
{
  "error": {
    "code": "ERR_VALIDATION",
    "message": "Validation failed",
    "details": [
      {
        "field": "vin",
        "code": "ERR_INVALID_FORMAT",
        "message": "VIN must be 17 alphanumeric characters"
      },
      {
        "field": "license_plate",
        "code": "ERR_MISSING_FIELD",
        "message": "License plate is required"
      }
    ],
    "request_id": "req_abc123def456",
    "timestamp": "2026-01-15T10:30:45.123Z",
    "trace_id": "trace_xyz789",
    "help_url": "https://docs.rutapulso.com/errors/ERR_VALIDATION"
  }
}
```

## Error Handling por Capa

### Go Services (Backend)

```go
// apps/backend-go/internal/shared/errors.go
package errors

import (
    "fmt"
    "net/http"
    "runtime/debug"
)

// ErrorCode códigos estables
type ErrorCode string

const (
    ErrValidation        ErrorCode = "ERR_VALIDATION"
    ErrInvalidInput      ErrorCode = "ERR_INVALID_INPUT"
    ErrMissingField      ErrorCode = "ERR_MISSING_FIELD"
    ErrUnauthorized      ErrorCode = "ERR_UNAUTHORIZED"
    ErrTokenExpired      ErrorCode = "ERR_TOKEN_EXPIRED"
    ErrTokenInvalid      ErrorCode = "ERR_TOKEN_INVALID"
    ErrMFARequired       ErrorCode = "ERR_MFA_REQUIRED"
    ErrForbidden         ErrorCode = "ERR_FORBIDDEN"
    ErrTenantMismatch    ErrorCode = "ERR_TENANT_MISMATCH"
    ErrNotFound          ErrorCode = "ERR_RESOURCE_NOT_FOUND"
    ErrConflict          ErrorCode = "ERR_CONFLICT"
    ErrDuplicate         ErrorCode = "ERR_DUPLICATE"
    ErrRateLimited       ErrorCode = "ERR_RATE_LIMITED"
    ErrInternal          ErrorCode = "ERR_INTERNAL"
    ErrUnavailable       ErrorCode = "ERR_UNAVAILABLE"
    ErrTimeout           ErrorCode = "ERR_TIMEOUT"
    ErrDependencyFailed  ErrorCode = "ERR_DEPENDENCY_FAILED"
    ErrNotImplemented    ErrorCode = "ERR_NOT_IMPLEMENTED"
    ErrFeatureDisabled   ErrorCode = "ERR_FEATURE_DISABLED"
    ErrQuotaExceeded     ErrorCode = "ERR_QUOTA_EXCEEDED"
    ErrDataIntegrity     ErrorCode = "ERR_DATA_INTEGRITY"
    ErrEncryptionFailed  ErrorCode = "ERR_ENCRYPTION_FAILED"
    ErrAuditLogFailed    ErrorCode = "ERR_AUDIT_LOG_FAILED"
)

// AppError error estructurado
type AppError struct {
    Code       ErrorCode              `json:"code"`
    Message    string                 `json:"message"`
    Details    []ErrorDetail          `json:"details,omitempty"`
    RequestID  string                 `json:"request_id,omitempty"`
    TraceID    string                 `json:"trace_id,omitempty"`
    Cause      error                  `json:"-"` // Internal, no serializado
    StackTrace string                 `json:"-"` // Solo en logs internos
}

type ErrorDetail struct {
    Field  string `json:"field,omitempty"`
    Code   string `json:"code"`
    Message string `json:"message"`
}

func (e *AppError) Error() string {
    if e.Cause != nil {
        return fmt.Sprintf("%s: %s (caused by: %v)", e.Code, e.Message, e.Cause)
    }
    return fmt.Sprintf("%s: %s", e.Code, e.Message)
}

func (e *AppError) Unwrap() error {
    return e.Cause
}

func (e *AppError) HTTPStatus() int {
    switch e.Code {
    case ErrValidation, ErrInvalidInput, ErrMissingField:
        return http.StatusBadRequest
    case ErrUnauthorized, ErrTokenExpired, ErrTokenInvalid, ErrMFARequired:
        return http.StatusUnauthorized
    case ErrForbidden, ErrTenantMismatch:
        return http.StatusForbidden
    case ErrNotFound:
        return http.StatusNotFound
    case ErrConflict, ErrDuplicate:
        return http.StatusConflict
    case ErrRateLimited, ErrQuotaExceeded:
        return http.StatusTooManyRequests
    case ErrInternal, ErrDataIntegrity, ErrEncryptionFailed, ErrAuditLogFailed:
        return http.StatusInternalServerError
    case ErrUnavailable, ErrFeatureDisabled:
        return http.StatusServiceUnavailable
    case ErrTimeout:
        return http.StatusGatewayTimeout
    case ErrDependencyFailed:
        return http.StatusBadGateway
    case ErrNotImplemented:
        return http.StatusNotImplemented
    default:
        return http.StatusInternalServerError
    }
}

// Constructores
func NewValidationError(message string, details []ErrorDetail) *AppError {
    return &AppError{
        Code:    ErrValidation,
        Message: message,
        Details: details,
    }
}

func NewUnauthorizedError(message string) *AppError {
    return &AppError{
        Code:    ErrUnauthorized,
        Message: message,
    }
}

func NewForbiddenError(message string) *AppError {
    return &AppError{
        Code:    ErrForbidden,
        Message: message,
    }
}

func NewNotFoundError(resource string) *AppError {
    return &AppError{
        Code:    ErrNotFound,
        Message: fmt.Sprintf("%s not found", resource),
    }
}

func NewConflictError(message string) *AppError {
    return &AppError{
        Code:    ErrConflict,
        Message: message,
    }
}

func NewInternalError(message string, cause error) *AppError {
    return &AppError{
        Code:       ErrInternal,
        Message:    message,
        Cause:      cause,
        StackTrace: string(debug.Stack()),
    }
}

func NewUnavailableError(message string) *AppError {
    return &AppError{
        Code:    ErrUnavailable,
        Message: message,
    }
}

func NewTimeoutError(operation string, cause error) *AppError {
    return &AppError{
        Code:       ErrTimeout,
        Message:    fmt.Sprintf("Timeout in %s", operation),
        Cause:      cause,
        StackTrace: string(debug.Stack()),
    }
}

func NewDependencyFailedError(service string, cause error) *AppError {
    return &AppError{
        Code:       ErrDependencyFailed,
        Message:    fmt.Sprintf("Dependency %s failed", service),
        Cause:      cause,
        StackTrace: string(debug.Stack()),
    }
}

func NewEncryptionFailedError(operation string, cause error) *AppError {
    return &AppError{
        Code:       ErrEncryptionFailed,
        Message:    fmt.Sprintf("Encryption %s failed", operation),
        Cause:      cause,
        StackTrace: string(debug.Stack()),
    }
}

func NewAuditLogFailedError(cause error) *AppError {
    return &AppError{
        Code:       ErrAuditLogFailed,
        Message:    "Failed to write audit log",
        Cause:      cause,
        StackTrace: string(debug.Stack()),
    }
}

// WrapError envuelve error existente con contexto
func WrapError(err error, code ErrorCode, message string) *AppError {
    if err == nil {
        return nil
    }
    
    // Si ya es AppError, preservar código original si es más específico
    var appErr *AppError
    if errors.As(err, &appErr) {
        if appErr.Code != ErrInternal {
            return &AppError{
                Code:       appErr.Code,
                Message:    message,
                Details:    appErr.Details,
                Cause:      appErr.Cause,
                StackTrace: string(debug.Stack()),
            }
        }
    }
    
    return &AppError{
        Code:       code,
        Message:    message,
        Cause:      err,
        StackTrace: string(debug.Stack()),
    }
}

// IsRetryable determina si el error es reintentable
func (e *AppError) IsRetryable() bool {
    switch e.Code {
    case ErrRateLimited, ErrTimeout, ErrUnavailable, ErrDependencyFailed, ErrInternal:
        return true
    default:
        return false
    }
}
```

### Middleware de Error Handling (Go)

```go
// apps/backend-go/internal/shared/middleware/error_handler.go
package middleware

import (
    "context"
    "net/http"
    "github.com/gin-gonic/gin"
    "github.com/gin-gonic/gin/binding"
    "github.com/go-playground/validator/v10"
    "rutapulso/internal/shared/errors"
    "rutapulso/internal/shared/logging"
)

func ErrorHandler() gin.HandlerFunc {
    return func(c *gin.Context) {
        c.Next()
        
        // Procesar errores acumulados
        for _, err := range c.Errors {
            var appErr *errors.AppError
            
            switch e := err.Err.(type) {
            case *errors.AppError:
                appErr = e
            case validator.ValidationErrors:
                appErr = handleValidationErrors(e)
            case *binding.Error:
                appErr = handleBindingError(e)
            default:
                // Error inesperado - loggear con stack trace
                logging.FromContext(c.Request.Context()).Error(
                    "Unhandled error",
                    "error", err.Error(),
                    "path", c.Request.URL.Path,
                    "method", c.Request.Method,
                    "stack", err.StackTrace(),
                )
                appErr = errors.NewInternalError("An unexpected error occurred", err.Err)
            }
            
            // Añadir request_id y trace_id
            appErr.RequestID = c.GetString("request_id")
            appErr.TraceID = c.GetString("trace_id")
            
            // Log según severidad
            logError(c.Request.Context(), appErr)
            
            // Responder
            c.JSON(appErr.HTTPStatus(), gin.H{"error": appErr.ToResponse()})
            
            // Solo primer error
            break
        }
    }
}

func handleValidationErrors(verrs validator.ValidationErrors) *errors.AppError {
    details := make([]errors.ErrorDetail, 0, len(verrs))
    for _, fe := range verrs {
        details = append(details, errors.ErrorDetail{
            Field:   fe.Field(),
            Code:    validationTagToErrorCode(fe.Tag()),
            Message: validationMessage(fe),
        })
    }
    return errors.NewValidationError("Validation failed", details)
}

func handleBindingError(bindErr *binding.Error) *errors.AppError {
    // JSON malformed, content-type mismatch, etc.
    return errors.NewInvalidInputError("Invalid request format: " + bindErr.Error())
}

func validationTagToErrorCode(tag string) string {
    switch tag {
    case "required":
        return "ERR_MISSING_FIELD"
    case "email":
        return "ERR_INVALID_EMAIL"
    case "uuid":
        return "ERR_INVALID_UUID"
    case "len", "min", "max":
        return "ERR_INVALID_LENGTH"
    case "regexp":
        return "ERR_INVALID_FORMAT"
    case "oneof":
        return "ERR_INVALID_VALUE"
    case "gte", "lte", "gt", "lt":
        return "ERR_OUT_OF_RANGE"
    default:
        return "ERR_VALIDATION"
    }
}

func logError(ctx context.Context, err *errors.AppError) {
    logger := logging.FromContext(ctx)
    fields := map[string]interface{}{
        "error_code": err.Code,
        "request_id": err.RequestID,
        "trace_id":   err.TraceID,
    }
    
    switch err.HTTPStatus() {
    case http.StatusBadRequest, http.StatusUnauthorized, http.StatusForbidden,
         http.StatusNotFound, http.StatusConflict, http.StatusTooManyRequests:
        logger.Warn(err.Message, fields)
    case http.StatusInternalServerError, http.StatusServiceUnavailable,
         http.StatusBadGateway, http.StatusGatewayTimeout:
        logger.Error(err.Message, fields)
        if err.StackTrace != "" {
            logger.Debug("Stack trace", "stack", err.StackTrace)
        }
    default:
        logger.Info(err.Message, fields)
    }
}
```

### Frontend (Angular)

```typescript
// apps/frontend/src/app/core/errors/error-handler.ts
import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../components/toaster/toaster.service';
import { AuthService } from '../services/auth.service';

export interface ApiError {
  code: string;
  message: string;
  details?: Array<{ field?: string; code: string; message: string }>;
  request_id?: string;
  trace_id?: string;
  timestamp: string;
  help_url?: string;
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const apiError = parseApiError(error);
      
      // Handle specific error codes
      switch (apiError.code) {
        case 'ERR_TOKEN_EXPIRED':
          // Auto-refresh token
          return handleTokenRefresh(req, next);
          
        case 'ERR_UNAUTHORIZED':
        case 'ERR_TOKEN_INVALID':
          // Redirect to login
          handleUnauthorized();
          break;
          
        case 'ERR_FORBIDDEN':
        case 'ERR_TENANT_MISMATCH':
          showToast('No tienes permisos para esta acción', 'error');
          break;
          
        case 'ERR_RATE_LIMITED':
          showToast('Demasiadas solicitudes. Intenta de nuevo más tarde', 'warning');
          break;
          
        case 'ERR_UNAVAILABLE':
        case 'ERR_TIMEOUT':
        case 'ERR_DEPENDENCY_FAILED':
        case 'ERR_INTERNAL':
          showToast('Error del servidor. Intenta de nuevo', 'error');
          break;
          
        case 'ERR_VALIDATION':
          // Errors handled by form components
          break;
          
        default:
          console.error('Unhandled API error:', apiError);
      }
      
      return throwError(() => apiError);
    })
  );
};

function parseApiError(error: HttpErrorResponse): ApiError {
  if (error.error?.error) {
    return error.error.error as ApiError;
  }
  
  // Fallback for non-standard errors
  return {
    code: 'ERR_UNKNOWN',
    message: error.message ?? 'Unknown error',
    timestamp: new Date().toISOString(),
  };
}

function handleTokenRefresh(req: HttpRequest<any>, next: HttpHandler) {
  // Implement refresh token logic
  // Return new request with updated token
}

function handleUnauthorized() {
  // Redirect to login with return URL
  window.location.href = '/auth/login?returnUrl=' + encodeURIComponent(window.location.pathname);
}

function showToast(message: string, type: 'success' | 'error' | 'warning' | 'info') {
  // Injected via Angular injector or global store
  // ToastService.show(message, type);
}
```

```typescript
// apps/frontend/src/app/core/errors/error-messages.ts
export const ERROR_MESSAGES: Record<string, string> = {
  // Validation
  ERR_VALIDATION: 'Los datos ingresados no son válidos',
  ERR_INVALID_INPUT: 'Formato de datos incorrecto',
  ERR_MISSING_FIELD: 'Campo requerido',
  ERR_INVALID_EMAIL: 'Email inválido',
  ERR_INVALID_UUID: 'Identificador inválido',
  ERR_INVALID_LENGTH: 'Longitud inválida',
  ERR_INVALID_FORMAT: 'Formato inválido',
  ERR_INVALID_VALUE: 'Valor no permitido',
  ERR_OUT_OF_RANGE: 'Valor fuera de rango',
  
  // Auth
  ERR_UNAUTHORIZED: 'Sesión expirada. Inicia sesión nuevamente',
  ERR_TOKEN_EXPIRED: 'Sesión expirada',
  ERR_TOKEN_INVALID: 'Sesión inválida',
  ERR_MFA_REQUIRED: 'Autenticación de dos factores requerida',
  
  // AuthZ
  ERR_FORBIDDEN: 'No tienes permisos para esta acción',
  ERR_TENANT_MISMATCH: 'Contexto de empresa inválido',
  
  // Resource
  ERR_RESOURCE_NOT_FOUND: 'Recurso no encontrado',
  ERR_CONFLICT: 'Conflicto: el recurso fue modificado por otro usuario',
  ERR_DUPLICATE: 'Este recurso ya existe',
  
  // Rate limiting
  ERR_RATE_LIMITED: 'Demasiadas solicitudes. Espera un momento',
  ERR_QUOTA_EXCEEDED: 'Cuota excedida',
  
  // Server
  ERR_INTERNAL: 'Error interno del servidor',
  ERR_UNAVAILABLE: 'Servicio no disponible temporalmente',
  ERR_TIMEOUT: 'Tiempo de espera agotado',
  ERR_DEPENDENCY_FAILED: 'Error en servicio externo',
  ERR_NOT_IMPLEMENTED: 'Funcionalidad no implementada',
  ERR_FEATURE_DISABLED: 'Funcionalidad no disponible',
  
  // Data
  ERR_DATA_INTEGRITY: 'Error de integridad de datos',
  ERR_ENCRYPTION_FAILED: 'Error de cifrado',
  ERR_AUDIT_LOG_FAILED: 'Error de auditoría',
};

// Helper para obtener mensaje localizado
export function getErrorMessage(code: string, lang: 'es' | 'en' = 'es'): string {
  if (lang === 'es') {
    return ERROR_MESSAGES[code] ?? 'Error desconocido';
  }
  // English messages would go here
  return code;
}
```

## Logging Estructurado de Errores

```json
{
  "timestamp": "2026-01-15T10:30:45.123Z",
  "level": "ERROR",
  "service": "fleet-service",
  "trace_id": "abc123-def456",
  "span_id": "span789",
  "error": {
    "code": "ERR_DEPENDENCY_FAILED",
    "message": "Dependency DIAN API failed",
    "cause": "timeout: context deadline exceeded",
    "retryable": true,
    "http_status": 502
  },
  "context": {
    "request_id": "req_xyz789",
    "method": "POST",
    "path": "/api/v1/einvoicing/invoices",
    "tenant_id": "tenant-abc123",
    "user_id": "user-def456",
    "attempt": 2,
    "max_retries": 3
  },
  "dependencies": {
    "dian_api": {
      "endpoint": "https://vpfe.dian.gov.co/WcfDianCustomerServices.svc",
      "timeout_ms": 30000,
      "response_time_ms": 30001,
      "status": "timeout"
    }
  }
}
```

## Decisiones Relacionadas

- [Architecture - NFRs](../architecture/nfr.md)
- [Security - Threat Model](../security/threat-model.md)
- [Operations - Config](config.md)