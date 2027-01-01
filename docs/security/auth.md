---
title: Seguridad — Autenticación y Autorización
owner: platform-team
sources:
  - apps/backend-go/internal/auth/**
  - apps/frontend/src/app/core/auth/**
  - infrastructure/docker/
  - docs/SECURITY.md
verified: 9f56310
status: current
---

# Autenticación y Autorización

## Resumen

RUTAPULSO implementa **Zero Trust** con **OIDC/OAuth2** (Keycloak/Authentik) como Identity Provider, **JWT** para tokens, **RBAC + ABAC (OPA)** para autorización fina, y **multi-tenancy** via schema-per-tenant + RLS.

## Flujo de Autenticación

```mermaid
sequenceDiagram
    participant User as Usuario (Browser/Mobile)
    participant Frontend as Angular PWA / Mobile App
    participant Keycloak as Keycloak / Authentik (OIDC)
    participant API as API Gateway (Go)
    participant OPA as OPA (Policy Decision)
    participant Resource as Domain Services

    User->>Frontend: Inicia sesión
    Frontend->>Keycloak: Redirect /auth (PKCE + nonce)
    Keycloak->>User: Login form + MFA (TOTP/WebAuthn/Push)
    User->>Keycloak: Credenciales + MFA
    Keycloak->>Frontend: Callback con Authorization Code
    Frontend->>Keycloak: Token Exchange (code → tokens)
    Keycloak-->>Frontend: Access Token (JWT, 15min) + Refresh Token (rotating, 30d) + ID Token
    Frontend->>Frontend: Almacena tokens (Secure HttpOnly Cookie / Memory)
    
    loop API Requests
        Frontend->>API: Request + Access Token (Authorization: Bearer)
        API->>API: Valida JWT (signature, exp, iss, aud, tenant_id)
        API->>OPA: Input: {user, token, resource, action, context}
        OPA-->>API: Decision: Allow / Deny + Obligations
        alt Allow
            API->>Resource: Forward request + tenant context
            Resource-->>API: Response
            API-->>Frontend: Response
        else Deny
            API-->>Frontend: 403 Forbidden + Reason
        end
    end
    
    Note over Frontend,Keycloak: Refresh Token Rotation:\nAccess Token expira → Frontend usa Refresh Token\nKeycloak emite nuevo Access + Refresh (rotado)\nRefresh Token anterior invalidado
```

## Keycloak Configuration

### Realm: `rutapulso`

```yaml
# Configuración clave (keycloak-config.yaml)
realm:
  name: rutapulso
  enabled: true
  sslRequired: all
  
  # Password Policy
  passwordPolicy:
    - length(12)
    - upperCase(1)
    - lowerCase(1)
    - digits(1)
    - specialChars(1)
    - notRecentlyUsed(5)
    - expirePassword(90)
  
  # Brute Force Protection
  bruteForceProtected: true
  maxFailureWaitSeconds: 900
  minimumQuickLoginWaitSeconds: 60
  quickLoginCheckMilliSeconds: 1000
  maxDeltaTimeSeconds: 43200
  failureFactor: 3
  
  # Session
  ssoSessionIdleTimeout: 1800          # 30 min
  ssoSessionMaxLifespan: 36000         # 10 horas
  offlineSessionIdleTimeout: 2592000   # 30 días
  clientOfflineSessionIdleTimeout: 2592000
  
  # Token Settings
  accessTokenLifespan: 900             # 15 min
  accessTokenLifespanForImplicitFlow: 900
  
  # MFA Required Actions
  requiredActions: [UPDATE_PASSWORD, CONFIGURE_TOTP, CONFIGURE_WEBAUTHN]
  
  # Events (Auditoría)
  eventsEnabled: true
  eventsListeners: ["jboss-logging"]
  enabledEventTypes:
    - LOGIN
    - LOGIN_ERROR
    - REGISTER
    - LOGOUT
    - UPDATE_PASSWORD
    - UPDATE_PROFILE
    - SEND_VERIFY_EMAIL
    - VERIFY_EMAIL
    - REMOVE_TOTP
    - ADD_WEBAUTHN
  
  # Clients
  clients:
    - clientId: rutapulso-frontend
      protocol: openid-connect
      publicClient: true
      standardFlowEnabled: true
      implicitFlowEnabled: false
      directAccessGrantsEnabled: false
      serviceAccountsEnabled: false
      authorizationServicesEnabled: true
      redirectUris:
        - "https://app.rutapulso.com/auth/callback"
        - "http://localhost:4200/auth/callback"
      webOrigins:
        - "https://app.rutapulso.com"
        - "http://localhost:4200"
      attributes:
        pkce.code.challenge.method: "S256"
        access.token.lifespan: "900"
    
    - clientId: rutapulso-mobile
      protocol: openid-connect
      publicClient: true
      standardFlowEnabled: true
      redirectUris:
        - "com.rutapulso://auth/callback"
        - "https://app.rutapulso.com/auth/callback"
      attributes:
        pkce.code.challenge.method: "S256"
    
    - clientId: rutapulso-desktop
      protocol: openid-connect
      publicClient: true
      standardFlowEnabled: true
      redirectUris:
        - "http://localhost:8080/auth/callback"
      attributes:
        pkce.code.challenge.method: "S256"
    
    - clientId: rutapulso-api-gateway
      protocol: openid-connect
      bearerOnly: true
      serviceAccountsEnabled: true
      authorizationServicesEnabled: true
      attributes:
        access.token.lifespan: "900"
```

### Custom Claims (JWT)

```json
{
  "sub": "user-uuid",
  "email": "user@example.com",
  "preferred_username": "user@example.com",
  "realm_access": {
    "roles": ["offline_access", "uma_authorization", "fleet:read", "maintenance:write"]
  },
  "resource_access": {
    "rutapulso-api-gateway": {
      "roles": ["tenant-admin", "fleet-manager"]
    }
  },
  "tenant_id": "tenant-uuid",
  "tenant_slug": "empresa-demo",
  "country": "CO",
  "permissions": [
    "fleet:vehicle:read",
    "fleet:vehicle:write",
    "maintenance:order:read",
    "maintenance:order:write",
    "finance:invoice:read"
  ],
  "device_fingerprint": "fp_abc123",
  "session_id": "session-uuid",
  "iat": 1702560000,
  "exp": 1702560900,
  "iss": "https://auth.rutapulso.com/realms/rutapulso",
  "aud": ["rutapulso-api-gateway", "rutapulso-frontend"]
}
```

## Tokens

### Access Token (JWT)
- **Algoritmo:** RS256 (Keycloak keys, rotación automática)
- **Vida:** 15 minutos (900 segundos)
- **Almacenamiento:** Memory (SPA) / Secure HttpOnly Cookie (SSR) / Keychain/Keystore (Mobile/Desktop)
- **Validación:** Signature (JWKS), `exp`, `iss`, `aud`, `tenant_id` claim

### Refresh Token
- **Tipo:** Opaque (Keycloak) / Rotating JWT
- **Vida:** 30 días (offline session)
- **Rotación:** Cada uso invalida el anterior, emite nuevo par
- **Revocación:** Logout, password change, MFA change, admin revoke, inactividad 30d

### ID Token
- **Uso:** Información usuario en frontend (nombre, email, roles)
- **No usar para:** Autorización en backend (usar Access Token)

## Autorización (RBAC + ABAC)

### Roles Base (Realm Roles)

| Rol | Descripción | Permisos Típicos |
|-----|-------------|------------------|
| `super-admin` | Plataforma (gestión tenants, facturación plataforma) | `*:*:*` |
| `tenant-admin` | Administrador del tenant | `tenant:*:*`, `user:*:*`, `role:*:*` |
| `fleet-manager` | Gestor de flota | `fleet:*:*`, `maintenance:*:read`, `telemetry:*:read` |
| `operations` | Operaciones diarias | `fleet:*:read`, `maintenance:order:*`, `fuel:*:*`, `tires:*:*` |
| `driver` | Conductor (app móvil) | `fleet:vehicle:read(own)`, `maintenance:checklist:write(own)`, `fuel:entry:write(own)` |
| `mechanic` | Mecánico/Taller | `maintenance:order:read(assigned)`, `maintenance:checklist:write`, `inventory:part:read` |
| `accountant` | Contabilidad/Finanzas | `finance:*:*`, `crm:invoice:read`, `crm:payment:write` |
| `workshop` | Taller externo (CRM) | `crm:quote:read`, `crm:order:read(assigned)`, `crm:invoice:write(own)` |
| `viewer` | Solo lectura | `*:read` |

### Permisos Granulares (Resource + Action)

```rego
# OPA Policy: permissions.rego
package rutapulso.authz

# Permisos por recurso/acción
permissions := {
    "fleet:vehicle": ["read", "write", "delete", "import", "export", "assign_driver"],
    "fleet:driver": ["read", "write", "delete", "scorecard"],
    "fleet:assignment": ["read", "write", "delete", "history"],
    "maintenance:plan": ["read", "write", "delete", "version", "template"],
    "maintenance:order": ["read", "write", "delete", "assign", "status", "checklist", "parts"],
    "maintenance:checklist": ["read", "write", "sign", "evidence"],
    "telemetry:device": ["read", "write", "delete", "configure", "ota"],
    "telemetry:reading": ["read", "export", "replay"],
    "telemetry:geofence": ["read", "write", "delete", "alert"],
    "fuel:transaction": ["read", "write", "delete", "reconcile", "anomaly"],
    "fuel:card": ["read", "write", "delete", "block", "limit"],
    "tires:tire": ["read", "write", "delete", "rotate", "retread", "pressure"],
    "inventory:part": ["read", "write", "delete", "cross_ref", "criticality"],
    "inventory:stock": ["read", "write", "adjust", "transfer", "count"],
    "inventory:purchase_order": ["read", "write", "delete", "approve", "receive", "match"],
    "crm:customer": ["read", "write", "delete", "credit", "segment"],
    "crm:workshop": ["read", "write", "delete", "rate", "contract"],
    "crm:quote": ["read", "write", "delete", "compare", "approve", "convert"],
    "crm:invoice": ["read", "write", "delete", "send", "collect", "einvoice"],
    "finance:account": ["read", "write", "delete", "reconcile"],
    "finance:journal_entry": ["read", "write", "post", "reverse"],
    "finance:budget": ["read", "write", "delete", "variance", "alert"],
    "finance:payment": ["read", "write", "schedule", "execute", "retention"],
    "communications:conversation": ["read", "write", "assign", "transfer", "close"],
    "communications:template": ["read", "write", "delete", "approve", "test"],
    "automation:workflow": ["read", "write", "delete", "execute", "version", "deploy"],
    "automation:execution": ["read", "retry", "cancel", "logs"],
    "admin:tenant": ["read", "write", "delete", "config", "billing"],
    "admin:user": ["read", "write", "delete", "impersonate", "roles"],
    "admin:role": ["read", "write", "delete", "permissions"],
    "admin:audit": ["read", "export"],
    "admin:settings": ["read", "write", "feature_flags", "integrations"]
}

# Decisión de autorización
allow {
    input.method == "GET"
    has_permission(input.user.permissions, "read", input.resource)
}

allow {
    input.method in ["POST", "PUT", "PATCH", "DELETE"]
    has_permission(input.user.permissions, "write", input.resource)
}

has_permission(user_perms, action, resource) {
    perm := sprintf("%s:%s", [resource, action])
    user_perms[_] == perm
}

# Tenant Isolation (siempre requerido)
tenant_isolation {
    input.user.tenant_id == input.request.tenant_id
}

# Denegar si no hay aislamiento tenant
deny["tenant_mismatch"] {
    not tenant_isolation
}

# Owner-based access (ej: conductor ve solo su vehículo)
owner_access {
    input.resource.owner_id == input.user.sub
}

allow {
    owner_access
    has_permission(input.user.permissions, "read", input.resource)
}
```

### Middleware de Autorización (Go)

```go
// apps/backend-go/internal/auth/middleware.go
package auth

import (
    "context"
    "net/http"
    "strings"
    
    "github.com/gin-gonic/gin"
    "github.com/open-policy-agent/opa/rego"
)

type AuthzMiddleware struct {
    opaClient *rego.Rego
    jwksURL   string
}

func NewAuthzMiddleware(opaURL, jwksURL string) (*AuthzMiddleware, error) {
    // Compilar políticas OPA
    r := rego.New(
        rego.Query("data.rutapulso.authz.allow"),
        rego.Load([]string{"./policies"}, nil),
    )
    query, err := r.PrepareForEval(context.Background())
    if err != nil {
        return nil, err
    }
    return &AuthzMiddleware{opaClient: query, jwksURL: jwksURL}, nil
}

func (m *AuthzMiddleware) RequirePermission(resource, action string) gin.HandlerFunc {
    return func(c *gin.Context) {
        // 1. Extraer y validar JWT
        token := extractBearerToken(c.GetHeader("Authorization"))
        claims, err := m.validateJWT(token)
        if err != nil {
            c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "invalid_token"})
            return
        }
        
        // 2. Verificar tenant context
        tenantID := c.GetHeader("X-Tenant-ID")
        if tenantID == "" {
            tenantID = claims.TenantID
        }
        if claims.TenantID != tenantID {
            c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "tenant_mismatch"})
            return
        }
        
        // 3. Consultar OPA
        input := map[string]interface{}{
            "method":   c.Request.Method,
            "resource": resource,
            "action":   action,
            "user": map[string]interface{}{
                "sub":         claims.Subject,
                "tenant_id":   claims.TenantID,
                "permissions": claims.Permissions,
            },
            "request": map[string]interface{}{
                "tenant_id": tenantID,
                "path":      c.Request.URL.Path,
            },
        }
        
        results, err := m.opaClient.Eval(context.Background(), rego.EvalInput(input))
        if err != nil || len(results) == 0 || !results[0].Expressions[0].Value.(bool) {
            c.AbortWithStatusJSON(http.StatusForbidden, gin.H{"error": "access_denied"})
            return
        }
        
        // 4. Inyectar tenant context en request
        c.Set("tenant_id", tenantID)
        c.Set("user_id", claims.Subject)
        c.Set("user_permissions", claims.Permissions)
        c.Next()
    }
}
```

## Multi-Tenancy

### Modelo: Schema-per-Tenant (PostgreSQL)

```sql
-- Cada tenant = schema aislado
CREATE SCHEMA tenant_abc123 AUTHORIZATION rutapulso_app;

-- Tablas del tenant
CREATE TABLE tenant_abc123.vehicles (...);
CREATE TABLE tenant_abc123.maintenance_orders (...);
-- ...

-- RLS Policy (defensa en profundidad)
ALTER TABLE tenant_abc123.vehicles ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON tenant_abc123.vehicles
    USING (tenant_id = current_setting('app.current_tenant')::uuid);

-- Bypass solo super-admin (auditado)
CREATE POLICY super_admin_bypass ON tenant_abc123.vehicles
    USING (current_setting('app.bypass_rls', true)::boolean = true);
```

### Context Injection (Middleware)

```go
// Set search_path y app.current_tenant por request
func TenantContextMiddleware() gin.HandlerFunc {
    return func(c *gin.Context) {
        tenantID := c.GetString("tenant_id")
        if tenantID == "" {
            c.Next()
            return
        }
        
        // Set PostgreSQL session variables
        db := c.MustGet("db").(*sql.DB)
        _, err := db.ExecContext(c.Request.Context(), 
            "SET LOCAL app.current_tenant = $1", tenantID)
        if err != nil {
            c.AbortWithStatusJSON(500, gin.H{"error": "tenant_context_failed"})
            return
        }
        
        // Set search_path al schema del tenant
        _, err = db.ExecContext(c.Request.Context(),
            "SET LOCAL search_path = tenant_$1, public", tenantID)
        if err != nil {
            c.AbortWithStatusJSON(500, gin.H{"error": "tenant_context_failed"})
            return
        }
        
        c.Next()
    }
}
```

## Impersonación (Admin Actúa Como Usuario)

```go
// Solo super-admin / tenant-admin, auditado, time-boxed
func ImpersonateUser(adminUserID, targetUserID, tenantID string, duration time.Duration) (string, error) {
    // 1. Verificar permisos admin
    // 2. Generar token de impersonación (JWT con claim `impersonator: adminUserID`)
    // 3. Registrar en audit log: IMPERSONATION_START
    // 4. Programar revocación automática (duration)
    // 5. Retornar token temporal
}

// Audit Log Entry
{
    "event": "IMPERSONATION_START",
    "actor": "admin-user-uuid",
    "target": "target-user-uuid",
    "tenant": "tenant-uuid",
    "duration": "15m",
    "reason": "Support ticket #12345",
    "ip": "203.0.113.45",
    "timestamp": "2026-01-15T10:30:45.123Z"
}
```

## Device Binding & Session Management

```go
// Device Fingerprinting
type DeviceFingerprint struct {
    UserAgent      string `json:"user_agent"`
    ScreenRes      string `json:"screen_res"`
    Timezone       string `json:"timezone"`
    Language       string `json:"language"`
    Platform       string `json:"platform"`
    CanvasHash     string `json:"canvas_hash"`
    WebGLHash      string `json:"webgl_hash"`
    AudioHash      string `json:"audio_hash"`
    FontsHash      string `json:"fonts_hash"`
}

// Al login: generar fingerprint, almacenar en Redis (TTL 30d)
// En cada request: comparar fingerprint actual vs almacenado
// Si mismatch significativo → requerir re-autenticación / MFA
```

## Decisiones Relacionadas

- [ADR-0003](../adr/0003-multi-tenancy-schema.md): Schema-per-tenant
- [Security - Threat Model](threat-model.md)
- [Security - Data Classification](data-classification.md)
- [Architecture - NFRs](../architecture/nfr.md)