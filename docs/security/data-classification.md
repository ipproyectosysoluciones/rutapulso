---
title: Seguridad — Clasificación de Datos
owner: platform-team
sources:
  - docs/SECURITY.md
  - apps/backend-go/internal/**/domain/**
  - apps/frontend/src/app/**/domain/**
  - docs/PRD.md
  - docs/COMPLIANCE.md
verified: 9f56310
status: current
---

# Clasificación de Datos

## Niveles de Clasificación

| Nivel | Etiqueta | Descripción | Ejemplos | Controles Mínimos |
|-------|----------|-------------|----------|-------------------|
| **L0** | **Público** | Información destinada a publicación externa | Landing page, docs públicas, blog, versión API pública | Ninguno especial |
| **L1** | **Interno** | Información operativa interna, no sensible | Arquitectura, roadmap, métricas agregadas, configs no secretos | RBAC, No exposición externa, Audit log |
| **L2** | **Confidencial** | Información sensible del negocio | Código fuente, infraestructura, secretos configs, algoritmos, estrategias | RBAC + MFA, Audit log detallado, Vault, No logging, Encriptación en reposo/tránsito |
| **L3** | **Restringido (PII/Financiero)** | Datos personales, financieros, credenciales, claves criptográficas | Ver tabla detallada abajo | Field-level encryption, RLS, DLP, Just-in-time access, Retención legal, DPIA |

## Inventario de Datos por Clasificación

### L3 - Restringido (PII / Financiero / Credenciales)

| Dato | Entidad / Tabla | Clasificación | Regulación | Cifrado | Retención | Acceso |
|------|-----------------|---------------|------------|---------|-----------|--------|
| **Nombre completo** | `users`, `drivers`, `customers.contacts` | PII | GDPR, Ley 1581, LFPDPPP, Ley 25.326 | Field-level (Vault Transit) | 7 años post-relación | Need-to-know, JIT |
| **Email** | `users`, `drivers`, `customers.contacts` | PII | GDPR, Ley 1581, LFPDPPP, Ley 25.326 | Field-level (Vault Transit) | 7 años post-relación | Need-to-know, JIT |
| **Teléfono** | `users`, `drivers`, `customers.contacts` | PII | GDPR, Ley 1581, LFPDPPP, Ley 25.326 | Field-level (Vault Transit) | 7 años post-relación | Need-to-know, JIT |
| **Documento identidad (CC, NIT, RUT, RFC, CUIT, DNI)** | `drivers`, `customers`, `workshops` | PII + Financiero | Ley 1581, LFPDPPP, Ley 25.326, SAT, AFIP | Field-level (Vault Transit) | 10 años (fiscal) | Need-to-know, JIT |
| **Licencia conducción** | `drivers` | PII | Ley 1581, LFPDPPP | Field-level (Vault Transit) | Vigencia + 5 años | Need-to-know, JIT |
| **Cuenta bancaria** | `customers`, `workshops`, `finance.accounts` | Financiero | PCI-DSS (si aplica), Ley 1581 | Field-level (Vault Transit) | 10 años (fiscal) | Solo Finance + Admin, JIT |
| **Tarjeta crédito/débito (tokenizada)** | `fuel.cards`, `finance.payments` | Financiero | PCI-DSS SAQ A | Tokenización (no almacenar PAN), Vault Transit | Según PCI | Solo Finance + Fuel, JIT |
| **Claves API / Secrets** | `vault KV`, `k8s secrets` | Credenciales | N/A | Vault Transit / KMS | Rotación 90d | Solo servicio owner, JIT |
| **Certificados digitales (facturación)** | `vault PKI`, `tenant config` | Credenciales + Legal | DIAN, SII, SAT, AFIP | Vault PKI (HSM si disponible) | Vigencia + 5 años | Solo CRM/E-invoicing, JIT |
| **Firma digital / Private keys** | `vault PKI/Transit` | Credenciales | Todas facturación | Vault Transit (HSM) | Vigencia cert + 5 años | Solo servicio firmante, JIT |
| **Ubicación GPS precisa (conductores)** | `telemetry.readings`, `trips` | PII + Tracking | GDPR, Ley 1581 | Field-level (Vault Transit) para PII; Agregado para analytics | 2 años (operativo) | Solo Telemetry + Fleet + Driver (own), JIT |
| **Datos biométricos (WebAuthn, huella)** | `users.mfa_credentials` | PII Sensible | GDPR Art. 9, Ley 1581 | Vault Transit + WebAuthn (credencial en authenticator) | Vigencia credencial | Solo Auth Service, Nunca en logs |
| **Salud (licencias médicas, certificados)** | `drivers.medical_certs` | PII Sensible (Salud) | GDPR Art. 9, Ley 1581 | Field-level (Vault Transit) | Vigencia + 10 años | Solo HR/Fleet Admin, JIT |

### L2 - Confidencial (Negocio)

| Dato | Entidad / Tabla | Clasificación | Cifrado | Retención | Acceso |
|------|-----------------|---------------|---------|-----------|--------|
| **Estrategia precios / Márgenes** | `finance.budgets`, `crm.quotes` | Confidencial | En reposo (TDE) | 7 años | Finance + Management |
| **Algoritmos predictivos / ML** | `telemetry.anomaly_rules`, `fuel.efficiency_models` | Confidencial | En reposo (TDE) | Indefinido | Data Science + Platform |
| **Configuraciones infraestructura** | `k8s manifests`, `terraform state`, `vault configs` | Confidencial | En reposo (TDE) + Vault | Indefinido | Platform + DevOps |
| **Código fuente** | `git repos` | Confidencial | En reposo (Git) | Indefinido | Engineering |
| **Roadmap / Features no lanzadas** | `docs/ROADMAP.md`, `odd/tasks/` | Confidencial | En reposo | Hasta lanzamiento | Product + Engineering |
| **Vulnerabilidades / Incidentes** | `security incidents`, `audit logs` | Confidencial | En reposo (TDE) | 7 años | SecOps + Management |

### L1 - Interno (Operacional)

| Dato | Entidad / Tabla | Clasificación | Cifrado | Retención | Acceso |
|------|-----------------|---------------|---------|-----------|--------|
| **Métricas agregadas (KPIs)** | `analytics`, `dashboards` | Interno | En reposo (TDE) | 13 meses | Todos empleados |
| **Logs operacionales (sin PII)** | `loki`, `audit_logs` | Interno | En reposo (TDE) | 90 días (logs), 7 años (audit) | Platform + Support |
| **Catálogos (tipos vehículo, monedas, países)** | `public.catalogs` | Interno | En reposo (TDE) | Indefinido | Todos (read-only) |
| **Configuración tenant (no secretos)** | `tenant.settings`, `feature_flags` | Interno | En reposo (TDE) | Indefinido | Tenant Admin + Platform |

### L0 - Público

| Dato | Fuente | Clasificación | Controles |
|------|--------|---------------|-----------|
| **Documentación pública** | `docs/`, `README.md` | Público | Ninguno |
| **API pública (OpenAPI spec)** | `docs/api/` | Público | Rate limiting, No PII |
| **Blog / Marketing** | `marketing/` | Público | Ninguno |
| **Status page** | `status.rutapulso.com` | Público | Métricas agregadas anónimas |

## Controles por Clasificación

### L3 - Restringido

```yaml
controls:
  encryption:
    at_rest: "AES-256-GCM (Vault Transit per-tenant DEK + PostgreSQL TDE + S3 SSE-C)"
    in_transit: "TLS 1.3 (externo) + mTLS SPIFFE (interno)"
    in_use: "Memory protection (no swap), Secure enclaves para keys (HSM/Vault)"
  
  access_control:
    model: "ABAC (OPA) + RBAC (Keycloak) + RLS (PostgreSQL)"
    principle: "Least privilege + Need-to-know + Just-in-time (JIT)"
    approval: "Dual approval para acceso L3 (requester + approver)"
    duration: "Máximo 4 horas (time-boxed), auto-revocación"
    logging: "Todos los accesos auditados (who, what, when, why, result)"
  
  data_lifecycle:
    creation: "Validación esquema + Cifrado automático (middleware)"
    storage: "Tenant-isolated schema + Field-level encryption + RLS"
    processing: "Pseudonimización en logs + No PII en analytics raw"
    sharing: "Solo via API controlada + DPA/SCC para terceros + Data minimization"
    retention: "Por regulación (ver tabla) + Legal hold capability"
    disposal: "Cryptographic erasure (key destruction) + Secure deletion verification"
  
  monitoring:
    dlp: "Regex/ML scanning en egress (email, API, uploads, exports)"
    anomaly: "Access pattern analysis (impossible travel, bulk access, off-hours)"
    alerts: "P1 para bulk PII access, P2 para off-hours admin access"
  
  compliance:
    gdpr: "DPA firmados, SCC para transferencias, Derecho al olvido API (Art. 17)"
    ley1581: "Habeas Data, ARCO API, Oficial privacidad, Brechas 24h SIC"
    ley19628: "Consentimiento informado, Portabilidad, Delegado protección, Brechas 24h CMF"
    lfpdp: "Aviso privacidad, ARCO, Transferencias internacionales, Lineamientos 2025"
    ley25326: "Consentimiento libre, ARCO, Registro AAIP, Brechas inmediata"
    pci_dss: "SAQ A (no almacenar PAN), Tokenización, Vault Transit"
```

### L2 - Confidencial

```yaml
controls:
  encryption:
    at_rest: "AES-256 (PostgreSQL TDE, S3 SSE-C)"
    in_transit: "TLS 1.3 + mTLS"
  
  access_control:
    model: "RBAC + ABAC (OPA)"
    principle: "Least privilege"
    logging: "Accesos de escritura auditados"
  
  data_lifecycle:
    retention: "7 años por defecto"
    disposal: "Secure deletion"
  
  monitoring:
    anomaly: "Access pattern analysis"
```

### L1 - Interno

```yaml
controls:
  encryption:
    at_rest: "AES-256 (TDE)"
    in_transit: "TLS 1.3"
  
  access_control:
    model: "RBAC"
    principle: "Company-wide read, role-based write"
  
  data_lifecycle:
    retention: "13 meses (metrics), 90 días (logs), 7 años (audit)"
```

### L0 - Público

```yaml
controls:
  access_control: "Public read, authenticated write (si aplica)"
  rate_limiting: "Standard API limits"
  no_pii: "Verificado en CI (no PII en public specs)"
```

## Data Flow por Clasificación

```mermaid
flowchart LR
    subgraph Input["Ingesta"]
        UserInput["User Input\n(Forms, Mobile, API)"]
        DeviceInput["Device Telemetry\n(GPS, CAN, TPMS)"]
        ExternalInput["External APIs\n(Gov, Fuel, WhatsApp)"]
    end
    
    subgraph Classification["Clasificación Automática"]
        Classifier["Data Classifier\n(Middleware + Schema Tags)"]
        Tags["L0/L1/L2/L3 Tags\n+ Regulatory Tags"]
    end
    
    subgraph Processing["Procesamiento"]
        Encrypt["Field Encryption\n(Vault Transit)"]
        Pseudonymize["Pseudonymization\n(Logs, Analytics)"]
        Validate["Schema Validation\n(Zod/Protobuf)"]
        Authorize["ABAC Check\n(OPA)"]
    end
    
    subgraph Storage["Almacenamiento"]
        PG[("PostgreSQL\nRLS + TDE")]
        TSDB[("TimescaleDB\nCompression")]
        Vault[("Vault\nTransit + PKI")]
        S3[("S3\nSSE-C + Versioning")]
    end
    
    subgraph Output["Salida"]
        API["API Responses\n(Field Filtering)"]
        Export["Exports/Reports\n(Anonymized/Aggregated)"]
        Webhook["Webhooks\n(Signed + Filtered)"]
        Audit["Audit Log\n(Immutable)"]
    end
    
    UserInput --> Classifier
    DeviceInput --> Classifier
    ExternalInput --> Classifier
    
    Classifier --> Tags
    Tags --> Encrypt
    Tags --> Pseudonymize
    Tags --> Validate
    Tags --> Authorize
    
    Encrypt --> PG
    Encrypt --> TSDB
    Encrypt --> Vault
    Encrypt --> S3
    
    PG --> API
    TSDB --> API
    Vault --> API
    S3 --> API
    
    API --> Export
    API --> Webhook
    Audit -.-> PG
    Audit -.-> TSDB
```

## Etiquetado en Esquema (Schema Tags)

```sql
-- Ejemplo: Tabla drivers con etiquetas de clasificación
COMMENT ON TABLE tenant_drivers IS 'CLASSIFICATION:L3,PII:HIGH,REGULATION:GDPR,LEY1581,LFPDPPP,LEY25326';

COMMENT ON COLUMN tenant_drivers.first_name IS 'CLASSIFICATION:L3,PII:NAME,ENCRYPT:VAULT_TRANSIT,RETENTION:7Y_POST_RELATION';
COMMENT ON COLUMN tenant_drivers.last_name IS 'CLASSIFICATION:L3,PII:NAME,ENCRYPT:VAULT_TRANSIT,RETENTION:7Y_POST_RELATION';
COMMENT ON COLUMN tenant_drivers.license_number IS 'CLASSIFICATION:L3,PII:GOV_ID,ENCRYPT:VAULT_TRANSIT,RETENTION:LICENSE_EXPIRY_PLUS_5Y';
COMMENT ON COLUMN tenant_drivers.phone IS 'CLASSIFICATION:L3,PII:CONTACT,ENCRYPT:VAULT_TRANSIT,RETENTION:7Y_POST_RELATION';
COMMENT ON COLUMN tenant_drivers.license_expiry IS 'CLASSIFICATION:L2,SENSITIVE:DATE,RETENTION:LICENSE_EXPIRY_PLUS_5Y';
COMMENT ON COLUMN tenant_drivers.scorecard_safety IS 'CLASSIFICATION:L1,INTERNAL:METRIC,RETENTION:3Y';
COMMENT ON COLUMN tenant_drivers.created_at IS 'CLASSIFICATION:L1,INTERNAL:AUDIT,RETENTION:7Y';
```

## Data Protection Impact Assessment (DPIA) Triggers

Ejecutar DPIA cuando:
- [ ] Nuevo procesamiento de datos L3 (PII sensible, financiero, biométrico)
- [ ] Cambio en finalidad del procesamiento existente
- [ ] Nueva tecnología (IA/ML, blockchain, nuevo proveedor cloud)
- [ ] Procesamiento a gran escala (>10k sujetos, >1M registros/día)
- [ ] Monitoreo sistemático (tracking GPS continuo, scoring conductores)
- [ ] Decisiones automatizadas con efecto legal (credit scoring, driver scoring)
- [ ] Transferencia internacional a país sin adecuación (SCC required)

## Decisiones Relacionadas

- [Security - Threat Model](threat-model.md)
- [Security - Auth](auth.md)
- [Architecture - NFRs](../architecture/nfr.md)
- [Compliance](../COMPLIANCE.md)
- [ADR-0003](../adr/0003-multi-tenancy-schema.md): Schema-per-tenant