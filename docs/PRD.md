## PRD — Product Requirements Document
**Proyecto:** RUTAPULSO — Plataforma de Gestión de Flotas y Mantenimiento
**Versión:** 1.0.0
**Fecha:** 2024-12-14
**Estado:** Borrador inicial — Pendiente de aprobación

---

### 1. Resumen Ejecutivo

#### 1.1 Problema
Las empresas de transporte de carga en LatAm gestionan flotas heterogéneas (pesada, liviana, NPRs, estacas) con herramientas fragmentadas: hojas de cálculo, WhatsApp informal, ERPs genéricos sin dominio de transporte, y mantenimiento reactivo. Esto genera:
- **Paradas no planificadas:** 30-40% del downtime por mantenimiento reactivo
- **Sobrecostos de combustible:** 15-20% por falta de control de tanqueos y rendimientos
- **Desgaste prematuro de neumáticos:** 25% vida útil perdida por presión incorrecta
- **Pérdida de documentación:** Historial de mantenimiento incompleto → riesgos legales y de reventa
- **Comunicación rota:** Talleres, conductores, dueños en canales descoordinados

#### 1.2 Solución
RUTAPULSO es una plataforma unificada, offline-first, multi-país/multi-moneda que centraliza:
- **Gestión de flota** — Activos, asignaciones, documentación, vencimientos
- **Mantenimiento predictivo/preventivo/correctivo** — Planes por tiempo/km/horas, checklists digitales, alertas
- **Telemetría en tiempo real** — GPS, combustible, neumáticos, motor, temperatura, batería
- **Control de combustible** — Tanqueos, tarjetas, rendimientos, anomalías
- **Gestión de neumáticos** — Presión, rotación, vida útil, reposición
- **Inventario de repuestos** — Stock, proveedores, OC, consumo por vehículo
- **CRM talleres/clientes** — Cotizaciones, órdenes de servicio, facturación, contratos
- **Finanzas** — Cuentas por cobrar/pagar, presupuestos, conciliación, multi-moneda
- **Comunicaciones unificadas** — WhatsApp (Baileys+Meta), Telegram, Email, Push, SMS
- **Automatización visual** — n8n self-hosted para workflows operativos

#### 1.3 Valor Cuantificable (KPIs Objetivo)
| KPI | Baseline | Objetivo 12 meses | Medición |
|-----|----------|-------------------|----------|
| Downtime no planificado | 35% | < 15% | Horas parada / Horas operativas |
| Costo mantenimiento / km | $X | -25% | $ / km recorrido |
| Rendimiento combustible | Y km/gal | +15% | km / galón comprado |
| Vida útil neumáticos | Z km | +30% | km / juego neumáticos |
| Tiempo respuesta taller | 4-24h | < 2h | Ticket creado → Asignado |
| Cumplimiento planes preventivos | 60% | > 95% | Órdenes completadas / Programadas |
| Documentación completa vehículo | 40% | 100% | Docs vigentes / Docs requeridas |

---

### 2. Especificaciones Por Módulo (Specs)

#### S1 — Fleet Management (Gestión De Flota)

##### S1.1 Vehicle Registry
- **S1.1.1** CRUD completo de vehículos con campos: VIN (único), placa, tipo (Heavy/Light/NPR/Stake), marca, modelo, año, motor, transmisión, tara, capacidad carga, configuración ejes
- **S1.1.2** Documentación por vehículo: SOAT, Tecnomecánica, Licencia conducción, Seguro, Permisos especiales, Tarjeta propiedad — con alertas de vencimiento (30/15/7/1 días)
- **S1.1.3** Historial de asignaciones: conductor, ruta, fecha inicio/fin, odómetro inicio/fin
- **S1.1.4** Estados: Activo, En mantenimiento, Disponible, Vendido, Baja, Reserva
- **S1.1.5** Búsqueda y filtros: por tipo, estado, conductor asignado, vencimientos próximos, ubicación geocerca
- **S1.1.6** Importación masiva (CSV/Excel) con validación y reporte de errores

##### S1.2 Fleet Organization
- **S1.2.1** Flotas/Subflotas jerárquicas (ej: “Flota Colombia > Bogotá > Pesada”)
- **S1.2.2** Centros de costo por flota/vehículo
- **S1.2.3** Políticas por flota: intervalos mantenimiento, proveedores preferidos, límites gasto

##### S1.3 Driver Management
- **S1.3.1** Perfil conductor: licencia (tipo, vencimiento), certificados, hoja de vida, contactos emergencia
- **S1.3.2** Asignación vehículo-conductor (1:1 o 1:N con turnos)
- **S1.3.3** Scorecard conductor: seguridad, consumo, mantenimiento, puntualidad
- **S1.3.4** App móvil conductor: checklists, reportes novedades, rutas, comunicaciones

---

#### S2 — Maintenance Management (Gestión De Mantenimiento)

##### S2.1 Maintenance Plans (Planes De Mantenimiento)
- **S2.1.1** Planes por: Tiempo (días), Kilometraje (km), Horas motor, Evento (carga/descarga), Condición (telemetría)
- **S2.1.2** Plantillas por tipo de vehículo: Heavy (cada 10k km), Light (cada 5k km), NPR (cada 8k km), Stake (cada 12k km)
- **S2.1.3** Tareas por plan: Checklist (obligatorio/opcional), Repuestos esperados, Tiempo estimado, Especialidad requerida
- **S2.1.4** Prioridades: Crítica (seguridad), Alta (operativa), Media (programada), Baja (cosmética)
- **S2.1.5** Versionado de planes — auditoría de cambios

##### S2.2 Maintenance Orders (Órdenes De Trabajo)
- **S2.2.1** Generación automática por plan + odómetro/horas/tiempo (cron job diario)
- **S2.2.2** Generación manual: Correctiva (reporte conductor), Predictiva (alerta telemetría), Mejora
- **S2.2.3** Estados: Programada → Asignada → En Progreso → En Espera (repuestos) → Revisión → Cerrada → Facturada
- **S2.2.4** Asignación: Taller interno / Taller externo (CRM) / Mecánico móvil
- **S2.2.5** Checklist digital con firma conductor + mecánico + fotos/evidencias
- **S2.2.6** Consumo de repuestos vinculado a inventario (descuento automático stock)
- **S2.2.7** Sub-órdenes: Trabajo externo (ej: rectificado motor, alineación)

##### S2.3 Alertas Y Próximos Servicios
- **S2.3.1** Dashboard “Próximos 7/30/90 días”: Aceite, Filtros, Llantas, Bujías, Batería, Frenos, Suspensión, Correas, Fluidos
- **S2.3.2** Alertas por canal: In-app, Push, WhatsApp, Telegram, Email (configurable por rol)
- **S2.3.3** Escalación: Sin acción 24h → Jefe operaciones, 48h → Gerente, 72h → Dueño
- **S2.3.4** Indicadores: Cumplimiento %, Costo promedio/orden, Tiempo promedio, Reincidencias

##### S2.4 Talleres Y Proveedores (CRM Mantenimiento)
- **S2.4.1** Catálogo talleres: Especialidades, Certificaciones, Cobertura geográfica, SLA, Rating
- **S2.4.2** Cotizaciones: Solicitud → Múltiples talleres → Comparativo → Aprobación → OC
- **S2.4.3** Órdenes de compra a talleres: Repuestos + Mano de obra, Recepción parcial, Factura vs OC
- **S2.4.4** Evaluación proveedores: Cumplimiento tiempo, Calidad, Costo, Garantía

---

#### S3 — Telemetry & Real-Time Tracking (Telemetría Y Seguimiento)

##### S3.1 Device Management
- **S3.1.1** Dispositivos GPS/CanBus: Modelo, IMEI, ICCID, Firmware, Configuración (frecuencia reporte, eventos)
- **S3.1.2** Instalación: Vehículo asignado, Fecha, Técnico, Checklist instalación, Fotos
- **S3.1.3** Estado: Online/Offline, Última comunicación, Batería interna, Señal GPS/GSM
- **S3.1.4** OTA: Actualización firmware remota, Cambio configuración remota

##### S3.2 Real-Time Ingestion
- **S3.2.1** Protocolo: TCP/UDP (dispositivos legacy), MQTT, HTTP/WebSocket (moderno)
- **S3.2.2** Frecuencia: Movimiento (10-30s), Detenido (5-15min), Evento (inmediato)
- **S3.2.3** Datos: Posición, Velocidad, Rumbo, Odómetro, Horas motor, Combustible (%), RPM, Temperatura motor, Voltaje batería, Códigos DTC (J1939/OBDII)
- **S3.2.4** Neumáticos (TPMS): Presión, Temperatura por posición (ej: 18 neumáticos tractor + semirremolque)
- **S3.2.5** Carga útil: Peso por eje, Peso total (báscula embarcada / sensores suspensión)

##### S3.3 Processing & Alerts
- **S3.3.1** Geocercas: Polígono, Círculo, Ruta — Entrada/Salida/Tiempo dentro/Fuera de ruta
- **S3.3.2** Eventos de conducción: Frenada brusca, Aceleración brusca, Curva cerrada, Exceso velocidad, Ralentí excesivo
- **S3.3.3** Anomalías telemetría: Combustible caída brusca (robo), Temperatura alta, Presión llantas baja, Batería baja, DTC activos
- **S3.3.4** Motor de reglas: DSL configurable (ej: `IF fuel_drop > 10% IN 5min THEN ALERT theft`)

##### S3.4 Visualización
- **S3.4.1** Mapa en vivo: Vehículos (icono por tipo/estado), Rutas, Geocercas, Clustering, Heatmap
- **S3.4.2** Detalle vehículo: Última posición, Historial últimas 24h/7d/30d, Replay viaje, Métricas viaje
- **S3.4.3** Dashboard operativo: Flota online/offline, Alertas activas, KPIs tiempo real

---

#### S4 — Fuel Management (Control De Combustible)

##### S4.1 Tanqueos
- **S4.1.1** Registro: Manual (app conductor), Automático (tarjeta combustible + API proveedor), Sensor tanque (telemetría)
- **S4.1.2** Campos: Fecha/hora, Vehículo, Conductor, Estación, Tipo combustible (Diesel/Gasolina/GNV/Eléctrico), Volumen, Precio unitario, Total, Odómetro, Método pago (Tarjeta/Vales/Efectivo/App)
- **S4.1.3** Validaciones: Volumen > capacidad tanque (alerta), Precio fuera de rango mercado, Duplicados (misma hora/vehículo/estación)
- **S4.1.4** Conciliación: Extracto tarjeta vs Registros app vs Sensor tanque

##### S4.2 Rendimiento Y Anomalías
- **S4.2.1** Cálculo automático: km/gal (o km/l) por vehículo, por conductor, por ruta, por período
- **S4.2.2** Benchmarks: Por tipo vehículo, Por marca/modelo, Flota promedio
- **S4.2.3** Alertas: Rendimiento < 20% promedio, Caída repentina, Tanqueos frecuentes sin km (possible robo/sifoneo)
- **S4.2.4** Reportes: Consumo por vehículo/conductor/ruta/período, Costo total, Proyección mensual

##### S4.3 Tarjetas Y Proveedores
- **S4.3.1** Gestión tarjetas: Número enmascarado, Vehículo/Conductor asignado, Límite diario/mensual, PIN, Estado
- **S4.3.2** Integración proveedores: Terpel, Primax, Shell, Exxon, YPF, Raízen, Copec — API o archivo (SFTP/Email parsing)
- **S4.3.3** Vales/Prepago: Código, Valor, Vigencia, Uso único/múltiple, Asignación

---

#### S5 — Tire Management (Gestión De Neumáticos)

##### S5.1 Inventario De Neumáticos
- **S5.1.1** Cada neumático: Número series (DOT), Marca, Modelo, Medida, Capa/Índice carga, Tipo (Direccional/Tracción/Remolque), Posición actual, Vehículo actual
- **S5.1.2** Ciclo de vida: Nuevo → En uso → Recauchutado (1ra/2da/3ra) → En stock → Desecho
- **S5.1.3** Historial por neumático: Km acumulados, Recauchutes, Reparaciones, Rotaciones, Vehículos por los que pasó

##### S5.2 Control De Presión (TPMS + Manual)
- **S5.2.1** Lecturas: Automáticas (TPMS telemetría), Manuales (app conductor con medidor calibrado)
- **S5.2.2** Presión objetivo por: Posición (Dirección/Tracción/Remolque), Carga (Vacío/Cargado), Tipo neumático
- **S5.2.3** Alertas: Baja (>10% objetivo), Muy baja (>20% — crítica), Alta, Diferencia entre gemelos > 5 PSI
- **S5.2.4** Histórico presión por neumático/posición/vehículo — Gráficas tendencias

##### S5.3 Rotación Y Vida Útil
- **S5.3.1** Planes rotación: Por km (ej: cada 20k km), Por patrón (X, Cruzada, Lateral), Por desgaste desigual detectado
- **S5.3.2** Profundidad banda: Medición (mm/32nds), Alerta límite legal (1.6mm / 2/32“), Recomendación cambio (3mm)
- **S5.3.3** Costo por km por neumático: (Costo compra + Recauchutes + Reparaciones) / Km totales
- **S5.3.4** Ranking marcas/modelos por rendimiento y costo/km

---

#### S6 — Parts & Inventory (Repuestos E Inventario)

##### S6.1 Catálogo De Repuestos
- **S6.1.1** Part Number (OEM + Cross-reference), Descripción, Categoría, Aplicabilidad (Vehicle Types/Models), Unidad medida
- **S6.1.2** Proveedores: Principal, Alternativos, Lead time, MOQ, Precio lista, Descuentos volumen
- **S6.1.3** Criticidad: Crítica (parada vehículo), Alta (afecta seguridad), Normal, Baja (cosmética)
- **S6.1.4** Equivalencias/Substitutos, Kits (ej: Kit frenos = pastillas + discos + sensores)

##### S6.2 Stock Y Almacenes
- **S6.2.1** Multi-almacén: Central, Por taller, Por región, Consignación proveedor, Tránsito
- **S6.2.2** Stock: Físico, Reservado (OC/OT), Disponible, En tránsito, En consignación
- **S6.2.3** Puntos de reorden: Mínimo, Máximo, Lote económico, Stock seguridad (demanda variable)
- **S6.2.4** Ubicación: Pasillo-Estante-Nivel, Código barras/QR para picking

##### S6.3 Movimientos
- **S6.3.1** Entrada: Recepción OC (vs factura), Devolución taller, Traslado entre almacenes, Ajuste inventario (+)
- **S6.3.2** Salida: Consumo OT (automático desde mantenimiento), Venta taller externo, Traslado, Ajuste (-), Merma/Obsoleto
- **S6.3.3** Trazabilidad: Lote/Series, Fecha fabricación, Fecha vencimiento (filtros, fluidos, baterías)
- **S6.3.4** Inventario cíclico: Programación ABC (A: mensual, B: trimestral, C: semestral), Conteo ciego, Conciliación

##### S6.4 Compras
- **S6.4.1** Solicitud compra: Desde punto reorden, Desde OT (repuesto no stock), Manual
- **S6.4.2** Cotización: Múltiples proveedores, Comparativo automático (precio, lead time, calidad histórica)
- **S6.4.3** Orden de compra: Aprobación por monto (workflow), Envío automático (email/portal/EDI), Seguimiento
- **S6.4.4** Recepción: Cantidad vs OC, Calidad (checklist), Factura vs OC (3-way matching), Etiquetado/Ubicación

---

#### S7 — CRM Workshops & Customers (CRM Talleres Y Clientes)

##### S7.1 Clientes (Dueños De Flota / Transportadoras)
- **S7.1.1** Ficha: Razón social, NIT/RUT/RFC/CUIT, Dirección, Contactos (Nombre, Cargo, Tel, Email, WhatsApp), Régimen fiscal
- **S7.1.2** Flotas del cliente: Vehículos, Contratos de mantenimiento, Historial servicios, Facturación
- **S7.1.3** Crédito: Límite, Días plazo, Saldo actual, Antigüedad saldos, Alertas bloqueo
- **S7.1.4** Segmentación: Por volumen, Por tipo flota, Por rentabilidad, Por región

##### S7.2 Talleres (Propios Y Externos)
- **S7.2.1** Ficha: Nombre, Especialidades, Certificaciones, Cobertura, Capacidad (bahías, técnicos), Horarios
- **S7.2.2** SLA: Tiempo respuesta cotización, Tiempo diagnóstico, Tiempo reparación por tipo, Disponibilidad repuestos
- **S7.2.3** Rating: Calidad (0-5), Cumplimiento tiempo, Costo vs mercado, Garantía, Comunicación
- **S7.2.4** Contratos: Tarifas acordadas (mano de obra, repuestos), Descuentos volumen, Facturación consolidada

##### S7.3 Cotizaciones Y Órdenes De Servicio
- **S7.3.1** Solicitud: Cliente/Taller interno → Detalle necesidad → Asignación taller(es)
- **S7.3.2** Cotización: Repuestos (precio + disponibilidad), Mano de obra (horas x tarifa), Subcontratos, Impuestos, Validez
- **S7.3.3** Comparativo: Tabla lado a lado, Recomendación automática (mejor costo/tiempo/calidad)
- **S7.3.4** Aprobación: Workflow por monto, Firma digital cliente, Conversión a OS automática

##### S7.4 Facturación Y Cobro
- **S7.4.1** Factura: Electrónica (DIAN/DTE/SIFe/AFIP), ítems (repuestos, mano de obra, subcontratos), Retenciones
- **S7.4.2** Notas crédito/débito, Facturas anticipo, Facturas recurrentes (contratos mantenimiento)
- **S7.4.3** Cobro: Estado cuenta, Recordatorios automáticos (WhatsApp/Email), Conciliación pagos, Cartera vencida
- **S7.4.4** Reportes: Ventas por taller/cliente/servicio, Rentabilidad por OS, Cartera por antigüedad

##### S7.5 Facturación Electrónica Por País (Específico)
- **S7.5.1** Colombia (DIAN - Resolución 000042/2020):
  - Formato: UBL 2.1 (Factura, Nota Crédito, Nota Débito, Documento Soporte)
  - Firma digital: Certificado digital (software/hardware) + Timestamp Authority
  - Envío: Paquete ZIP (XML + PDF + Gráfica) → DIAN vía API REST
  - Validación: CUFE (Código Único de Factura Electrónica) + QR código
  - Eventos: Recibido, Aceptado, Rechazado, Anulado — Webhook DIAN
  - Contingencia: Facturación offline (Resolución 000030) → Envío posterior 72h
  - Retenciones: ICA, IVA, Renta, Timbre — según municipio y régimen
  - Proveedor certificado: Carvajal, Tecnoimpresores, FacturaTech, etc.

- **S7.5.2** Chile (SII - DTE):
  - Formato: XML DTE (Tipo 33 Factura, 34 Factura Exenta, 56 Nota Débito, 61 Nota Crédito)
  - Firma digital: Certificado SII (software) + Algoritmo RSA-SHA1
  - Envío: Web Service SII (EnvioDTE, ConsultaEstado, ConsultaTimbraje)
  - Validación: TrackID + Timbraje electrónico (CAF - Código de Autorización de Folios)
  - Eventos: Aceptado, Rechazado, Anulado, Reparado — Email SII + Webhook
  - Contingencia: Folios de contingencia (Resolución Exenta) → Timbraje posterior
  - Retenciones: IVA, Impuesto Único (Ley 21.210) — Según giro y régimen
  - Proveedor certificado: E-Factura, FacturaMóvil, SimpleFactura, etc.

- **S7.5.3** México (SAT - CFDI 4.0):
  - Formato: CFDI 4.0 XML (Complemento Carta Porte 3.0 para transporte)
  - Firma digital: e.firma (FIEL) + Sello digital (CSD) + Cadena original
  - Envío: PAC (Proveedor Autorizado de Certificación) → Timbrado → SAT
  - Validación: UUID + Sello SAT + Código QR + Cadena original
  - Complemento Carta Porte 3.0: Ubicaciones, Mercancías, Autotransporte, Figuras
  - Eventos: Timbrado, Cancelación (acuse SAT), Rechazo — Webhook PAC
  - Contingencia: No aplica (timbrado en tiempo real obligatorio)
  - Retenciones: IVA, ISR, IEPS — Según régimen fiscal y actividad
  - Proveedor certificado (PAC): Factura.com, SW, Facturalia, Solución Factible, etc.

- **S7.5.4** Argentina (AFIP - RG 5629/2024):
  - Formato: XML AFIP (Factura A/B/C/M, Nota Crédito A/B/C, Nota Débito A/B/C)
  - Firma digital: Certificado AFIP (software) + WSAA (Autenticación) + WSFE (Facturación)
  - Envío: Web Service AFIP (FECAESolicitar, FEConsultar, FECompConsultar)
  - Validación: CAE (Código de Autorización Electrónico) + QR código AFIP
  - Eventos: Autorizado, Rechazado, Anulado, Observado — Consulta periódica AFIP
  - Contingencia: Facturación en contingencia (RG 1415) → CAE posterior 10 días
  - Retenciones: IVA, Ganancias, Ingresos Brutos, SUSS — Según jurisdicción
  - Proveedor certificado: Factura.com.ar, Xubio, Contabilium, etc.

##### S7.6 Configuración De Facturación Por Tenant
- **S7.6.1** Onboarding: Selección país → Configuración automática (Formato, Certificado, PAC/Proveedor)
- **S7.6.2** Certificados: Gestión segura (Vault) — Renovación automática 30 días antes
- **S7.6.3** Numeración: Rangos por series/sucursal (CAF Chile, Resolución DIAN, CFDI México, CAE Argentina)
- **S7.6.4** Plantillas PDF: Personalizables por país (Logo, Datos fiscales, QR, CAE/CUFE/UUID/CAE)
- **S7.6.5** Webhooks: Recepción eventos (Aceptado/Rechazado/Anulado) → Actualización estado interno
- **S7.6.6** Contingencia: Modo offline automático → Cola de envío → Reintento exponencial
- **S7.6.7** Reportes fiscales: Libro IVA Ventas/Compras, Libro Diario, Balances — Exportación SIRE/SII/SAT/AFIP

---

#### S8 — Finance & Payments (Finanzas Y Pagos)

##### S8.1 Cuentas Y Plan Contable
- **S8.1.1** Multi-moneda: COP, MXN, CLP, ARS, USD — Tasas de cambio diarias (API Banxico/BCCh/BCRA/BCC)
- **S8.1.2** Plan contable configurable por país:
  - **Colombia:** NIIF Plenas (Grupo 1) / NIIF para PYMES (Grupo 2) — DUR 2420/2015, Ley 1314/2009
  - **Chile:** IFRS (Normas Internacionales) — NCG 461 CMF, Ley 18.046
  - **México:** NIF (Normas de Información Financiera) — CINIF, Código de Comercio
  - **Argentina:** RT (Resoluciones Técnicas) FACPCE — RT 26, RT 48, Ley 19.550
  - **Internacional:** IFRS completo — Para consolidación multi-país
  - Catálogo unificado: Cuentas mapeadas por país + Cuentas de consolidación
- **S8.1.3** Centros de costo: Por vehículo, Por flota, Por ruta, Por taller, Por proyecto
- **S8.1.4** Presupuestos: Annual/Mensual, Por centro de costo, Alertas desviación (>10%, >20%)

##### S8.5 Cumplimiento Fiscal Por País
- **S8.5.1** Colombia (DIAN):
  - Declaraciones: IVA (bimestral), Renta (annual), ICA (municipal), Retenciones (mensual)
  - Exógena: Información exógena (annual) — Formato 1001, 1002, 1003
  - ReteFuente: Certificados retención — Entrega a proveedores/empleados
  - Conciliación: Conciliación fiscal (Anexo 1) — Diferencias contables vs fiscales

- **S8.5.2** Chile (SII):
  - Declaraciones: IVA (mensual F29), Renta (annual F22), PPM (mensual)
  - Libros: Compra/Venta (electrónicos), Remuneraciones, Activos Fijos
  - Retenciones: Certificados F50 (honorarios), F29 (IVA crédito/débito)
  - Conciliación: Conciliación tributaria — Gastos rechazados, Diferencias temporales

- **S8.5.3** México (SAT):
  - Declaraciones: IVA (mensual), ISR (mensual/provisional + annual), IEPS (mensual)
  - Complementos: Nómina 1.2, Comercio Exterior, Carta Porte 3.0
  - DIOT: Declaración Informativa de Operaciones con Terceros (mensual)
  - Conciliación: Conciliación fiscal (Art. 33 CFF) — Deducciones no permitidas

- **S8.5.4** Argentina (AFIP):
  - Declaraciones: IVA (mensual F2002), Ganancias (annual F730), IIBB (jurisdiccional)
  - Régimen de Información: RG 3685 (compras/ventas), RG 4597 (retenciones)
  - Retenciones: Certificados (F1114 Ganancias, F1115 IVA, F1116 IIBB)
  - Conciliación: Conciliación impositiva — Ajustes por inflación (Ley 27.430)

##### S8.2 Cuentas Por Pagar
- **S8.2.1** Proveedores: Facturas por recibir, Facturas recibidas, Aprobación 3-way matching (OC + Recepción + Factura)
- **S8.2.2** Programación pagos: Por fecha vencimiento, Por flujo caja, Descuentos pronto pago
- **S8.2.3** Métodos: Transferencia (ACH/SPEI/TEF/BCRA), Cheque, Tarjeta, Efectivo, Billetera digital
- **S8.2.4** Retenciones: ICA, IVA, Renta, Timbre, Ganancias — por país y tipo proveedor

##### S8.3 Cuentas Por Cobrar
- **S8.3.1** Facturas cliente: Emitidas, Por vencer, Vencidas, En disputa
- **S8.3.2** Cobranza: Workflow recordatorios (D+1, D+7, D+15, D+30, D+60), Cartas formales, Reporte centrales riesgo
- **S8.3.3** Aplicación pagos: Automática (referencia factura), Manual, Diferencias de cambio, Notas crédito

##### S8.4 Tesorería Y Flujo De Caja
- **S8.4.1** Conciliación bancaria: Automática (MT940/OFX/API bancaria), Manual, Reglas coincidencia
- **S8.4.2** Proyección flujo: 13 semanas, Escenarios (optimista/realista/pesimista), Alertas gap
- **S8.4.3** Cajas/Bancos: Múltiples entidades, Múltiples monedas, Saldos en tiempo real

---

#### S9 — Communications (Comunicaciones Unificadas)

##### S9.1 WhatsApp (Baileys + Meta Business API)
- **S9.1.1** Dual provider: Baileys (WebSocket, multi-session, gratuito) + Meta Business API (official, plantillas, cobro por conversación)
- **S9.1.2** Failover automático: Baileys caído → Meta API, Meta API error → Baileys
- **S9.1.3** Sesiones persistentes: QR pairing, Multi-device, Backup estado (Redis/PostgreSQL)
- **S9.1.4** Plantillas (HSM): Aprobación Meta, Variables, Idiomas, Categorías (Utilidad, Marketing, Autenticación)
- **S9.1.5** Chat compartido: Múltiples agentes, Asignación automática/manual, Historial completo, Transferencia
- **S9.1.6** Bot/Automatización: Respuestas rápidas, Flujos n8n, IA para clasificación/routing

##### S9.2 Telegram
- **S9.2.1** Bot API + TDLib (para userbot si necesario)
- **S9.2.2** Canales/Grupos: Notificaciones broadcast, Grupos por flota/taller, Canales alertas
- **S9.2.3** Botones inline, Menús, Commandos, Web Apps (Mini Apps para checklists)
- **S9.2.4** Multi-bot por tenant/país

##### S9.3 Email
- **S9.3.1** Proveedores: Resend (primario), SendGrid, SMTP genérico — Fallback automático
- **S9.3.2** Templates: MJML/React Email, Variables, Multi-idioma, Preview, Test send
- **S9.3.3** Tracking: Open, Click, Bounce, Complaint, Unsubscribe — Webhooks
- **S9.3.4** Cola: Prioridad (Transaccional > Marketing), Rate limiting, Reintentos exponenciales

##### S9.4 Push Notifications
- **S9.4.1** Web Push (VAPID) + FCM (Android) + APNs (iOS via Capacitor)
- **S9.4.2** Segmentación: Por rol, Por flota, Por vehículo, Por alerta tipo
- **S9.4.3** Acciones: Abrir app en pantalla específica, Responder quick-reply, Dismiss

##### S9.5 SMS (Backup)
- **S9.5.1** Proveedores: Twilio, Vonage, Plivo, Local (Col: Tigo/Claro, Chi: Entel/Movistar, Mx: Telcel/AT&T, Ar: Movistar/Claro)
- **S9.5.2** Solo para: Alertas críticas (robo, accidente), OTP, Fallback push/WA fallido

---

#### S10 — Automation (Automatización Con n8n)

##### S10.1 n8n Self-Hosted
- **S10.1.1** Despliegue: Kubernetes (HA), Base datos PostgreSQL, Redis (queue), Storage (workflows, credentials)
- **S10.1.2** Autenticación: SSO (OIDC) integrado con Auth domain, RBAC n8n (Admin, Editor, Viewer)
- **S10.1.3** Credentials: Vault integrado (HashiCorp/AWS/GCP), Rotación automática
- **S10.1.4** Execution: Queue mode (Redis), Workers escalables, Timeouts, Retries, Dead letter queue

##### S10.2 Workflows Core (Out-of-the-box)
| Workflow | Trigger | Acciones |
|----------|---------|----------|
| Mantenimiento preventivo | Cron diario (odómetro/horas/tiempo) | Crear OT → Asignar taller → Notificar conductor/mecánico → Recordatorios |
| Alerta telemetría | Evento (geocerca, DTC, combustible, presión) | Evaluar regla → Crear ticket → Escalar por tiempo → Notificar multicanal |
| Tanqueo anómalo | Caída combustible >10% en 5min | Alerta robo → Notificar seguridad/conductor → Bloquear tarjeta → Crear incidencia |
| Rendimiento bajo | Km/gal < 20% promedio 3 tanqueos | Alerta conductor/jefe → Programar revisión → Seguimiento |
| Vencimiento docs | 30/15/7/1 días antes | Notificar conductor/operaciones → Bloquear vehículo si vencido |
| Cotización mantenimiento | Solicitud OT externa | Enviar a 3 talleres → Recopilar respuestas → Comparativo → Notificar decisor |
| Facturación recurrente | Mensual (contratos) | Generar factura → Enviar email/WhatsApp → Programar cobranza |
| Onboarding conductor | Nuevo conductor asignado | Enviar credenciales app → Checklist inducción → Asignar vehículo → Notificar taller |

##### S10.3 Custom Workflows
- **S10.3.1** Editor visual n8n accessible por Operations Managers (no-code/low-code)
- **S10.3.2** Nodos custom RUTAPULSO: `Create Maintenance Order`, `Send WhatsApp Template`, `Query Telemetry`, `Calculate Fuel Efficiency`, `Generate Invoice`
- **S10.3.3** Versionado workflows, Testing (sandbox), Deploy staging → production
- **S10.3.4** Observabilidad: Execution logs, Metrics (success rate, duration), Alertas fallos

---

#### S11 — Auth, Security & Multi-Tenancy

##### S11.1 Autenticación Y Autorización
- **S11.1.1** OAuth2/OIDC: Keycloak / Authentik (self-hosted) — SSO, MFA (TOTP, WebAuthn, Push), Social login (Google, Microsoft)
- **S11.1.2** JWT: Access token (15min), Refresh token (rotación, 30d), Device binding, Token revocation list
- **S11.1.3** RBAC: Roles (SuperAdmin, Admin, FleetManager, Operations, Driver, Mechanic, Accountant, Workshop, Viewer) + Permisos granulares por recurso/acción
- **S11.1.4** ABAC: Políticas por atributos (tenant, país, flota, centro costo, ownership)
- **S11.1.5** Impersonación: Admin puede “actuar como” usuario (auditado, time-boxed)

##### S11.2 Multi-Tenancy
- **S11.2.1** Modelo: Schema-per-tenant (PostgreSQL) — Aislamiento total, migraciones independientes, backup/restore por tenant
- **S11.2.2** Tenant context: Header `X-Tenant-ID` + JWT claim `tenant_id` — Validación en middleware cada request
- **S11.2.3** Shared tables: Catálogos globales (tipos vehículo, monedas, países, unidades medida) — Read-only para tenants
- **S11.2.4** Super-tenant: Plataforma (gestión tenants, facturación plataforma, métricas agregadas anonimizadas)

##### S11.3 Seguridad De Datos
- **S11.3.1** Cifrado en reposo: AES-256-GCM (campos sensibles: PII, financieros, credenciales) — Claves por tenant en Vault
- **S11.3.2** Cifrado en tránsito: TLS 1.3, mTLS service-to-service (SPIFFE/SPIRE o cert-manager)
- **S11.3.3** PII handling: Pseudonimización logs, Minimización campos, Derecho al olvido API, Retención configurable
- **S11.3.4** Secrets: Zero hardcoded — Vault/Secrets Manager, Inyección runtime (env/volume), Rotación automática

##### S11.4 Auditoría Y Compliance
- **S11.4.1** Audit log inmutable: Append-only table (PostgreSQL) / Kafka topic — Quién, Qué, Cuándo, IP, User-Agent, Resultado
- **S11.4.2** Eventos auditados: Login/Logout, CRUD datos sensibles, Cambios permisos, Accesos exportación, Cambios configuración seguridad
- **S11.4.3** Retención logs: 7 años (requisito legal LatAm), Inmutable, Exportable (JSON/CSV) para auditoría
- **S11.4.4** Compliance reports: GDPR/Ley 1581/Ley 19.628/LFPDPPP/Ley 25.326 — Generación automática trimestral

---

#### S12 — Frontend (Angular + TanStack PWA)

##### S12.1 Arquitectura Frontend
- **S12.1.1** Angular 18+ Standalone Components, Signals, Zoneless, Hydration (SSR opcional para SEO landing)
- **S12.1.2** TanStack Router (type-safe, file-based routes, lazy loading, data loading)
- **S12.1.3** TanStack Query v5 (server state, cache, optimistic updates, infinite scroll, mutations)
- **S12.1.4** State UI global: Signals + Zustand (solo UI: sidebar, theme, notifications, modals)
- **S12.1.5** Component Library: Angular Material (headless) + Tailwind CSS 4 + Design tokens propios
- **S12.1.6** Micro-frontends opcional: Module Federation para dominios grandes (Mantenimiento, Telemetría)

##### S12.2 PWA / Offline-First
- **S12.2.1** Service Worker: @angular/service-worker + Workbox (precache app shell, runtime cache API)
- **S12.2.2** Offline data: IndexedDB (Dexie.js) — Sync queue para mutaciones offline (OT, checklists, tanqueos, reportes)
- **S12.2.3** Background Sync: Sincronización automática al recuperar conexión, Resolución conflictos (last-write-wins + manual)
- **S12.2.4** Push Notifications: VAPID keys, Subscription management, Action buttons
- **S12.2.5** Install prompt: Custom, Diferido hasta engagement, Métricas instalación

##### S12.3 Módulos UI (Lazy-Loaded)
| Módulo | Rutas principales | Features clave |
|--------|-------------------|----------------|
| `fleet` | `/fleet/vehicles`, `/fleet/drivers`, `/fleet/assignments` | CRUD, Import/Export, Map view, Document tracker |
| `maintenance` | `/maintenance/plans`, `/maintenance/orders`, `/maintenance/calendar` | Kanban OT, Checklist digital, Alertas, Talleres |
| `telemetry` | `/telemetry/live`, `/telemetry/history`, `/telemetry/alerts` | Mapa tiempo real, Replay, Geocercas, Dashboards |
| `fuel` | `/fuel/transactions`, `/fuel/efficiency`, `/fuel/cards` | Registro tanqueos, Conciliación, Benchmarks |
| `tires` | `/tires/inventory`, `/tires/pressure`, `/tires/rotation` | TPMS dashboard, Rotación planner, Vida útil |
| `inventory` | `/inventory/parts`, `/inventory/warehouses`, `/inventory/purchases` | Stock, Reorden, OC, Recepción 3-way |
| `crm` | `/crm/customers`, `/crm/workshops`, `/crm/quotes`, `/crm/invoices` | Pipeline, Cotizaciones, Facturación electrónica |
| `finance` | `/finance/payables`, `/finance/receivables`, `/finance/budget`, `/finance/cashflow` | Conciliación, Proyección, Multi-moneda |
| `communications` | `/comms/inbox`, `/comms/templates`, `/comms/campaigns` | Unified inbox WA/Telegram/Email, Bot builder |
| `automation` | `/automation/workflows`, `/automation/executions` | n8n embedded, Visual editor, Logs |
| `admin` | `/admin/tenants`, `/admin/users`, `/admin/roles`, `/admin/audit`, `/admin/settings` | Platform admin only |

##### S12.4 Design System (Brand RUTAPULSO)
- **Colores:** Navy #0F172A (base), Amber #F59E0B (acento/alertas), White #FFFFFF, Slate scale (neutros), Semantic (success #10B981, warning #F59E0B, error #EF4444, info #3B82F6)
- **Tipografía:** Space Grotesk (Headlines H1-H6, Buttons, Labels) — Inter (Body, UI, Data, Code)
- **Iconos:** Lucide Angular / Tabler Icons — Consistentes, 24px base, stroke 2px
- **Espaciado:** Scale 4px (4, 8, 12, 16, 20, 24, 32, 40, 48, 64)
- **Border Radius:** 4px (inputs), 8px (cards), 12px (modals), 9999px (badges, pills)
- **Sombras:** 3 niveles (subtle, card, modal/elevated)
- **Motion:** 150ms ease-out (micro), 250ms ease (transitions), 350ms (modals/drawers)
- **Accesibilidad:** WCAG 2.1 AA — Contraste 4.5:1 (texto), 3:1 (UI), Focus visible, Skip links, ARIA

##### S12.5 Mobile (Capacitor)
- **S12.5.1** iOS/Android desde mismo build — Capacitor 6+
- **S12.5.2** Plugins: Camera (fotos evidencias), Geolocation (check-in), FileSystem (offline DB), Push (FCM/APNs), Haptics, Biometric Auth, App Launcher (deep links)
- **S12.5.3** App Store / Play Store: Build pipelines separados, Versionado sincronizado, CodePush para hotfixes JS

---

#### S13 — Backend (Go + TypeScript)

##### S13.1 Go Services (Core Domains)
- **S13.1.1** Arquitectura: Clean Architecture + DDD — `internal/<domain>/` (domain, application, infrastructure)
- **S13.1.2** API: gRPC (interno) + REST/HTTP (externo, Gateway) — Protocol Buffers v2, gRPC-Gateway
- **S13.1.3** Database: sqlc (type-safe SQL) + pgx (driver) — Migraciones versionadas (golang-migrate)
- **S13.1.4** Eventos: NATS JetStream (pub/sub, streams, consumer groups, acknowledgments)
- **S13.1.5** Observabilidad: OpenTelemetry (traces, metrics, logs) — Exportador OTLP → Grafana
- **S13.1.6** Config: Viper + pydantic-settings style (struct tags), Environment-specific, Secrets via Vault
- **S13.1.7** Testing: Table-driven, `t.Parallel()`, `httptest`, `sqlmock`/`testcontainers`, Contract tests (Pact)

##### S13.2 TypeScript Services (BFF, Gateway, Comms)
- **S13.2.1** Framework: Fastify (performance) + TypeBox (validation) OR NestJS (DI, modules) — Decidir en ADR
- **S13.2.2** API Gateway: Routing, Auth validation, Rate limiting, Request/Response transformation, Aggregation
- **S13.2.3** BFF (Backend for Frontend): Endpoints agregados por feature, GraphQL opcional (Strawberry/Apollo)
- **S13.2.4** Communications: WhatsApp (Baileys + Meta), Telegram, Email, Push, SMS — Provider abstraction
- **S13.2.5** Webhooks: Ingress (Stripe, Meta, Telegram, Proveedores combustible, Bancos) — Validación firma, Idempotency keys
- **S13.2.6** Shared types: `packages/types` — Generados desde Protobuf/OpenAPI (buf, oapi-codegen)

##### S13.3 Shared Kernel (Go + TS)
- **S13.3.1** Error handling: Typed errors con códigos estables (`ERR_VALIDATION`, `ERR_NOT_FOUND`, `ERR_CONFLICT`, `ERR_UNAUTHORIZED`, `ERR_FORBIDDEN`, `ERR_INTERNAL`, `ERR_UNAVAILABLE`)
- **S13.3.2** Pagination: Cursor-based (opaco) + Offset (legacy) — `limit`, `cursor`, `sort`, `filter`
- **S13.3.3** Multi-tenancy: Middleware extrae `tenant_id` (JWT/Header), Inyecta en context, Valida acceso
- **S13.3.4** Correlation ID: `X-Correlation-ID` propagado en todos los servicios, logs, traces

---

#### S14 — Database (PostgreSQL 16+)

##### S14.1 Esquema Por Tenant (Schema-per-Tenant)
- **S14.1.1** Cada tenant = schema PostgreSQL (`tenant_<uuid>`) — Aislamiento completo, `search_path` dinámico
- **S14.1.2** Tablas compartidas (public): `tenants`, `users` (platform), `countries`, `currencies`, `vehicle_types`, `units_of_measure`, `maintenance_templates`, `part_categories`
- **S14.1.3** Extensions: `postgis` (geo), `uuid-ossp`, `pgcrypto`, `citext`, `pg_stat_statements`, `pg_cron`, `timescaledb` (telemetría), `pgvector` (embeddings IA futuro)

##### S14.2 Principales Tablas (Resumen)
| Dominio | Tablas Core |
|---------|-------------|
| Fleet | `vehicles`, `vehicle_types`, `fleets`, `drivers`, `assignments`, `documents` |
| Maintenance | `maintenance_plans`, `maintenance_tasks`, `maintenance_orders`, `checklists`, `checklist_items`, `workshops` |
| Telemetry | `devices`, `readings` (TimescaleDB hypertable), `geofences`, `trips`, `events`, `dtc_codes` |
| Fuel | `fuel_transactions`, `fuel_cards`, `fuel_stations`, `fuel_providers` |
| Tires | `tires`, `tire_positions`, `pressure_readings`, `rotations`, `retreads` |
| Inventory | `parts`, `suppliers`, `warehouses`, `stock_levels`, `stock_movements`, `purchase_orders`, `po_lines` |
| CRM | `customers`, `contacts`, `service_contracts`, `quotes`, `quote_lines`, `invoices`, `invoice_lines`, `payments` |
| Finance | `accounts`, `journal_entries`, `journal_lines`, `budgets`, `budget_lines`, `exchange_rates` |
| Comms | `conversations`, `messages`, `templates`, `channels`, `contacts` |
| Automation | `workflows`, `executions`, `triggers`, `actions` |
| Auth | `users`, `roles`, `permissions`, `sessions`, `api_keys`, `audit_logs` |

##### S14.3 Políticas RLS (Row Level Security)
- **S14.3.1** Habilitado en todas las tablas tenant — Policy: `tenant_id = current_setting('app.current_tenant')::uuid`
- **S14.3.2** Bypass solo para super-admin (platform) con `SET LOCAL app.bypass_rls = true`
- **S14.3.3** Índices compuestos incluyen `tenant_id` como primera columna

##### S14.4 Migraciones
- **S14.4.1** Versionadas, reversibles, idempotentes — `golang-migrate` (Go) / `Prisma Migrate` (TS)
- **S14.4.2** Aplicadas en deploy (ArgoCD pre-sync hook), Rollback automático si falla health check
- **S14.4.3** Data migrations separadas (seeds, backfills) — Ejecutadas una vez, versionadas

---

#### S15 — Infrastructure & DevOps

##### S15.1 Environments
| Env | Propósito | Infra | Datos |
|-----|-----------|-------|-------|
| `local` | Desarrollo | Docker Compose (Kind) | Synthetic / Anonimizado |
| `dev` | Integración continua | Kubernetes (dev cluster) | Subset anonimizado prod |
| `staging` | Pre-producción | Kubernetes (staging cluster) | Mirror prod (anonymized) |
| `prod` | Producción | Kubernetes (prod cluster, multi-AZ) | Real |

##### S15.2 CI/CD (GitHub Actions + ArgoCD)
- **Pipeline CI:** Lint → Typecheck → Unit Tests → Integration Tests → Build → Security Scan (Trivy, Gosec, npm audit) → Docker Build → Push Registry → Helm Chart Publish
- **Pipeline CD:** ArgoCD GitOps — Auto-sync dev, Manual promote staging→prod con approval
- **Progressive Delivery:** Canary (Argo Rollouts) — 10% → 50% → 100% con análisis métricas (error rate, latency)
- **Rollback:** Automático si SLOs degradados > 5min, Manual instantáneo (ArgoCD rollback)

##### S15.3 Secrets Management
- **Vault (HashiCorp) / AWS Secrets Manager / GCP Secret Manager** — Unificado via External Secrets Operator (K8s)
- **Rotation:** Automática (DB passwords, API keys, TLS certs), Manual approval para keys críticas
- **Injection:** CSI driver (files) + Env vars (containers) — Nunca en imágenes Docker

##### S15.4 Observabilidad Stack
- **Traces:** Tempo (Grafana) — Sampling 10% (100% errors), Retención 30d
- **Metrics:** Prometheus + Mimir — Retención 13 meses, Reglas alerting (PrometheusRule)
- **Logs:** Loki — Retención 90d, Structured JSON, Labels (service, environment, tenant, level)
- **Dashboards:** Grafana — Golden signals (Latency, Traffic, Errors, Saturation) por servicio
- **Alerting:** Alertmanager → PagerDuty / Opsgenie / Slack / Telegram / Email — Rutas por severidad

---

### 3. Criterios De Aceptación (Definition of Done)

#### 3.1 Por Feature (Issue → PR → Merge)
- [ ] Issue creado con specs numeradas (S#) y criterios de aceptación claros
- [ ] Branch `feature/<issue-id>-<short-desc>` desde `dev`
- [ ] Tests: Unit (≥80% coverage nuevo código), Integration (happy path + 1 edge), E2E (critical user journey)
- [ ] Lint + Typecheck + Build pasan en CI
- [ ] PR ≤ 400 líneas (o chained PRs) — Linked issue(s) en descripción
- [ ] Code review: 1 aprobador mínimo (2 para high-risk), Checks verdes
- [ ] Merge commit (no squash) a `dev` — Issue auto-cerrado
- [ ] Docs actualizadas (README, API spec, Changelog si aplica)
- [ ] Deploy a `dev` environment verificado (smoke test)

#### 3.2 Por Release (Dev → Main)
- [ ] Full test suite verde en `dev` (unit + integration + E2E)
- [ ] Performance benchmarks dentro de SLOs
- [ ] Security scan sin vulnerabilidades críticas/altas sin mitigar
- [ ] Database migraciones probadas en staging (backup + restore test)
- [ ] Release notes generadas (conventional commits → changelog)
- [ ] Tag semver (`vX.Y.Z`) en `main`
- [ ] Deploy producción via ArgoCD (canary → full)

---

### 4. Fuera De Alcance (V1.0)

- App nativa iOS/Android (solo PWA + Capacitor wrapper)
- IA/ML predictivo avanzado (solo rules engine + alertas umbral)
- Blockchain / Smart contracts
- Integración ERPs externos (SAP, Oracle, Microsoft Dynamics) — Solo API abierta
- Marketplace de repuestos (solo catálogo interno + proveedores)
- Telemetría video (cámaras cabina/carga) — Solo sensores escalares
- Gamificación conductores (solo scorecard básico)
- White-label completo (solo branding básico por tenant)

---

### 5. Dependencias Externas Y Riesgos

| Dependencia | Riesgo | Mitigación |
|-------------|--------|------------|
| Meta Business API (WhatsApp) | Cambios breaking, costos conversación, aprovisionamiento | Dual provider (Baileys), Abstracción provider, Cache templates |
| Baileys (WhatsApp Web) | Inestable, no official, puede romperse | Wrapper con health checks, Fallback automático a Meta |
| n8n | Licencia (Sustainable Use), Updates breaking | Fork propio si crítico, Pin version, Tests de regresión workflows |
| Proveedores combustible APIs | No estandarizadas, latencia, disponibilidad | Parsing archivos (CSV/SFTP/Email) como fallback, Normalizador |
| Regulaciones facturación electrónica | Cambios por país (DIAN, SII, SAT, AFIP) | Módulo por país, Proveedor especializado (facturacion.com, etc) |
| PostgreSQL multi-tenant schema | Migraciones lentas a gran escala | `pg_cron` + particionado, Migraciones online, Blue-green deploy |
| Telemetría dispositivos heterogéneos | Protocolos propietarios, firmware bugs | Adapter pattern por fabricante, Dispositivo certificado preferido |

---

### 6. Métricas De Éxito Post-Lanzamiento (6 Meses)

| Métrica | Target | Fuente |
|---------|--------|--------|
| Tenants activos | ≥ 25 | Platform DB |
| Vehículos bajo gestión | ≥ 5,000 | Fleet domain |
| Órdenes mantenimiento/mes | ≥ 10,000 | Maintenance domain |
| Transacciones combustible/mes | ≥ 50,000 | Fuel domain |
| Uptime plataforma | ≥ 99.9% | Observabilidad |
| Tiempo respuesta API P99 | < 500ms | Observabilidad |
| Adopción app conductor | ≥ 80% conductores activos | Analytics |
| NPS (Net Promoter Score) | ≥ 50 | Encuesta trimestral |
| Churn mensual | < 3% | Billing |
| Costo infraestructura / vehículo | < $5/mes | FinOps |

---

### 7. Anexos

#### 7.1 Glosario
- **NPR:** Nissan Diesel Pickup / Camión ligero 3-5 ton (común en LatAm)
- **Estaca:** Camión con plataforma plana y estacas laterales removibles (carga general)
- **TPMS:** Tire Pressure Monitoring System
- **DTC:** Diagnostic Trouble Code (J1939/OBDII)
- **CanBus:** Controller Area Network (bus datos vehículo)
- **SOAT:** Seguro Obligatorio de Accidentes de Tránsito (Colombia)
- **Tecnomecánica:** Revisión técnico-mecánica obligatoria (Colombia)
- **RLS:** Row Level Security (PostgreSQL)
- **BFF:** Backend for Frontend
- **OT:** Orden de Trabajo (Maintenance Order)

#### 7.2 Referencias Normativas
- Colombia: Resolución 000042 (DIAN facturación), Ley 1581, Decreto 1377
- Chile: Ley 19.628, Ley 21.719, Resolución SII facturación electrónica
- México: CFDI 4.0, SAT, LFPDPPP, NOM-151
- Argentina: AFIP RG 5629/2024, Ley 25.326, RG 1415

---

*PRD vivo — Actualizar con cada sprint planning. Specs (S#) son inmutables una vez aprobadas; cambios = nuevo S# o versión.*