# COMPLIANCE — Cumplimiento Legal y Regulatorio por País
**Proyecto:** RUTAPULSO
**Versión:** 1.0.0
**Fecha:** 2024-12-14

---

## 1. Resumen de Jurisdicciones

| País | Ley Principal Protección Datos | Facturación Electrónica | Normativa Contable | Moneda | Idioma |
|------|-------------------------------|------------------------|-------------------|--------|--------|
| **Colombia** | Ley 1581/2012 + Dec. 1377/2013 | DIAN Res. 000042 | NIIF / ColGAAP | COP | es-CO |
| **Chile** | Ley 19.628 + Ley 21.719/2024 | SII DTE | IFRS (NCG 461) | CLP | es-CL |
| **México** | LFPDPPP + GDPR-like | SAT CFDI 4.0 + Carta Porte | NIF (CINIF) | MXN | es-MX |
| **Argentina** | Ley 25.326 + Dec. 1558/2001 | AFIP RG 5629/2024 | RT FACPCE | ARS | es-AR |

---

## 2. Protección de Datos Personales

### 2.1 Colombia — Ley 1581/2012 (Habeas Data)

| Requisito | Implementación RUTAPULSO |
|-----------|-------------------------|
| **Consentimiento** | Explícito, informado, previo — Checkbox granular por finalidad |
| **Derechos ARCO** | API `/privacy/arco` — Acceso, Rectificación, Cancelación, Oposición (15 días hábiles) |
| **Oficial de Privacidad** | Configurable por tenant — Notificaciones automáticas |
| **Aviso de Privacidad** | Plantilla multi-país — Versiónada, aceptación trazada |
| **Transferencia Internacional** | Cláusulas contractuales tipo (SCC) + Evaluación de adecuación |
| **Notificación Brechas** | 24h a autoridad (SIC) + Afectados — Automatizado via n8n |
| **Retención** | Según finalidad + 5 años mínimo legal — Política configurable |

**Autoridad:** Superintendencia de Industria y Comercio (SIC)

### 2.2 Chile — Ley 19.628 + Ley 21.719/2024

| Requisito | Implementación RUTAPULSO |
|-----------|-------------------------|
| **Consentimiento** | Informado, expreso, libre — Registro de consentimientos versionado |
| **Derechos ARCO** | API `/privacy/arco` — Acceso, Rectificación, Cancelación, Oposición, Portabilidad |
| **Delegado de Protección** | Obligatorio para tratamientos de riesgo — Configurable |
| **Notificación Brechas** | 24h a autoridad (CMF/PDP) + Afectados — Automatizado |
| **Registro de Actividades** | ROPA automático — Exportable para auditoría |
| **Evaluación Impacto (EIPD)** | Trigger automático para: profiling, datos sensibles, gran escala |
| **Transferencia Internacional** | Países adecuados + SCC + BCR — Validación automática |

**Autoridad:** Comisión para el Mercado Financiero (CMF) / Nueva Agencia de Protección de Datos Personales (Ley 21.719)

### 2.3 México — LFPDPPP (Ley Federal de Protección de Datos Personales en Posesión de Particulares)

| Requisito | Implementación RUTAPULSO |
|-----------|-------------------------|
| **Consentimiento** | Expreso (datos sensibles) / Tácito (otros) — Aviso de privacidad integral/simplificado |
| **Derechos ARCO** | API `/privacy/arco` — 20 días hábiles respuesta |
| **Aviso de Privacidad** | Integral (completo) + Simplificado (corto) + Corto (QR) — Multi-idioma |
| **Transferencia** | Carta de consentimiento para transferencias nacionales/internacionales |
| **Notificación Brechas** | Inmediata a INAI + Afectados — Automatizado |
| **Lineamientos 2025** | Privacy by Design, Privacy by Default, Accountability — Implementados en arquitectura |
| **Datos Sensibles** | Tratamiento especial: salud (licencias), biométricos (acceso), financieros |

**Autoridad:** INAI (Instituto Nacional de Transparencia, Acceso a la Información y Protección de Datos Personales)

### 2.4 Argentina — Ley 25.326 + Dec. 1558/2001

| Requisito | Implementación RUTAPULSO |
|-----------|-------------------------|
| **Consentimiento** | Libre, expreso, informado — Registro de consentimientos |
| **Derechos ARCO** | API `/privacy/arco` — 10 días hábiles (acceso), 5 días (rectificación/supresión) |
| **Registro de Bases de Datos** | Inscripción obligatoria AAIP — Automatizado por tenant |
| **Notificación Brechas** | Inmediata a AAIP + Afectados — Automatizado |
| **Seguridad** | Medidas técnicas/organizativas — ISO 27001 aligned |
| **Transferencia Internacional** | Países con nivel adecuado (UE, etc.) + Cláusulas modelo AAIP |
| **Datos Sensibles** | Consentimiento escrito — Especial para: salud, biométricos, origen racial/étnico |

**Autoridad:** AAIP (Agencia de Acceso a la Información Pública)

---

## 3. Facturación Electrónica — Especificaciones Técnicas

### 3.1 Colombia — DIAN (Resolución 000042/2020)

```
┌─────────────────────────────────────────────────────────────────┐
│                    FACTURA ELECTRÓNICA COLOMBIA                 │
├─────────────────────────────────────────────────────────────────┤
│ Formato:          UBL 2.1 (Factura, NC, ND, Doc. Soporte)       │
│ Firma:            XAdES-BES + Certificado Digital (Software/HW) │
│ Timestamp:        TSA Autorizada (Certicámara, Andescert, etc.) │
│ Envío:            API REST DIAN (HTTPS, Mutual TLS)             │
│ Paquete:          ZIP (XML + PDF + Gráfica QR)                  │
│ Validación:       CUFE (SHA-384) + QR Código                    │
│ Eventos:          Recibido → Procesando → Aceptado/Rechazado    │
│ Contingencia:     Res. 000030 (72h para envío posterior)        │
│ Retención:        5 años (XML + PDF + Logs)                     │
└─────────────────────────────────────────────────────────────────┘
```

**Endpoints DIAN:**
- `https://vpfe-hab.dian.gov.co/WcfDianCustomerServices.svc` (Habilitación)
- `https://vpfe.dian.gov.co/WcfDianCustomerServices.svc` (Producción)
- `https://facturaelectronica.dian.gov.co/` (Consulta pública)

**Códigos de Error Comunes:**
| Código | Descripción | Acción |
|--------|-------------|--------|
| 0280 | Error firma digital | Regenerar certificado |
| 0290 | Error esquema XML | Validar contra XSD UBL 2.1 |
| 0300 | CUFE duplicado | Verificar numeración |
| 0310 | Certificado vencido | Renovar certificado (30d antes) |

---

### 3.2 Chile — SII (DTE)

```
┌─────────────────────────────────────────────────────────────────┐
│                    DTE CHILE (SII)                              │
├─────────────────────────────────────────────────────────────────┤
│ Formato:          XML DTE (Tipo 33, 34, 56, 61, 52, etc.)       │
│ Firma:            XAdES-BES + Certificado SII (Software)        │
│ Algoritmo:        RSA-SHA1 (canonicalización)                   │
│ Envío:            Web Service SII (SOAP/HTTPS)                  │
│ CAF:              Código Autorización Folios (XML firmado SII)  │
│ Timbraje:         TrackID → ConsultaEstado → Timbraje           │
│ Eventos:          Enviado → Procesado → Aceptado/Rechazado      │
│ Contingencia:     Folios contingencia (Res. Exenta SII)         │
│ Retención:        6 años (XML + PDF + Logs SII)                 │
└─────────────────────────────────────────────────────────────────┘
```

**Tipos de Documento (DTE):**
| Tipo | Descripción | Uso RUTAPULSO |
|------|-------------|---------------|
| 33 | Factura Electrónica | Facturas ventas (IVA afecto) |
| 34 | Factura No Afecta/Exenta | Servicios exentos |
| 39 | Boleta Electrónica | Ventas consumidor final |
| 41 | Factura de Compra | Compras a proveedores no emisores |
| 52 | Guía de Despacho Electrónica | Traslados mercancías |
| 56 | Nota de Débito | Ajustes precio/cantidad |
| 61 | Nota de Crédito | Devoluciones, descuentos |
| 110 | Factura de Exportación | Ventas internacionales |
| 111 | Nota Débito Exportación | Ajustes exportación |
| 112 | Nota Crédito Exportación | Devoluciones exportación |

**Web Services SII:**
- `https://maullin.sii.cl/DTEWS/` (Certificación)
- `https://palena.sii.cl/DTEWS/` (Producción)
- `https://www.sii.cl/factura_electronica/` (Portal)

---

### 3.3 México — SAT CFDI 4.0 + Carta Porte 3.0

```
┌─────────────────────────────────────────────────────────────────┐
│                    CFDI 4.0 + CARTA PORTE 3.0                   │
├─────────────────────────────────────────────────────────────────┤
│ Formato:          CFDI 4.0 XML + Complemento Carta Porte 3.0    │
│ Firma:            e.firma (FIEL) + CSD (Sello Digital)          │
│ Cadena Original:  ||| + XPath (SAT estándar)                    │
│ Timbrado:         PAC (Proveedor Autorizado Certificación)      │
│ Validación:       UUID + Sello SAT + QR + Cadena Original       │
│ Carta Porte 3.0:  Obligatorio para autotransporte federal       │
│   - Ubicaciones:  Origen, Destino, Paradas intermedias          │
│   - Mercancías:   Descripción, Cantidad, Peso, Valor            │
│   - Autotransporte: Permiso SCT, Placas, Configuración vehicular│
│   - Figuras:      Remitente, Destinatario, Transportista        │
│ Eventos:          Timbrado → Cancelación (acuse SAT)            │
│ Contingencia:     No aplica (timbrado tiempo real obligatorio)  │
│ Retención:        5 años (XML timbrado + PDF + Acuses)          │
└─────────────────────────────────────────────────────────────────┘
```

**Complementos Obligatorios Transporte:**
| Complemento | Versión | Descripción |
|-------------|---------|-------------|
| Carta Porte | 3.0 | Traslado mercancías (obligatorio 2024) |
| Nómina | 1.2 | Pagos a conductores/empleados |
| Comercio Exterior | 1.1 | Importación/Exportación |
| Vehículo Usado | 1.0 | Venta vehículos seminuevos |

**PACs Certificados (Principales):**
- Factura.com (Solución Factible)
- SW (Sistemas y Aplicaciones)
- Facturalia
- Facturama
- Contpaqi
- Bind ERP

**Validaciones Críticas Carta Porte 3.0:**
- `Ubicación.Origen.TipoUbicacion` = "Origen"
- `Ubicación.Destino.TipoUbicacion` = "Destino"
- `Mercancias.BienesTransp` = Clave SAT correcta
- `Autotransporte.PermSCT` = Vigente
- `Autotransporte.IdentificacionVehicular` = Placas + Configuración
- `Figuras.Transportista.RFC` = RFC transportista válido

---

### 3.4 Argentina — AFIP (RG 5629/2024)

```
┌─────────────────────────────────────────────────────────────────┐
│                    FACTURA ELECTRÓNICA AFIP                     │
├─────────────────────────────────────────────────────────────────┤
│ Formato:          XML AFIP (FE)                                 │
│ Autenticación:    WSAA (Login Ticket) + WSFE (Facturación)      │
│ Certificado:      AFIP (Software) — RSA 2048 + SHA256           │
│ Envío:            Web Service AFIP (SOAP/HTTPS)                 │
│ Autorización:     CAE (Código Autorización Electrónico)         │
│ QR:               Código QR AFIP (CAE + CUIT + PtoVta + Tipo)   │
│ Tipos:            A, B, C, M, E (Factura, NC, ND)              │
│ Eventos:          Autorizado → Rechazado → Anulado → Observado  │
│ Contingencia:     RG 1415 (CAE contingencia → 10 días)         │
│ Retención:        10 años (XML + PDF + CAE)                     │
└─────────────────────────────────────────────────────────────────┘
```

**Tipos de Comprobante:**
| Tipo | Letra | Descripción | Uso |
|------|-------|-------------|-----|
| 1 | A | Factura A | Responsable Inscripto → Responsable Inscripto |
| 6 | A | Nota Crédito A | Devoluciones Factura A |
| 3 | A | Nota Débito A | Ajustes Factura A |
| 11 | B | Factura B | Responsable Inscripto → Consumidor Final/Monotributista |
| 12 | B | Nota Crédito B | Devoluciones Factura B |
| 13 | B | Nota Débito B | Ajustes Factura B |
| 51 | M | Factura M | Monotributista |
| 52 | M | Nota Crédito M | Devoluciones Factura M |
| 53 | M | Nota Débito M | Ajustes Factura M |
| 19 | E | Factura E | Exportación |
| 20 | E | Nota Crédito E | Devoluciones Exportación |
| 21 | E | Nota Débito E | Ajustes Exportación |

**Web Services AFIP:**
- `https://wsaahomo.afip.gov.ar/ws/services/LoginCms` (WSAA Homologación)
- `https://wsaa.afip.gov.ar/ws/services/LoginCms` (WSAA Producción)
- `https://wswhomo.afip.gov.ar/wsfev1/service.asmx` (WSFEv1 Homologación)
- `https://servicios1.afip.gov.ar/wsfev1/service.asmx` (WSFEv1 Producción)

**RG 5629/2024 - Cambios Clave 2024:**
- Facturación obligatoria para todos los responsables inscriptos
- QR código obligatorio en todos los comprobantes
- Webhooks para notificación de estados (nuevo)
- Validación de domicilio fiscal electrónico

---

## 4. Normativa Contable por País

### 4.1 Colombia — NIIF / ColGAAP

| Grupo | Norma | Aplicación RUTAPULSO |
|-------|-------|---------------------|
| **Grupo 1** (Activos > 30.000 SMMLV o PI > 1.000 SMMLV) | NIIF Plenas (IASB) | Plan contable completo NIIF — Consolidación obligatoria |
| **Grupo 2** (Activos 5.000-30.000 SMMLV o PI 1.000-5.000 SMMLV) | NIIF para PYMES | Plan contable simplificado — Sin consolidación |
| **Grupo 3** (Resto) | NIIF para Microempresas | Plan contable mínimo — Solo estados básicos |

**Decretos Clave:**
- **DUR 2420/2015** (Grupo 1) — NIIF Plenas
- **DUR 2496/2015** (Grupo 2) — NIIF para PYMES
- **DUR 2615/2015** (Grupo 3) — NIIF Microempresas
- **Ley 1314/2009** — Convergencia NIIF Colombia

**Diferencias Clave Contable vs Fiscal:**
| Concepto | Contable (NIIF) | Fiscal (Colombiano) | Conciliación |
|----------|-----------------|---------------------|--------------|
| Activos Fijos | Costo / Valor Razonable | Costo histórico + Ajuste inflación | Anexo 1 Dian |
| Deterioro | Prueba deterioro (NIC 36) | No deducible | Diferencia temporal |
| Provisiones | Probable + Estimable | Solo ciertas provisiones | Conciliación fiscal |
| Ingresos | NIIF 15 (5 pasos) | Devengado causado | Diferencia temporal |

---

### 4.2 Chile — IFRS (NCG 461 CMF)

| Norma | Descripción | Aplicación |
|-------|-------------|------------|
| **NCG 461** | Norma de Carácter General 461 CMF | IFRS completo para entidades supervisadas |
| **Ley 18.046** | Ley de Sociedades Anónimas | Gov. corporativo, estados financieros |
| **NCG 30** | Formatos estados financieros | Estructura presentación |
| **NCG 471** | Información por segmentos | Segmentos operativos (flotas, talleres, etc.) |

**Particularidades Chile:**
- **UF (Unidad de Fomento):** Indexación inflación — Contratos largo plazo
- **Impuesto Primera Categoría:** 27% (régimen Pro-Pyme) / 25% (general)
- **IVA:** 19% — Crédito/débito fiscal mensual (F29)
- **PPM:** Pago Provisional Mensual — Anticipo renta

---

### 4.3 México — NIF (CINIF)

| NIF | Tema | Aplicación RUTAPULSO |
|-----|------|---------------------|
| **NIF A-1** | Estructura normas | Marco conceptual |
| **NIF B-1** | Estado posición financiera | Balance general |
| **NIF B-2** | Estado resultados | Estado de resultados integral |
| **NIF B-3** | Estado flujo efectivo | Flujo directo/indirecto |
| **NIF B-4** | Estado cambios capital | Capital contable |
| **NIF C-3** | Cuentas por cobrar | Factoraje, descuento |
| **NIF C-6** | Propiedades, planta, equipo | Activos fijos flotas |
| **NIF C-9** | Provisiones, contingencias | Garantías, litigios |
| **NIF D-3** | Ingresos | Contratos clientes (NIIF 15 aligned) |
| **NIF D-4** | Arrendamientos | IFRS 16 aligned (NIF D-5) |

**Particularidades México:**
- **CFDI 4.0:** Factura = Comprobante fiscal = Contabilidad (integrado)
- **DIOT:** Declaración Informativa Operaciones con Terceros (mensual)
- **Conciliación Fiscal (Art. 33 CFF):** Ajuste contable → fiscal
- **e.firma + CSD:** Identidad digital = Firma contable válida

---

### 4.4 Argentina — RT FACPCE

| RT | Tema | Aplicación |
|----|------|------------|
| **RT 26** | Estados financieros | Estructura, presentación, revelaciones |
| **RT 48** | Consolidación | Grupo económico, método participación |
| **RT 49** | Instrumentos financieros | IFRS 9 aligned |
| **RT 50** | Ingresos | IFRS 15 aligned |
| **RT 51** | Arrendamientos | IFRS 16 aligned |
| **RT 52** | Seguros | IFRS 17 aligned |

**Particularidades Argentina:**
- **Ajuste por Inflación (Ley 27.430):** Obligatorio desde 2018 — Coeficientes INDEC
- **IVA:** 21% (general) / 10.5% (reducido) / 27% (incrementado)
- **Ganancias:** 25% (sociedades) / 35% (personas altas rentas)
- **IIBB:** Ingresos Brutos — Jurisdiccional (CABA, Buenos Aires, etc.)
- **Retenciones:** Múltiples regímenes (SICORE, SIRCREB, etc.)

---

## 5. Configuración por Tenant (Multi-País)

### 5.1 Onboarding Automatizado

```yaml
# Configuración generada automáticamente al crear tenant
tenant_config:
  country: "CO"  # CO | CL | MX | AR
  currency: "COP"
  timezone: "America/Bogota"
  locale: "es-CO"
  
  # Facturación electrónica
  einvoicing:
    provider: "carvajal"  # carvajal | tecnoimpresores | facturatech | custom
    certificate:
      type: "software"  # software | hardware (HSM)
      renewal_days_before: 30
      vault_path: "secrets/tenant-{id}/einvoicing/cert"
    numbering:
      prefix: "FE"
      series: "A"
      range_start: 1
      range_end: 999999999
      resolution: "18760000001234"  # DIAN resolution number
    templates:
      pdf: "colombia-standard"
      qr_size: 40
    contingency:
      enabled: true
      max_hours: 72
      auto_retry: true
  
  # Contabilidad
  accounting:
    standard: "NIIF_PLENAS"  # NIIF_PLENAS | NIIF_PYMES | NIIF_MICRO | IFRS | NIF | RT_FACPCE
    chart_of_accounts: "colombia-niif-plenas"
    tax_calendar:
      - {tax: "IVA", frequency: "bimonthly", due_day: 15}
      - {tax: "ICA", frequency: "monthly", due_day: 20}
      - {tax: "RETENTIONS", frequency: "monthly", due_day: 10}
      - {tax: "INCOME_TAX", frequency: "annual", due_month: 4}
  
  # Protección datos
  privacy:
    law: "LEY_1581"
    dpo_required: true
    breach_notification_hours: 24
    arco_endpoint: "/api/v1/privacy/arco"
    retention_years: 5
    consent_granular: true
  
  # Bancario
  banking:
    formats: ["MT940", "OFX", "CAMT.053"]
    ach: "ACH_COLOMBIA"
    swift_bic: true
```

### 5.2 Catálogo de Proveedores Certificados por País

| País | Proveedor | Tipo | API | Webhook | Soporte |
|------|-----------|------|-----|---------|---------|
| **CO** | Carvajal | PAC DIAN | REST | ✅ | 24/7 |
| **CO** | Tecnoimpresores | PAC DIAN | REST | ✅ | 24/7 |
| **CO** | FacturaTech | PAC DIAN | REST | ✅ | Horario laboral |
| **CL** | E-Factura | PAC SII | SOAP | ✅ | 24/7 |
| **CL** | FacturaMóvil | PAC SII | SOAP | ✅ | 24/7 |
| **CL** | SimpleFactura | PAC SII | REST | ✅ | Horario laboral |
| **MX** | Factura.com (Solución Factible) | PAC SAT | REST | ✅ | 24/7 |
| **MX** | SW | PAC SAT | REST | ✅ | 24/7 |
| **MX** | Facturalia | PAC SAT | REST | ✅ | 24/7 |
| **MX** | Facturama | PAC SAT | REST | ✅ | 24/7 |
| **AR** | Factura.com.ar | PAC AFIP | SOAP | ✅ | 24/7 |
| **AR** | Xubio | PAC AFIP | SOAP | ✅ | Horario laboral |
| **AR** | Contabilium | PAC AFIP | REST | ✅ | Horario laboral |

---

## 6. Auditoría y Reportes de Cumplimiento

### 6.1 Reportes Automatizados Trimestrales

| Reporte | Países | Frecuencia | Formato | Destinatario |
|---------|--------|------------|---------|--------------|
| **Privacy Impact Assessment** | Todos | Trimestral | PDF + JSON | DPO + Legal |
| **Data Processing Register (ROPA)** | Todos | Trimestral | CSV + PDF | Autoridad (si requiere) |
| **Breach Log** | Todos | Mensual | JSON | DPO + Security |
| **Consent Audit Trail** | Todos | Trimestral | CSV | DPO + Legal |
| **E-Invoicing Compliance** | CO/CL/MX/AR | Mensual | PDF + XML | Contabilidad + Legal |
| **Tax Reconciliation** | CO/CL/MX/AR | Mensual | Excel + PDF | Contabilidad |
| **Accounting Standards Compliance** | CO/CL/MX/AR | Trimestral | PDF | Auditor externo |
| **Retention Policy Compliance** | Todos | Semestral | PDF | DPO + Legal |

### 6.2 Evidencia para Auditoría Externa

```
Auditoría Externa → Solicitud
    │
    ├─► Acceso: Read-only, time-boxed (7 días)
    ├─► Datos: Anonimizados / Pseudonimizados
    ├─► Logs: Inmutables (append-only, 7 años)
    ├─► Export: JSON/CSV/PDF firmados digitalmente
    └─► Trail: Quién, Qué, Cuándo, IP, Resultado
```

---

## 7. Checklist de Cumplimiento por Release

### Pre-Release (dev → staging)
- [ ] Tests de facturación electrónica: 4 países (mock PAC)
- [ ] Tests de protección datos: ARCO endpoints, consentimiento
- [ ] Tests de contabilidad: Plan contable por país, conciliación fiscal
- [ ] Tests de retención: Políticas aplicadas, jobs de limpieza
- [ ] Security scan: OWASP Top 10, SAST/DAST, Secrets
- [ ] Performance: <500ms P99 API, <200ms telemetry ingest

### Release (staging → prod)
- [ ] Certificados PAC válidos (>30 días vigencia)
- [ ] CAE/CAF/Timbraje/CAE contingencia probados
- [ ] Webhooks PAC/SII/SAT/AFIP configurados y probados
- [ ] Planes de contingencia documentados y probados
- [ ] Rollback plan validado (<5 min RTO)
- [ ] Comunicación a tenants (changelog, migraciones)

---

## 8. Referencias Normativas Actualizadas 2024

### Colombia
- Ley 1581/2012 + Dec. 1377/2013 (Habeas Data)
- Resolución 000042/2020 (Facturación Electrónica)
- Resolución 000030/2020 (Contingencia)
- DUR 2420/2015, 2496/2015, 2615/2015 (NIIF)
- Ley 2157/2021 (Factura electrónica obligatoria)

### Chile
- Ley 19.628 (Protección Vida Privada)
- Ley 21.719/2024 (Nueva Ley Protección Datos)
- Resolución Exenta SII (DTE, CAF, Timbraje)
- NCG 461 CMF (IFRS)
- Ley 21.210 (Modernización Tributaria)

### México
- LFPDPPP (Protección Datos)
- Lineamientos 2025 (INAI)
- CFDI 4.0 (Anexo 20 SAT)
- Carta Porte 3.0 (Complemento 2024)
- NIF CINIF (NIF A-1 a D-5)
- CFF Art. 33 (Conciliación Fiscal)

### Argentina
- Ley 25.326 (Protección Datos)
- Dec. 1558/2001 (Reglamento)
- RG 5629/2024 (Facturación Electrónica)
- RG 1415/2003 (Contingencia)
- RT FACPCE (RT 26, 48, 49, 50, 51, 52)
- Ley 27.430 (Ajuste Inflación)

---

*Documento vivo — Actualizar con cada cambio normativo. Versión sincronizada con PRD specs S7.5, S7.6, S8.1.2, S8.5.*