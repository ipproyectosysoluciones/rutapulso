# RUTAPULSO — Fuentes y análisis de precios 2026

Análisis de precios reales (verificado en webs oficiales, dic. 2026) para corregir el estimado
de inversión del deck. Cifras en USD salvo indicación. Los precios de proveedores cambian:
verificar al contratar.

---

## 1. Proveedores de hosting / cloud (precios reales 2026)

### Hostinger (VPS KVM) — fuente: hostinger.com/vps-hosting
| Plan | Specs | Precio promo | Renovación |
|---|---|---|---|
| KVM 1 | 1 vCPU, 4 GB RAM, 50 GB NVMe, 4 TB bandwidth | $6.49/mes | mayor |
| KVM 2 | 2 vCPU, 8 GB RAM, 100 GB NVMe, 8 TB bandwidth | $8.99/mes (24 meses) | $14.99/mes |
| KVM 4 | superior (alto tráfico) | superior | — |
- Backups semanales gratis, sin cargos de configuración, garantía 30 días.
- KVM 2 corre TODO el stack de RUTAPULSO en Docker Compose (Go, TS, PostgreSQL+TimescaleDB,
  Redis, NATS, Keycloak, n8n, Grafana+Loki+Tempo, MinIO).

### HostGator — fuente: hostgator.mx/vps-hosting, vpsscouter.com
- VPS NVMe 2 (1 vCPU, 2 GB): desde MX$68.25/mes promo (~US$3.5) con prepago 3 años;
  referencia europea ~€4.13/mes; renovaciones superiores a la promo.
- Hosting compartido desde ~$3–5/mes. Data centers en América Latina (menor latencia LATAM).

### Cloudflare — fuente: cloudflare.com/plans
| Plan | Precio | Incluye |
|---|---|---|
| Free | $0/mes | DNS, CDN, SSL universal, WAF, DDoS ilimitado, SSO, 70 rules |
| Pro | $20/mes anual ($25 mensual) + image opt, AMP |
| Business | $200/mes anual ($250 mensual) + PCI, SLA 100% |
Plataforma de desarrollo (free tiers diarios):
- Workers: 100k requests/día; luego $0.30/M requests + $0.02/M CPU-ms.
- R2: 10 GB-mes gratis; luego $0.015/GB-mes; SIN cargos de egress; Class A 1M gratis luego $4.50/M; Class B 10M gratis luego $0.36/M.
- KV: 1 GB + 100k lecturas/día gratis. D1: 5 GB + 5M lecturas/día gratis; luego $0.75/GB-mes + $1.00/M escrituras.
- Queues: 10k ops/día gratis; luego $0.40/M ops.
- Workers AI: 10.000 neurons/día gratis; luego $0.011/1k neurons.
- Cloudflare Registrar: dominios a costo, desde $7.85/año.

### AWS (US East, dic. 2026) — fuentes: costbrake.com, opslyft.com, cloudarena.dev
- Lightsail: $5/mes. EC2: t4g.micro $6.13/mes; t4g.small $12.26/mes; EBS gp3 $0.08/GB-mes; IPv4 público $3.65/mes.
- RDS PostgreSQL: db.t4g.micro $11.68/mes; db.t4g.medium (2 vCPU/4 GB, "producción") $47.45/mes. Free tier 750 h/mes single-AZ.
- Producción pequeña REAL (2× t4g.small + RDS db.t4g.medium + storage + S3/CloudFront): ~$100–150/mes.
- El estimado original ($7.450/mes) equivalía a EKS con 20 nodos + RDS r6g.2xlarge + ElastiCache cluster: escala enterprise, no MVP.

### Google Cloud Compute Engine (dic. 2026) — fuentes: economize.cloud, cld2day.com, onicost.com
- e2-micro (0.25 vCPU, 1 GB): $6.11/mes; e2-small (0.5 vCPU, 2 GB): $12.23/mes; e2-medium (2 vCPU, 4 GB): $24.46/mes ($0.0335/h).
- Spot: −54%; CUD 1 año: −37% ($15.41/mes e2-medium); CUD 3 años: −55% ($11.01/mes).
- Producción pequeña GCP (2× e2-medium + Cloud SQL básico): ~$60–90/mes.

### DonDominio — fuente: dondominio.com
- .com: €16.95/año (registro = renovación, sin IVA; ~$17/año ≈ $1.41/mes).
- .es: €6.95/año. WHOIS privacy, DNS Anycast, redirecciones y parking INCLUIDOS sin coste.
- Registrador acreditado ICANN. Alternativa más barata: Cloudflare Registrar (a costo, desde $7.85).

---

## 2. Licencias del stack tecnológico (PAPER §2.2)

### A) Open source / gratis — $0 de licencias
| Tecnología | Licencia | Notas |
|---|---|---|
| Angular 18+, TanStack Query/Router, Tailwind CSS 4, Capacitor, NestJS, Fastify, sqlc, pgx, Socket.io, pnpm, Turborepo, Baileys, Node.js | MIT | Permisiva, uso comercial libre |
| Go 1.22+ | BSD-3-Clause | Permisiva |
| TypeScript | Apache 2.0 | Permisiva + patente |
| PostgreSQL 16 | PostgreSQL License | Permisiva |
| TimescaleDB | Timescale License (community edition gratis) | Source-available, NO OSI |
| Redis 8+ | AGPLv3 | Redis ≤7.4: RSALv2/SSPL. Alternativa: Valkey (BSD-3, Linux Foundation) |
| NATS JetStream, Keycloak, OpenTelemetry, ArgoCD, Kubernetes, Docker Engine | Apache 2.0 | Permisiva |
| Grafana OSS + Loki + Tempo, MinIO | AGPLv3 | Self-hosted gratis; Grafana Cloud tiene free tier |
| Prisma | Apache 2.0 | |
| OpenTofu (IaC) | MPL-2.0 | Terraform: BUSL-1.1 (source-available, no OSI) |
| n8n (self-hosted) | Sustainable Use License (fair-code) | Gratis para uso interno de la empresa; NO OSI |

### B) Servicios con free tier — $0 en MVP
| Servicio | Free tier |
|---|---|
| Telegram Bot API | Gratis (sin límite de bots) |
| GitHub Actions | Gratis repos públicos; 2.000 min/mes + 500 MB en privados |
| Cloudflare (plan Free) | $0 |
| Resend (email) | 3.000 emails/mes, 100/día |
| Grafana Cloud / Sentry / UptimeRobot | Free tiers |
| Cloudflare Workers AI | 10.000 neurons/día |
| Google AI Studio / Gemini API | Free tier en modelos Flash |

### C) De pago (solo lo que se consume)
| Concepto | Costo real |
|---|---|
| Dominio .com (DonDominio) | €16.95/año (~$17) |
| VPS Hostinger KVM 2 | $8.99–14.99/mes |
| WhatsApp Cloud API (Meta) | Por mensaje entregado (ver §4) |
| AI API (token-based) | Ver §3 |
| Apple Developer Program | $99/año (publicar app iOS con Capacitor) |
| Google Play Console | $25 único (publicar app Android) |
| Cloudflare Pro (opcional) | $25/mes |
| Docker Desktop | Solo empresas >250 empleados Y >$10M facturación; Docker Engine (Apache 2.0) gratis |

**Conclusión licencias: $0/año en software. Se paga solo hosting, dominio, mensajería y AI por consumo.**

---

## 3. AI — planes y precios de API (2026)

### Suscripciones (por persona/mes)
| Proveedor | Free | Planes de pago |
|---|---|---|
| Claude (Anthropic) | $0 | Pro $20 ($17 anual); Max $100 (5× + $100/mes créditos API); Ultra $200 (10× + $200 créditos) |
| ChatGPT (OpenAI) | $0 | Go ~$8 (con ads); Plus $20; Pro (tiers con créditos API); Business por seat (ej. COP 73.100/mes anual ≈ $18) |

### API por millón de tokens (input / output)
| Modelo | Input | Output | Notas |
|---|---|---|---|
| Claude Haiku 5.5 | $0.10 | $0.20 | Batch −50% ($0.05/$0.25); prompts ≤100k |
| Claude Sonnet 5 | $2 | $10 | Batch $1/$5; equilibrio calidad/costo |
| Claude Opus 5.6 | $4 | $20 | Batch $2/$10; razonamiento avanzado |
| GPT-6 Luna | $0.10 | $0.50 | OpenAI low-cost |
| GPT-6.1 Terra / GPT-6.2 Sol | $1 / $2 | $5 / $10 | Gama media OpenAI |
| GPT-6.3 Astra | $8 | $40 | Frontier OpenAI |
| DeepSeek V4.1 Flash | $0.15 | $0.60 | Off-peak; pico $0.30/$1.20; cache hit $0.003–0.006; contexto 1M |
| DeepSeek V4 Pro | $0.66 | $1.98 | Off-peak; pico $1.32/$3.96 |
| Qwen3.8 Flash (OpenRouter/Alibaba) | $0.15 | $0.47 | Pesos abiertos (qwen3.x/4): self-host $0 (Apache 2.0) |
| Gemini 3.8 Flash | $0.75* | $3.75* | *Intro hasta 31-dic-2026; estándar 2027: $1.50/$7.50; free tier |
| Gemini 3.1 Pro | $2 | $12 | Multimodal; grounding 5k búsquedas/mes gratis luego $14/1k |
| Cloudflare Workers AI | — | — | Por neuronas: 10k/día gratis, luego $0.011/1k |

- Cache de prompts: Claude cache hit 0.025–0.1× del precio input; OpenAI cached input ~0.05–0.1×; DeepSeek cache hit $0.003–0.006/M.
- Batch API: −50% (Claude, OpenAI, Gemini).
- **Estrategia recomendada:** modelo barato (Haiku/Luna/DeepSeek Flash/Qwen/Gemini Flash) para el ~90% de
  las tareas (clasificación, resúmenes, extracción); frontier (Sonnet/Opus/Astra) solo cuando importa.
- **Presupuesto AI realista MVP: $10–50/mes** (no cientos).

---

## 4. WhatsApp Business Platform (Meta Cloud API) — fuente: developers.facebook.com/documentation/business-messaging/whatsapp/pricing
- Cobro POR MENSAJE (desde 1-jul-2025; tarifas vigentes 1-oct-2026), solo mensajes empresa→usuario,
  cobrado al ENTREGAR (no al enviar). Mensajes usuario→empresa (servicio): GRATIS.
- 4 categorías: marketing, utility, authentication, service. Tarifas por par mercado×categoría
  (tarifa oficial de Meta varía por país; LATAM suele estar entre las más bajas).
- MVP (miles de notificaciones utility/mes): presupuestar ~$5–15/mes según volumen y país.
- Baileys (no oficial, MIT): gratis pero viola términos de WhatsApp — solo como fallback, con riesgo de baneo.

---

## 5. Estimación de inversión CORREGIDA (para el deck)

### Tabla 1 · Desarrollo (corrección del estimado original)
Errores del original: tarifa $10.000/pers-mes (mercado US/agencia, no LATAM) y esfuerzo sin AI.
Corrección 2026: tarifa senior LATAM real $5.000/pers-mes (rango $4.500–6.000) y
desarrollo asistido por AI con −35% de esfuerzo (supuesto conservador; rango industria 25–50%).

| Fase | Duración | Pers-mes original | Pers-mes con AI | Costo (AI-PM × $5.000) |
|---|---|---|---|---|
| F0 Foundation | 4 sem | 4.5 | 3 | $15.000 |
| F1 Dominios núcleo | 12 sem | 9 | 6 | $30.000 |
| F2 Telemetría | 8 sem | 7 | 4.5 | $22.500 |
| F3 Comunicaciones | 8 sem | 6 | 4 | $20.000 |
| F4 CRM + Finanzas | 8 sem | 6.5 | 4 | $20.000 |
| F5 Móvil + PWA | 6 sem | 6 | 4 | $20.000 |
| F6 Multi-país | 6 sem | 6.5 | 4 | $20.000 |
| F7 Hardening + Launch | 4 sem | 7 | 4.5 | $22.500 |
| **Total** | 56 sem | **52.5** | **34** | **≈ $170.000** |

Ruta lean: Fases 0–3 + PWA (~17 pers-mes con AI ≈ $85.000), financiar el resto con ingresos del MVP.

### Tabla 2 · Pre-lanzamiento corregido (original: $45.000)
| Concepto | Costo |
|---|---|
| Staging 3 meses (VPS KVM 2) | ~$30 |
| Revisión legal externa opcional (4 países; cumplimiento técnico va en desarrollo) | ~$3.000 |
| Pilotaje clientes semilla (onboarding/capacitación) | ~$2.000 |
| Marketing de lanzamiento | ~$1.500 |
| Contingencia 15% | ~$975 |
| **Total** | **≈ $7.500** |

### Tabla 3 · Producción mensual real (MVP, stack recomendado) — original: $7.450/mes
| Servicio | Para qué | USD/mes |
|---|---|---|
| VPS Hostinger KVM 2 (todo el stack en Docker Compose) | App, BD, caché, mensajería, auth, automatizaciones, observabilidad | $8.99 (renov. $14.99) |
| Cloudflare Free | DNS, CDN, SSL, WAF, DDoS | $0 |
| Dominio .com (DonDominio) | Identidad en internet | ~$1.41 (~$17/año) |
| Cloudflare R2 (free tier 10 GB) | Documentos y telemetría pesada | $0 (luego $0.015/GB) |
| Resend free tier | 3.000 emails/mes | $0 |
| WhatsApp Cloud API | Notificaciones por mensaje | ~$5–15 |
| AI API (DeepSeek/Qwen/Haiku/Gemini Flash) | Clasificación, resúmenes, soporte | ~$5–25 |
| Grafana OSS self-hosted | Métricas, logs, traces | $0 |
| **Total MVP** | | **≈ $21–50/mes (≈ $250–600/año)** |

Al crecer: AWS small-production ~$100–150/mes; GCP 2× e2-medium + Cloud SQL ~$60–90/mes.
El original ($7.450/mes ≈ $89.400/año + $15k licencias) era infraestructura enterprise (20 nodos EKS).

### Comparativo total Año 1
| Block | Original | Corregido 2026 |
|---|---|---|
| Desarrollo | $525.000 | $170.000 |
| Pre-lanzamiento | $45.000 | ~$7.500 |
| Producción año 1 (infra + licencias + AI) | $104.400 | ~$1.000 |
| Subtotal | $674.400 | ~$178.500 |
| Contingencia | 20% → $756.000 | 15% → **≈ $205.000** |
| Plazo | ~14 meses | ~12 meses (equipo 3–4 personas AI-augmented) |

**Reducción: −73% ($756.000 → ~$205.000).** Por qué el original estaba fuera de contexto:
tarifa US de $10k/pers-mes, infraestructura enterprise para un MVP, y licencias/herramientas
sobreestimadas ($15k/año cuando el stack completo es open source y cuesta $0).
