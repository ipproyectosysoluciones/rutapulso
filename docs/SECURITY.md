# SECURITY — Modelo de Amenazas y Seguridad
**Proyecto:** RUTAPULSO
**Versión:** 1.0.0
**Fecha:** 2025-01-13
**Clasificación:** INTERNO — Confidencial

---

## 1. Resumen Ejecutivo de Seguridad

RUTAPULSO implementa **Defense in Depth** con capas de seguridad en: red, aplicación, datos, identidad, operaciones. Cumple **OWASP ASVS Level 2**, **ISO 27001 aligned**, **SOC 2 Type II ready**.

| Capa | Controles Principales | Herramientas |
|------|----------------------|--------------|
| **Red** | VPC, Security Groups, WAF, DDoS Protection | AWS/GCP/Azure, Cloudflare |
| **Aplicación** | Secure SDLC, SAST/DAST, WAF, Rate Limiting | GitHub Actions, Trivy, OWASP ZAP |
| **Datos** | Cifrado AES-256, RLS, Tokenización, DLP | PostgreSQL TDE, Vault, OpenTelemetry |
| **Identidad** | OIDC, MFA, RBAC/ABAC, Zero Trust | Keycloak, SPIFFE, OPA |
| **Operaciones** | Immutable Logs, SIEM, Incident Response | Grafana Loki, Falco, Runbooks |

---

## 2. Modelo de Amenazas (STRIDE)

### 2.1 Spoofing (Suplantación de Identidad)

| Amenaza | Vector | Mitigación | Verificación |
|---------|--------|------------|--------------|
| Credenciales robadas | Phishing, Keylogger, Credential Stuffing | **MFA obligatorio** (TOTP, WebAuthn, Push), Rate limiting login, Device fingerprinting | Pen test trimestral, Simulación phishing mensual |
| Session hijacking | XSS, MITM, Token theft | **JWT short-lived** (15min), Refresh token rotation, Secure/HttpOnly/SameSite cookies, mTLS | SAST/DAST, CSP headers, HSTS |
| API key compromise | Logs, Repos, Env vars | **Zero hardcoded secrets**, Vault injection, Short TTL, Scoped permissions | TruffleHog, GitLeaks, Semgrep |
| Identity federation | SAML/OIDC misconfig | **Keycloak hardening**, Validación issuer/audience, PKCE, Nonce | OIDC conformance tests |

### 2.2 Tampering (Manipulación de Datos)

| Amenaza | Vector | Mitigación | Verificación |
|---------|--------|------------|--------------|
| SQL Injection | Inputs no validados | **ORM/Query Builder** (sqlc, Prisma), Prepared statements, Input validation (Zod) | SAST (Semgrep, CodeQL), Unit tests |
| Parameter pollution | Query params, Body | **Strict validation**, Allowlist fields, Content-Type enforcement | ESLint security rules |
| File upload malicioso | Shell upload, Polyglot | **Type validation** (magic bytes), Size limits, Quarantine, AV scan (ClamAV) | Upload tests, VirusTotal API |
| Business logic bypass | IDOR, Race conditions | **ABAC policies** (OPA), Optimistic locking, Idempotency keys | Integration tests, Chaos engineering |
| Supply chain | Dependencias comprometidas | **SBOM** (Syft), SCA (Trivy, OWASP DepCheck), Pin versions, Private registry | Daily scans, Renovate bot |

### 2.3 Repudiation (Repudio)

| Amenaza | Vector | Mitigación | Verificación |
|---------|--------|------------|--------------|
| Acción no trazable | Logs insuficientes | **Audit log inmutable** (Append-only PG, Kafka), Correlation ID, Structured JSON | Log integrity verification (Merkle tree) |
| Timestamp manipulation | Reloj sistema | **NTP sincronizado** (Chrony), Timestamp authority (RFC 3161) | Auditoría logs vs NTP |
| Log deletion | Admin malicioso | **WORM storage** (S3 Object Lock, Immutable PG), Separation of duties | Acceso solo lectura auditores |

### 2.4 Information Disclosure (Fuga de Información)

| Amenaza | Vector | Mitigación | Verificación |
|---------|--------|------------|--------------|
| PII en logs | Debug, Error traces | **Pseudonimización automática**, Structured logging, Field-level filtering | Log sampling review, Regex scans |
| DB exposure | Backup, Replica, Dev | **Cifrado en reposo** (AES-256), RLS, Anonimización dev, No prod data in non-prod | Backup encryption verification |
| API over-fetching | GraphQL/REST sin límites | **Field-level permissions**, Query depth limiting, Cost analysis | GraphQL Armor, REST rate limits |
| Side-channel | Timing, Error messages | **Constant-time comparisons**, Generic error messages, Response padding | Timing attack tests |

### 2.5 Denial of Service (Denegación de Servicio)

| Amenaza | Vector | Mitigación | Verificación |
|---------|--------|------------|--------------|
| Volumétrico | Botnet, Amplification | **Cloudflare/WAF**, DDoS Protection (L3/L4/L7), Anycast | Simulación DDoS anual |
| Aplicación | Slowloris, Regex DoS, Large payloads | **Rate limiting** (token bucket), Request size limits, Timeout enforcement | Locust/k6 load tests |
| Recursos | DB connection exhaustion, Memory | **Connection pooling** (PgBouncer), Circuit breakers (Hystrix/Resilience4j), Resource quotas | Chaos engineering (Litmus) |
| Telemetría flood | Dispositivos comprometidos | **Ingestion quota** por dispositivo, Anomalía detección, Auto-block | Simulación 10k dispositivos |

### 2.6 Elevation of Privilege (Escalación de Privilegios)

| Amenaza | Vector | Mitigación | Verificación |
|---------|--------|------------|--------------|
| Horizontal privilege escalation | IDOR, Broken access control | **ABAC (OPA)**, Resource ownership validation, Tenant isolation (RLS) | Authorization tests (Postman/Newman) |
| Vertical privilege escalation | Role confusion, Token manipulation | **RBAC estricto**, JWT claims validation, Short TTL, Scope separation | Role matrix review, Pen test |
| Container escape | Kernel exploit, Misconfig | **Distroless/gVisor**, Non-root, Read-only fs, Dropped capabilities | Trivy, kube-bench, Falco |
| CI/CD compromise | Poisoned pipeline, Secrets | **Signed commits**, SLSA Level 3, Ephemeral runners, OIDC tokens | Supply chain audit |

---

## 3. Arquitectura de Seguridad

### 3.1 Zero Trust Network

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         ZERO TRUST ARCHITECTURE                         │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                │
│  │   Internet  │───▶│  Cloudflare │───▶│   WAF +     │                │
│  │             │    │   (DDoS,    │    │   Rate      │                │
│  │             │    │    Bot Mgmt)│    │   Limiting  │                │
│  └─────────────┘    └─────────────┘    └──────┬──────┘                │
│                                                │                       │
│                                                ▼                       │
│  ┌─────────────────────────────────────────────────────────────────┐  │
│  │                    SERVICE MESH (Istio/Linkerd)                 │  │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐              │  │
│  │  │ mTLS    │ │ AuthZ   │ │ Telemetry│ │ Circuit  │              │  │
│  │  │ (SPIFFE)│ │ (OPA)   │ │ (Otel)   │ │ Breaker  │              │  │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘              │  │
│  └─────────────────────────────────────────────────────────────────┘  │
│                                                │                       │
│         ┌────────────────────────────────────┼────────────────────┐   │
│         ▼                                    ▼                    ▼   │
│  ┌─────────────┐                      ┌─────────────┐      ┌─────────┐
│  │  Frontend   │                      │  Backend    │      │  Data   │
│  │  (Angular)  │                      │  (Go/TS)    │      │  Layer  │
│  │             │                      │             │      │         │
│  │ • CSP       │                      │ • mTLS      │      │ • RLS   │
│  │ • HSTS      │                      │ • OPA       │      │ • TDE   │
│  │ • Subresource│                     │ • Vault     │      │ • Backup│
│  │   Integrity │                      │ • Audit     │      │   Enc.  │
│  └─────────────┘                      └─────────────┘      └─────────┘
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

### 3.2 Flujo de Autenticación y Autorización

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   User      │────▶│  Keycloak   │────▶│  Access     │────▶│  Resource   │
│   (Browser) │     │  (OIDC)     │     │  Token      │     │  Server     │
└─────────────┘     └─────────────┘     │  (JWT)      │     │  (API)      │
       │                   │            └──────┬──────┘     └──────┬──────┘
       │                   │                   │                   │
       │                   │            ┌──────▼──────┐     ┌──────▼──────┐
       │                   │            │  Refresh    │     │   OPA       │
       │                   │            │  Token      │     │  (Policy)   │
       │                   │            │  (Rotation) │     │             │
       │                   │            └─────────────┘     └──────┬──────┘
       │                   │                                      │
       ▼                   ▼                                      ▼
┌─────────────┐     ┌─────────────┐                       ┌─────────────┐
│  MFA        │     │  Device     │                       │  Decision   │
│  (TOTP/     │     │  Binding    │                       │  (Allow/    │
│   WebAuthn) │     │  (Fingerprint)                       │   Deny)     │
└─────────────┘     └─────────────┘                       └─────────────┘
```

### 3.3 Cifrado de Datos

| Estado | Algoritmo | Gestión Claves | Rotación |
|--------|-----------|----------------|----------|
| **En reposo (DB)** | AES-256-GCM (PostgreSQL TDE) | HashiCorp Vault (Transit) | 90 días |
| **En reposo (Backups)** | AES-256-GCM (S3 SSE-C) | Vault + KMS (AWS/GCP/Azure) | 90 días |
| **En tránsito (Interno)** | TLS 1.3 + mTLS (SPIFFE/SPIRE) | SPIRE (X.509 SVIDs) | 24h (auto) |
| **En tránsito (Externo)** | TLS 1.3 (Cloudflare) | Let's Encrypt / ACME | 90 días |
| **Campos sensibles (PII)** | AES-256-GCM (App-level) | Vault (Per-tenant DEK) | 30 días |
| **Secrets (API keys, etc.)** | Vault Transit / Cloud KMS | Vault (Dynamic secrets) | Según política |

---

## 4. Controles por Capa

### 4.1 Capa de Red

```yaml
# Network Policies (Kubernetes)
network_policies:
  - name: frontend-to-backend
    ingress:
      - from: { namespaceSelector: { matchLabels: { name: frontend } } }
        ports: [{ protocol: TCP, port: 8080 }]
    egress:
      - to: { namespaceSelector: { matchLabels: { name: backend } } }
        ports: [{ protocol: TCP, port: 8080 }]
  
  - name: backend-to-db
    ingress:
      - from: { namespaceSelector: { matchLabels: { name: backend } } }
        ports: [{ protocol: TCP, port: 5432 }]
    egress: []

  - name: deny-all-default
    ingress: []
    egress: []
    podSelector: {}
    policyTypes: [Ingress, Egress]
```

**WAF Rules (Cloudflare/ModSecurity):**
- OWASP Core Rule Set (CRS) 3.3+
- Rate limiting: 100 req/min/IP (API), 10 req/min/IP (Auth)
- Geo-blocking: Países no operativos
- Bot Management: Challenge JS, CAPTCHA en login
- IP Reputation: Block known malicious (AbuseIPDB, AlienVault)

### 4.2 Capa de Aplicación

**Secure Headers (Helmet/NGINX):**
```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' wss://api.rutapulso.com https://api.rutapulso.com; frame-ancestors 'none'; base-uri 'self'; form-action 'self';";
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload";
add_header X-Content-Type-Options "nosniff";
add_header X-Frame-Options "DENY";
add_header X-XSS-Protection "1; mode=block";
add_header Referrer-Policy "strict-origin-when-cross-origin";
add_header Permissions-Policy "geolocation=(), microphone=(), camera=()";
add_header Cross-Origin-Embedder-Policy "require-corp";
add_header Cross-Origin-Opener-Policy "same-origin";
add_header Cross-Origin-Resource-Policy "same-origin";
```

**Input Validation (Zod schemas):**
```typescript
// Ejemplo: Validación estricta para creación de vehículo
export const CreateVehicleSchema = z.object({
  vin: z.string().length(17).regex(/^[A-HJ-NPR-Z0-9]{17}$/),
  licensePlate: z.string().max(10).regex(/^[A-Z0-9\-\s]+$/),
  vehicleTypeId: z.string().uuid(),
  brand: z.string().max(50),
  model: z.string().max(50),
  year: z.number().int().min(1980).max(new Date().getFullYear() + 1),
  engine: z.string().max(50).optional(),
  transmission: z.enum(['MANUAL', 'AUTOMATIC', 'AUTOMATED']).optional(),
  tareWeight: z.number().positive().max(50000).optional(),
  payloadCapacity: z.number().positive().max(50000).optional(),
  axleConfig: z.string().max(20).optional(),
});
```

### 4.3 Capa de Datos

**Row Level Security (PostgreSQL):**
```sql
-- Habilitar RLS en todas las tablas tenant
ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

-- Policy: Solo datos del tenant actual
CREATE POLICY tenant_isolation ON vehicles
  USING (tenant_id = current_setting('app.current_tenant')::uuid);

-- Bypass solo para super-admin (auditado)
CREATE POLICY super_admin_bypass ON vehicles
  USING (current_setting('app.bypass_rls', true)::boolean = true);

-- Índices compuestos con tenant_id primero
CREATE INDEX idx_vehicles_tenant_status ON vehicles (tenant_id, status);
CREATE INDEX idx_vehicles_tenant_driver ON vehicles (tenant_id, driver_id);
```

**Cifrado a Nivel de Campo (pgcrypto):**
```sql
-- Extensión
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Tabla con campos cifrados
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  email CITEXT NOT NULL,
  -- PII cifrado: solo la app puede descifrar
  first_name_enc BYTEA NOT NULL,
  last_name_enc BYTEA NOT NULL,
  phone_enc BYTEA,
  -- Clave de cifrado por tenant (desde Vault)
  encryption_key_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Función helper para cifrar
CREATE OR REPLACE FUNCTION encrypt_pii(plaintext TEXT, key_id UUID)
RETURNS BYTEA AS $$
  SELECT pgp_sym_encrypt(plaintext, get_tenant_key(key_id));
$$ LANGUAGE sql SECURITY DEFINER;

-- Función helper para descifrar
CREATE OR REPLACE FUNCTION decrypt_pii(ciphertext BYTEA, key_id UUID)
RETURNS TEXT AS $$
  SELECT pgp_sym_decrypt(ciphertext, get_tenant_key(key_id));
$$ LANGUAGE sql SECURITY DEFINER;
```

### 4.4 Capa de Identidad

**Keycloak Hardening:**
```yaml
# keycloak-config.yaml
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
  ssoSessionIdleTimeout: 1800
  ssoSessionMaxLifespan: 36000
  offlineSessionIdleTimeout: 2592000
  clientOfflineSessionIdleTimeout: 2592000
  
  # Token Settings
  accessTokenLifespan: 900
  accessTokenLifespanForImplicitFlow: 900
  ssoSessionIdleTimeoutRememberMe: 1209600
  
  # MFA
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
        client.secret.creation.time: "{{current_time}}"
```

---

## 5. Gestión de Secretos

### 5.1 HashiCorp Vault Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         VAULT ARCHITECTURE                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │  Vault Core  │───▶│  Transit     │───▶│  Encryption  │       │
│  │  (HA Raft)   │    │  Engine      │    │  as a Service│       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
│         │                   │                   │                 │
│         ▼                   ▼                   ▼                 │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐       │
│  │  KV v2       │    │  Database    │    │  PKI         │       │
│  │  (Secrets)   │    │  (Dynamic    │    │  (mTLS      │       │
│  │              │    │   Creds)     │    │   Certs)     │       │
│  └──────────────┘    └──────────────┘    └──────────────┘       │
│                                                                   │
│  Mount Points:                                                     │
│  ├── secret/          # Static secrets (API keys, configs)        │
│  ├── database/        # Dynamic DB credentials                    │
│  ├── pki/             # mTLS certificates (SPIRE integration)     │
│  ├── transit/         # Encryption as a Service (field-level)     │
│  ├── cubbyhole/       # Per-token private secrets                 │
│  └── identity/        # Entity/Group management (OIDC sync)       │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### 5.2 Patrones de Inyección de Secretos

**Kubernetes (External Secrets Operator):**
```yaml
# ExternalSecret para API Keys
apiVersion: external-secrets.io/v1beta1
kind: ExternalSecret
metadata:
  name: comms-service-secrets
  namespace: rutapulso-prod
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: vault-backend
    kind: ClusterSecretStore
  target:
    name: comms-service-secrets
    creationPolicy: Owner
  data:
    - secretKey: WHATSAPP_META_APP_SECRET
      remoteRef:
        key: secret/data/rutapulso/prod/comms
        property: WHATSAPP_META_APP_SECRET
    - secretKey: TELEGRAM_BOT_TOKEN
      remoteRef:
        key: secret/data/rutapulso/prod/comms
        property: TELEGRAM_BOT_TOKEN
    - secretKey: RESEND_API_KEY
      remoteRef:
        key: secret/data/rutapulso/prod/comms
        property: RESEND_API_KEY
```

**Application Level (Vault SDK):**
```go
// Go: Field-level encryption using Vault Transit
func EncryptPII(ctx context.Context, plaintext string, tenantID string) (string, error) {
    // Get tenant-specific encryption key
    keyName := fmt.Sprintf("tenant-%s-pii", tenantID)
    
    // Encrypt via Vault Transit
    resp, err := vaultClient.Logical().Write(ctx, fmt.Sprintf("transit/encrypt/%s", keyName), map[string]interface{}{
        "plaintext": base64.StdEncoding.EncodeToString([]byte(plaintext)),
        "type": "aes256-gcm96",
    })
    if err != nil {
        return "", fmt.Errorf("vault encrypt: %w", err)
    }
    
    return resp.Data["ciphertext"].(string), nil
}
```

---

## 6. Logging y Auditoría de Seguridad

### 6.1 Structured Security Logging

```json
{
  "timestamp": "2025-01-13T10:30:45.123Z",
  "level": "WARN",
  "service": "auth-service",
  "trace_id": "abc123-def456",
  "span_id": "span789",
  "event": {
    "type": "AUTHENTICATION_FAILURE",
    "category": "SECURITY",
    "action": "LOGIN_ATTEMPT",
    "outcome": "FAILURE",
    "reason": "INVALID_CREDENTIALS"
  },
  "actor": {
    "type": "USER",
    "id": "unknown",
    "ip": "203.0.113.45",
    "user_agent": "Mozilla/5.0...",
    "geo": { "country": "CO", "city": "Bogotá" }
  },
  "target": {
    "type": "ACCOUNT",
    "identifier": "user@example.com"
  },
  "context": {
    "attempt_count": 3,
    "mfa_required": false,
    "device_fingerprint": "fp_abc123",
    "risk_score": 0.7
  },
  "security": {
    "threat_detected": false,
    "mitre_attack": [],
    "response": "RATE_LIMIT_APPLIED"
  }
}
```

### 6.2 Eventos de Seguridad Auditados

| Categoría | Eventos | Retención | Alerta |
|-----------|---------|-----------|--------|
| **Autenticación** | Login, Logout, MFA, Password change, Account lock | 7 años | Brute force (>5 fallos/15min) |
| **Autorización** | Role change, Permission grant/revoke, Impersonation | 7 años | Privilege escalation |
| **Datos Sensibles** | PII access, Export, Bulk download, Decryption | 7 años | Unusual access pattern |
| **Configuración** | Security policy change, Certificate rotation, Key access | 7 años | Unauthorized config change |
| **Infraestructura** | Deployment, Scale, Network policy, Secret access | 3 años | Drift detection |
| **Aplicación** | Error rates, WAF blocks, Rate limit hits | 1 año | Anomaly detection |

### 6.3 SIEM Rules (Grafana Loki + Prometheus)

```promql
# Alerta: Brute force login
sum by (ip) (rate(auth_login_failure_total[5m])) > 5

# Alerta: Privilege escalation
sum by (user_id) (increase(auth_role_change_total[1h])) > 0

# Alerta: PII bulk access
sum by (user_id) (rate(audit_pii_access_total[1h])) > 100

# Alerta: Certificate expiry
cert_expiry_days < 30

# Alerta: Secret rotation overdue
vault_secret_age_days > 90

# Alerta: WAF block spike
sum(rate(waf_blocked_requests_total[5m])) > 100
```

---

## 7. Incident Response

### 7.1 Playbooks por Tipo de Incidente

| Tipo | Severidad | SLA Detección | SLA Contención | SLA Erradicación | SLA Recuperación |
|------|-----------|---------------|----------------|------------------|------------------|
| **Credential Compromise** | P1 (Crítico) | 15 min | 1 hora | 4 horas | 24 horas |
| **Data Breach (PII)** | P1 (Crítico) | 30 min | 2 horas | 8 horas | 72 horas |
| **Ransomware/Malware** | P1 (Crítico) | 1 hora | 4 horas | 24 horas | 1 semana |
| **DDoS** | P2 (Alto) | 5 min | 15 min | 1 hora | 4 horas |
| **Vulnerability Exploit** | P2 (Alto) | 30 min | 2 horas | 24 horas | 1 semana |
| **Insider Threat** | P2 (Alto) | 1 hora | 4 horas | 8 horas | 2 semanas |
| **Config Drift** | P3 (Medio) | 4 horas | 8 horas | 24 horas | 1 semana |

### 7.2 Flujo de Respuesta

```
INCIDENTE DETECTADO
       │
       ▼
┌──────────────────┐
│  TRIAGE (15 min) │──▶ ¿Falso positivo? ──▶ CERRAR
└──────────────────┘
       │
       ▼
┌──────────────────┐
│  CLASIFICACIÓN   │──▶ P1/P2/P3/P4
└──────────────────┘
       │
       ▼
┌──────────────────┐
│  CONTENCIÓN      │──▶ Aislamiento, Bloqueo, Revocación
└──────────────────┘
       │
       ▼
┌──────────────────┐
│  INVESTIGACIÓN   │──▶ Forensics, Root Cause, Impacto
└──────────────────┘
       │
       ▼
┌──────────────────┐
│  ERRADICACIÓN    │──▶ Parche, Rotación, Limpieza
└──────────────────┘
       │
       ▼
┌──────────────────┐
│  RECUPERACIÓN    │──▶ Restore, Validación, Monitoreo
└──────────────────┘
       │
       ▼
┌──────────────────┐
│  POST-MORTEM     │──▶ RCA, Mejoras, Documentación
└──────────────────┘
```

### 7.3 Comunicación de Incidentes

| Audiencia | Canal | SLA | Plantilla |
|-----------|-------|-----|-----------|
| **Equipo Seguridad** | PagerDuty/Slack #sec-ops | Inmediato | `INCIDENT_ALERT` |
| **On-call Engineer** | PagerDuty (SMS/Call) | 5 min | `PAGE_ENGINEER` |
| **Management** | Email + Slack #leadership | 30 min (P1), 2h (P2) | `EXEC_SUMMARY` |
| **Clientes Afectados** | Email + In-app + Status page | 1h (P1), 4h (P2) | `CUSTOMER_NOTICE` |
| **Autoridades (GDPR/Ley 1581)** | Email certificado + Portal | 24h (P1 breach) | `REGULATOR_NOTICE` |
| **Público (si aplica)** | Status page + Blog + PR | 4h (P1) | `PUBLIC_STATEMENT` |

---

## 8. Compliance y Certificaciones

### 8.1 Marco de Cumplimiento

| Estándar | Estado | Alcance | Próxima Auditoría |
|----------|--------|---------|-------------------|
| **ISO 27001** | En progreso | ISMS completo | Q3 2025 |
| **SOC 2 Type II** | Planificado | Security, Availability, Confidentiality | Q4 2025 |
| **PCI DSS SAQ A** | Aplicable | Solo si procesa pagos directos | Anual |
| **GDPR** | Compliant | Data processing, DPA, SCC | Continuo |
| **Ley 1581 (CO)** | Compliant | Habeas Data, ARCO, Brechas | Continuo |
| **Ley 19.628 (CL)** | Compliant | Protección Vida Privada | Continuo |
| **LFPDPPP (MX)** | Compliant | Aviso Privacidad, ARCO | Continuo |
| **Ley 25.326 (AR)** | Compliant | Protección Datos Personales | Continuo |

### 8.2 Controles Críticos (Top 20 CIS Controls)

| Control | Implementación | Evidencia |
|---------|----------------|-----------|
| **CIS 1** Inventory Hardware | CMDB automatizada (K8s + Cloud API) | Asset register |
| **CIS 2** Inventory Software | SBOM (Syft) + SCA (Trivy) | SBOM artifacts |
| **CIS 3** Data Protection | Cifrado, RLS, DLP, Classification | Encryption audit |
| **CIS 4** Secure Config | IaC (Terraform) + Policy (OPA/Rego) | Drift detection |
| **CIS 5** Account Management | Keycloak + RBAC/ABAC + MFA | Access reviews |
| **CIS 6** Access Control | Zero Trust, OPA, SPIFFE | AuthZ tests |
| **CIS 7** Continuous Vulnerability | Trivy, Dependabot, Renovate | Scan reports |
| **CIS 8** Audit Log Management | Loki + Immutable PG + Correlation ID | Log integrity |
| **CIS 9** Email/Web Protection | Cloudflare WAF + DMARC/DKIM/SPF | Email security |
| **CIS 10** Malware Defense | ClamAV (uploads) + EDR (endpoints) | Scan logs |
| **CIS 11** Data Recovery | Backup (Velero/Restic) + RTO/RPO tested | DR drills |
| **CIS 12** Network Infrastructure | VPC, Security Groups, Service Mesh | Network maps |
| **CIS 13** Network Monitoring | Flow logs + Zeek + Suricata | PCAP retention |
| **CIS 14** Security Awareness | Training trimestral + Phishing sims | Completion rates |
| **CIS 15** Service Provider | Vendor risk assessment (SOC 2, ISO) | Vendor register |
| **CIS 16** Application Security | SAST/DAST/SCA + Secure SDLC | Pipeline reports |
| **CIS 17** Incident Response | Playbooks + Drills + Post-mortems | Exercise logs |
| **CIS 18** Penetration Testing | Anual externo + Continuo interno | Pentest reports |

---

## 9. Testing de Seguridad

### 9.1 Pipeline de Seguridad (GitHub Actions)

```yaml
# .github/workflows/security.yml
name: Security Pipeline
on: [push, pull_request, schedule]

jobs:
  sast:
    name: Static Analysis (SAST)
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run Semgrep
        uses: returntocorp/semgrep-action@v1
      - name: Run CodeQL
        uses: github/codeql-action/analyze@v3
      - name: Run Gosec (Go)
        uses: securego/gosec@master
        with:
          args: ./...

  sca:
    name: Software Composition Analysis
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run Trivy
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: 'fs'
          format: 'sarif'
      - name: Run OWASP Dependency Check
        uses: dependency-check/Dependency-Check_Action@main
      - name: Run Syft (SBOM)
        uses: anchore/sbom-action@v0

  dast:
    name: Dynamic Analysis (DAST)
    runs-on: ubuntu-latest
    if: github.event_name == 'schedule' || github.ref == 'refs/heads/dev'
    steps:
      - name: Deploy to staging
        run: kubectl apply -k infrastructure/kubernetes/overlays/staging
      - name: Run OWASP ZAP
        uses: zaproxy/action-full-scan@v0.10.0
        with:
          target: 'https://staging.rutapulso.com'
      - name: Run Nuclei
        uses: projectdiscovery/nuclei-action@v1

  secrets:
    name: Secret Detection
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with: { fetch-depth: 0 }
      - name: TruffleHog
        uses: trufflesecurity/trufflehog@main
        with:
          extra_args: --fail --json
      - name: GitLeaks
        uses: gitleaks/gitleaks-action@v2

  container:
    name: Container Security
    runs-on: ubuntu-latest
    steps:
      - name: Build images
        run: pnpm docker:build
      - name: Trivy Image Scan
        uses: aquasecurity/trivy-action@master
        with:
          image-ref: 'rutapulso/*:${{ github.sha }}'
          severity: 'CRITICAL,HIGH'
      - name: Hadolint (Dockerfile)
        uses: hadolint/hadolint-action@v3
```

### 9.2 Penetration Testing

| Tipo | Frecuencia | Alcance | Proveedor |
|------|------------|---------|-----------|
| **Externo (Black Box)** | Anual | Perímetro público, API, Auth | Certificado CREST/OSCP |
| **Interno (White Box)** | Semestral | Red interna, K8s, DB, Vault | Equipo interno + Externo |
| **Aplicación Web** | Por release mayor | OWASP Top 10, Business Logic | Burp Suite Pro + Manual |
| **API** | Por release | AuthZ, Rate limiting, Input validation | Postman + Custom scripts |
| **Móvil (PWA/Capacitor)** | Anual | Almacenamiento, Comunicación, Auth | MobSF + Manual |
| **Infraestructura (Cloud)** | Trimestral | IAM, Network, K8s, Config | Scout Suite + Prowler |
| **Red Team** | Anual | Objetivo: Crown Jewels (PII, Keys) | Externo especializado |

---

## 10. Contactos de Seguridad

| Rol | Nombre | Canal | Disponibilidad |
|-----|--------|-------|----------------|
| **CISO / Security Lead** | [Por definir] | Slack #security, PagerDuty | 24/7 |
| **AppSec Engineer** | [Por definir] | Slack #appsec, Email | Horario laboral + On-call |
| **InfraSec Engineer** | [Por definir] | Slack #infrasec, PagerDuty | 24/7 |
| **DPO (Data Protection Officer)** | [Por definir] | Email legal@, Slack #privacy | Horario laboral |
| **Legal/Compliance** | [Por definir] | Email legal@ | Horario laboral |
| **Incident Commander** | Rotación semanal | PagerDuty | 24/7 |

**Reportar Vulnerabilidad:** security@rutapulso.com (PGP: `0xABCDEF1234567890`)
**Reporte de Incidentes:** incidents@rutapulso.com
**Página de Estado:** status.rutapulso.com

---

*Documento vivo — Actualizar con cada incidente, auditoría, cambio normativo o release mayor. Versión sincronizada con PRD specs S11, S14, S15 y COMPLIANCE.md.*