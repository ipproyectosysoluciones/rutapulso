# BRAND DESIGN — RUTAPULSO
**Versión:** 1.0.0
**Fecha:** 2025-01-13
**Estado:** Borrador inicial — Pendiente de aprobación

---

## 1. Identidad de Marca

### 1.1 Nombre y Significado
**RUTAPULSO** = **RUTA** (camino, trayecto, logística) + **PULSO** (ritmo, latido, vitalidad, monitoreo en tiempo real)
- Evoca: Movimiento constante, salud de la flota, control en vivo, confiabilidad industrial

### 1.2 Personalidad de Marca
| Atributo | Descripción | Expresión Visual |
|----------|-------------|------------------|
| **Industrial** | Sólido, robusto, ingeniería pesada | Geometría hexagonal, líneas firmes, contraste alto |
| **Moderno** | Tecnología actual, digital, ágil | Tipografía técnica, espacio generoso, motion sutil |
| **Confiable** | Seguridad, precisión, cumplimiento | Azul marino base, sistemas claros, jerarquía estricta |
| **Alerta** | Vigilancia activa, respuesta inmediata | Ámbar seguridad para warnings, métricas críticas |
| **Humano** | Operadores, conductores, talleres | Inter legible, microcopia empática, accesibilidad AA |

### 1.3 Promesa de Marca
> *"El latido de tu flota en tiempo real: mantenimiento predictivo, control total, cero sorpresas."*

---

## 2. Sistema Visual

### 2.1 Logotipo

#### 2.1.1 Archivo Maestro
- **Ubicación:** `/home/bladimir/Descargas/Gemini_Generated_Image_vukayxvukayxvuka.jpeg`
- **Formatos requeridos:** SVG (vectorial), PNG (512px, 1024px, 2048px), WebP, AVIF
- **Variantes:**
  - **Lockup Horizontal:** Isotipo + Wordmark (uso principal: headers, landing)
  - **Lockup Vertical:** Isotipo sobre Wordmark (uso: favicon, app icon, spaces cuadrados)
  - **Isotipo Solo:** Hexágono rueda+pulso (uso: avatar, map markers, watermark)
  - **Wordmark Solo:** "RUTAPULSO" (uso: spaces estrechos, co-branding)

#### 2.1.2 Construcción Geométrica
```
        ⬢ HEXÁGONO BASE (razón 1:1)
       ╱            ╲
      ╱   RUEDA      ╲   ← Círculo inscrito (70% hexágono)
     ╱  (movimiento)  ╲
    │    ◉  PULSO    │   ← Línea onda sinusoidal (3 ciclos, amplitud 15%)
     ╲              ╱
      ╲            ╱
       ╲__________╱
```
- **Proporción Isotipo:Wordmark** = 1 : 2.5 (horizontal) / 1 : 1.2 (vertical)
- **Espacio de respeto (clear space):** 0.5x altura del isotipo en todos los lados
- **Tamaño mínimo:** 24px altura (digital), 10mm (impresión)

#### 2.1.3 Colores del Logotipo
| Variante | Fondo | Isotipo | Wordmark | Uso |
|----------|-------|---------|----------|-----|
| **Primary** | Blanco #FFFFFF | Navy #0F172A | Navy #0F172A | Default, light backgrounds |
| **Reversed** | Navy #0F172A | Blanco #FFFFFF | Blanco #FFFFFF | Dark backgrounds, navy surfaces |
| **Amber Accent** | Blanco #FFFFFF | Amber #F59E0B | Navy #0F172A | Marketing, highlights, CTAs |
| **Monochrome Light** | Blanco #FFFFFF | Slate #64748B | Slate #64748B | Disabled, subtle, watermarks |
| **Monochrome Dark** | Navy #0F172A | Slate #94A3B8 | Slate #94A3B8 | Dark mode subtle |

---

### 2.2 Paleta de Colores

#### 2.2.1 Colores Principales (Brand Core)
| Nombre | Hex | RGB | HSL | Uso Principal | Tokens CSS |
|--------|-----|-----|-----|---------------|------------|
| **Navy Deep** | `#0F172A` | 15, 23, 42 | 222°, 47%, 11% | Fondo base, texto principal, headers, navigation | `--color-navy-950` |
| **Amber Safety** | `#F59E0B` | 245, 158, 11 | 38°, 92%, 50% | Alertas, métricas críticas, CTAs primarios, acentos | `--color-amber-500` |
| **White Pure** | `#FFFFFF` | 255, 255, 255 | 0°, 0%, 100% | Superficies, cards, modales, texto sobre navy | `--color-white` |

#### 2.2.2 Escalas Semánticas (Tailwind 4 + CSS Variables)

**Navy Scale (Estructural)**
```css
:root {
  --color-navy-50:  #F8FAFC;   /* Fondos sutiles, hover */
  --color-navy-100: #F1F5F9;   /* Borders, divisores */
  --color-navy-200: #E2E8F0;   /* Inputs borders, disabled */
  --color-navy-300: #94A3B8;   /* Placeholders, iconos muted */
  --color-navy-400: #64748B;   /* Labels secundarios, iconos */
  --color-navy-500: #475569;   /* Texto body muted */
  --color-navy-600: #334155;   /* Texto body principal */
  --color-navy-700: #1E293B;   /* Headings, bordes fuertes */
  --color-navy-800: #111827;   /* Headings emphasis */
  --color-navy-900: #0C1222;   /* Near black */
  --color-navy-950: #0F172A;   /* BASE — Fondos principales, nav, sidebar */
}
```

**Amber Scale (Alerta/Acento)**
```css
:root {
  --color-amber-50:  #FFFBE6;   /* Fondos alertas info */
  --color-amber-100: #FEF3C7;   /* Borders warning */
  --color-amber-200: #FDE68A;   /* Hover warning */
  --color-amber-300: #FCD34D;   /* Iconos warning */
  --color-amber-400: #FBBF24;   /* Texto warning sobre navy */
  --color-amber-500: #F59E0B;   /* BASE — CTAs, alertas críticas, métricas clave */
  --color-amber-600: #D97706;   /* Hover CTA, active */
  --color-amber-700: #B45309;   /* Texto warning sobre blanco */
  --color-amber-800: #92400E;   /* Strong warning */
  --color-amber-900: #78350F;   /* Dark warning */
}
```

**Semantic Colors (Sistema)**
```css
:root {
  /* Success — Operación exitosa, vehículo OK, mantenimiento completado */
  --color-success-50:  #ECFDF5;
  --color-success-100: #D1FAE5;
  --color-success-500: #10B981;
  --color-success-600: #059669;
  --color-success-700: #047857;

  /* Warning — Próximo vencimiento, presión baja, rendimiento bajo */
  --color-warning-50:  #FFFAEB;
  --color-warning-100: #FEF3C7;
  --color-warning-500: #F59E0B;  /* = Amber Safety */
  --color-warning-600: #D97706;
  --color-warning-700: #B45309;

  /* Error — Crítico: robo combustible, DTC motor, presión muy baja, doc vencida */
  --color-error-50:   #FEF2F2;
  --color-error-100:  #FEE2E2;
  --color-error-500:  #EF4444;
  --color-error-600:  #DC2626;
  --color-error-700:  #B91C1C;

  /* Info — Telemetría, datos, neutro, enlaces */
  --color-info-50:   #EFF6FF;
  --color-info-100:  #DBEAFE;
  --color-info-500:  #3B82F6;
  --color-info-600:  #2563EB;
  --color-info-700:  #1D4ED8;
}
```

**Neutral/Slate (UI Base)**
```css
:root {
  --color-slate-50:  #F8FAFC;
  --color-slate-100: #F1F5F9;
  --color-slate-200: #E2E8F0;
  --color-slate-300: #94A3B8;
  --color-slate-400: #64748B;
  --color-slate-500: #475569;
  --color-slate-600: #334155;
  --color-slate-700: #1E293B;
  --color-slate-800: #111827;
  --color-slate-900: #0F172A;  /* = Navy 950 */
}
```

#### 2.2.3 Modo Oscuro (Dark Mode) — Adaptación Automática
| Token Light | Token Dark | Nota |
|-------------|------------|------|
| `--color-navy-950` | `--color-navy-50` | Base background invertido |
| `--color-white` | `--color-navy-950` | Surface invertida |
| `--color-navy-900` | `--color-navy-100` | Texto principal invertido |
| `--color-navy-600` | `--color-navy-400` | Texto secundario invertido |
| `--color-amber-500` | `--color-amber-400` | Acento más claro en dark |
| `--color-success-500` | `--color-success-400` | Success más claro |
| `--color-error-500` | `--color-error-400` | Error más claro |
| `--color-info-500` | `--color-info-400` | Info más claro |

---

### 2.3 Tipografía

#### 2.3.1 Fuentes (Google Fonts — Self-hosted en producción)
| Rol | Fuente | Pesos | Variable Font | Fallback |
|-----|--------|-------|---------------|----------|
| **Headlines** | **Space Grotesk** | 300, 400, 500, 600, 700 | ✅ `wght@300..700` | system-ui, sans-serif |
| **UI / Body / Data** | **Inter** | 300, 400, 500, 600, 700 | ✅ `wght@300..700` | system-ui, sans-serif |
| **Code / Monospace** | **JetBrains Mono** | 400, 500 | ✅ | ui-monospace, SFMono, Menlo |

#### 2.3.2 Escala Tipográfica (Responsive — Clamp)
| Token | Mobile (<640px) | Tablet (640-1024px) | Desktop (>1024px) | Uso |
|-------|-----------------|---------------------|-------------------|-----|
| `--text-display` | `clamp(2.5rem, 5vw, 4rem)` | `clamp(3rem, 5vw, 5rem)` | `clamp(3.5rem, 5vw, 6rem)` | Hero, landing H1 |
| `--text-h1` | `clamp(1.75rem, 4vw, 2.5rem)` | `clamp(2rem, 4vw, 3rem)` | `clamp(2.25rem, 4vw, 3.5rem)` | Page titles, section headers |
| `--text-h2` | `clamp(1.5rem, 3vw, 2rem)` | `clamp(1.75rem, 3vw, 2.25rem)` | `clamp(1.75rem, 3vw, 2.5rem)` | Card titles, module headers |
| `--text-h3` | `1.25rem` | `1.375rem` | `1.5rem` | Sub-sections, widget titles |
| `--text-h4` | `1.125rem` | `1.125rem` | `1.25rem` | List headers, table headers |
| `--text-body-lg` | `1.125rem` | `1.125rem` | `1.125rem` | Lead paragraphs, important data |
| `--text-body` | `1rem` | `1rem` | `1rem` | **Base** — Body text, inputs, buttons |
| `--text-body-sm` | `0.875rem` | `0.875rem` | `0.875rem` | Secondary text, captions, metadata |
| `--text-caption` | `0.75rem` | `0.75rem` | `0.75rem` | Timestamps, badges, footnotes |
| `--text-mono` | `0.875rem` | `0.875rem` | `0.875rem` | Code, VINs, plates, numbers |

#### 2.3.3 Pesos y Alturas de Línea
| Contexto | Font Family | Weight | Line Height | Letter Spacing |
|----------|-------------|--------|-------------|----------------|
| Display/H1-H2 | Space Grotesk | 600-700 | 1.1 | -0.02em |
| H3-H4 | Space Grotesk | 500-600 | 1.2 | -0.01em |
| Body/UI | Inter | 400-500 | 1.5 | 0 |
| Body Strong | Inter | 600 | 1.5 | 0 |
| Captions/Badges | Inter | 500 | 1.4 | 0.01em |
| Numbers/Data | Inter / JetBrains Mono | 500-600 | 1.4 | 0.02em (tabular-nums) |
| Code | JetBrains Mono | 400 | 1.6 | 0 |

---

### 2.4 Espaciado y Layout

#### 2.4.1 Espaciado Base (4px Scale)
```css
:root {
  --space-0:   0;
  --space-1:   4px;   /* 0.25rem */
  --space-2:   8px;   /* 0.5rem */
  --space-3:   12px;  /* 0.75rem */
  --space-4:   16px;  /* 1rem — BASE */
  --space-5:   20px;  /* 1.25rem */
  --space-6:   24px;  /* 1.5rem */
  --space-8:   32px;  /* 2rem */
  --space-10:  40px;  /* 2.5rem */
  --space-12:  48px;  /* 3rem */
  --space-16:  64px;  /* 4rem */
  --space-20:  80px;  /* 5rem */
  --space-24:  96px;  /* 6rem */
}
```

#### 2.4.2 Layout Tokens
```css
:root {
  --container-max: 1280px;      /* Max width contenido */
  --container-wide: 1440px;     /* Dashboard wide */
  --sidebar-width: 280px;       /* Sidebar colapsado: 72px */
  --header-height: 64px;        /* Top bar */
  --fab-size: 56px;             /* Floating action button */
  --card-gap: 24px;             /* Gap entre cards grid */
  --section-gap: 48px;          /* Gap entre secciones */
}
```

#### 2.4.3 Border Radius
```css
:root {
  --radius-none: 0;
  --radius-sm:   4px;    /* Inputs, buttons, badges */
  --radius-md:   8px;    /* Cards, dropdowns, modals small */
  --radius-lg:   12px;   /* Modals, drawers, sheets */
  --radius-xl:   16px;   /* Hero cards, featured */
  --radius-full: 9999px; /* Pills, avatars, FAB */
}
```

#### 2.4.4 Sombras (Elevation)
```css
:root {
  --shadow-xs:  0 1px 2px 0 rgb(15 23 42 / 0.05);   /* Subtle: cards hover */
  --shadow-sm:  0 1px 3px 0 rgb(15 23 42 / 0.1), 0 1px 2px -1px rgb(15 23 42 / 0.1);  /* Default: cards */
  --shadow-md:  0 4px 6px -1px rgb(15 23 42 / 0.1), 0 2px 4px -2px rgb(15 23 42 / 0.1);  /* Elevated: dropdowns */
  --shadow-lg:  0 10px 15px -3px rgb(15 23 42 / 0.1), 0 4px 6px -4px rgb(15 23 42 / 0.1);  /* Modals, drawers */
  --shadow-xl:  0 20px 25px -5px rgb(15 23 42 / 0.1), 0 8px 10px -6px rgb(15 23 42 / 0.1);  /* Sheets, FAB */
  --shadow-focus: 0 0 0 3px rgb(59 130 246 / 0.4);  /* Focus ring */
}
```

---

### 2.5 Iconografía

#### 2.5.1 Sistema de Iconos
- **Librería principal:** **Lucide Angular** (stroke 2px, 24x24 viewBox)
- **Alternativa:** **Tabler Icons** (outline, 24x24) — Para iconos específicos transporte
- **Estilo:** Outline, stroke 2px, esquinas redondeadas (stroke-linecap: round, stroke-linejoin: round)
- **Tamaños estándar:** 16px (inline), 20px (UI default), 24px (buttons, nav), 32px (feature cards), 48px (empty states)

#### 2.5.2 Iconos de Dominio (Semánticos)
| Dominio | Icono Lucide | Código | Significado |
|---------|--------------|--------|-------------|
| Fleet | `Truck` | `truck` | Vehículos, flota |
| Maintenance | `Wrench` | `wrench` | Mantenimiento, herramientas |
| Telemetry | `Activity` | `activity` | Tiempo real, pulso, gráficas |
| Fuel | `Fuel` | `fuel` | Combustible, tanqueos |
| Tires | `CircleDot` | `circle-dot` | Neumáticos, presión |
| Inventory | `Package` | `package` | Repuestos, cajas, stock |
| CRM | `Users` | `users` | Clientes, talleres, contactos |
| Finance | `Wallet` | `wallet` | Finanzas, pagos, facturación |
| Communications | `MessageSquare` | `message-square` | Chat, WhatsApp, Telegram |
| Automation | `Zap` | `zap` | n8n, workflows, automatización |
| Admin | `Settings` | `settings` | Configuración, administración |
| Alerts | `AlertTriangle` | `alert-triangle` | Advertencias, críticos |
| Success | `CheckCircle2` | `check-circle-2` | Completado, OK |
| Warning | `AlertCircle` | `alert-circle` | Próximo, atención |
| Error | `XCircle` | `x-circle` | Error, fallo, vencido |

---

### 2.6 Motion & Animation

#### 2.6.1 Duraciones
```css
:root {
  --duration-instant:  0ms;      /* Sin animación */
  --duration-fast:     150ms;    /* Micro: hover, focus, tooltip */
  --duration-normal:   250ms;    /* Transitions: tabs, accordion, dropdown */
  --duration-slow:     350ms;    /* Modals, drawers, sheets, page transitions */
  --duration-slower:   500ms;    /* Complex: wizard steps, onboarding */
}
```

#### 2.6.2 Easings
```css
:root {
  --ease-linear:     linear;
  --ease-in:         cubic-bezier(0.4, 0, 1, 1);
  --ease-out:        cubic-bezier(0, 0, 0.2, 1);      /* Default: salidas, reveals */
  --ease-in-out:     cubic-bezier(0.4, 0, 0.2, 1);    /* Default: transiciones completas */
  --ease-spring:     cubic-bezier(0.34, 1.56, 0.64, 1); /* Bounce sutil: FAB, toasts */
}
```

#### 2.6.3 Patrones de Motion
| Componente | Entrada | Salida | Interacción |
|------------|---------|--------|-------------|
| Modal/Drawer | Fade + Slide (300ms, ease-out) | Fade + Slide (200ms, ease-in) | Focus trap, ESC close |
| Toast/Notification | Slide from bottom (250ms, spring) | Fade + Slide down (200ms) | Auto-dismiss 5s, hover pause |
| Tooltip | Fade + Scale (150ms) | Fade (100ms) | Delay 200ms show |
| Dropdown/Select | Fade + Slide (200ms) | Fade (150ms) | Click outside close |
| Tab/Segment | Slide indicator (250ms, ease-out) | - | Keyboard navigation |
| Table Row | Fade (200ms) | Fade (150ms) | Hover highlight |
| Chart/Graph | Staggered draw (500ms, ease-out) | - | Hover tooltip |
| Page Transition | Fade (200ms) + Slide (250ms) | Fade (150ms) | TanStack Router transitions |

---

### 2.7 Componentes Base (Design System)

#### 2.7.1 Botones
```typescript
// Variantes
type ButtonVariant = 
  | 'primary'      // Navy bg, white text — Acción principal
  | 'secondary'    // White bg, navy border/text — Acción secundaria
  | 'tertiary'     // Transparent, navy text — Acción terciaria
  | 'danger'       // Error bg, white text — Destructivo
  | 'warning'      // Amber bg, navy text — Precaución
  | 'success'      // Success bg, white text — Confirmación positiva
  | 'ghost'        // Transparent, subtle hover — Muy sutil
  | 'link';        // Texto subrayado, como enlace

// Tamaños
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';  // icon = 40x40px (FAB 56px)

// Estados
// Default, Hover, Active, Focus (ring), Disabled, Loading (spinner)
```

#### 2.7.2 Inputs & Form Controls
```typescript
// Input, Textarea, Select, Checkbox, Radio, Switch, Slider, DatePicker
// Estados: Default, Hover, Focus (ring --color-info-500), Error (ring --color-error-500), Disabled, Filled
// Label siempre visible (no placeholder-only)
// Helper text / Error message debajo
// Icon leading/trailing opcional
```

#### 2.7.3 Data Display
| Componente | Variantes | Uso |
|------------|-----------|-----|
| **Table** | Dense, Striped, Hover, Sortable, Selectable, Expandable | Listados densos, datos tabulares |
| **Card** | Elevated, Outlined, Filled, Interactive | Dashboards, resúmenes, widgets |
| **Badge** | Dot, Pill, Outline, Status (success/warning/error/info) | Estados, conteos, etiquetas |
| **Avatar** | Image, Initials, Icon, Status ring, Sizes (xs-2xl) | Usuarios, vehículos, talleres |
| **Stat/Metric** | Value + Label + Trend + Sparkline | KPIs, dashboards |
| **Progress** | Linear, Circular, Steps, Indeterminate | Cargas, wizard, completion |
| **Tooltip** | Top/Bottom/Left/Right, Delay, Interactive | Ayuda contextual |

#### 2.7.4 Navigation
| Componente | Variantes | Uso |
|------------|-----------|-----|
| **Sidebar** | Collapsible (72px/280px), Multi-level, Badges | Navegación principal app |
| **Top Bar** | Fixed, Search, User menu, Notifications, Theme toggle | Header global |
| **Tabs** | Line, Pill, Underline, Vertical | Sub-navegación, vistas |
| **Breadcrumb** | Collapsible, Icons, Separators | Contexto ubicación |
| **Pagination** | Simple, With sizes, Jump | Listados paginados |
| **Stepper** | Horizontal, Vertical, Clickable, Editable | Wizards, onboarding |

#### 2.7.5 Feedback
| Componente | Variantes | Uso |
|------------|-----------|-----|
| **Alert** | Inline, Toast, Banner, Dismissible, Actionable | Mensajes sistema, validaciones |
| **Modal** | Default, Large, Fullscreen, Confirmation, Form | Acciones focadas, formularios |
| **Drawer** | Left/Right/Bottom, Resizable, Overlay | Paneles laterales, filtros, detalle |
| **Popover** | Trigger: Click/Hover, Positioning, Arrow | Menús contextuales, ayuda |
| **Toast** | Stack (top-right), Types, Actions, Progress | Notificaciones efímeras |
| **Skeleton** | Text, Card, Table, Chart, Avatar | Loading states |

---

## 3. Aplicación por Contexto

### 3.1 Landing Page (Público)
- **Hero:** Navy background, Logo blanco, Headline Space Grotesk 700, CTA Amber primary
- **Secciones:** Alternating Navy/White, Illustrations con stroke navy + amber accent
- **Footer:** Navy background, White text, Links slate-400 hover white
- **SEO/OG:** Imagen 1200x630 con brand gradient

### 3.2 App Shell (Autenticado)
```
┌─────────────────────────────────────────────────────────────┐
│  TOP BAR (64px) — Navy 950 bg, White text                   │
│  [Logo] [Search] [Notifications] [User Menu] [Theme]        │
├──────────────┬──────────────────────────────────────────────┤
│  SIDEBAR     │  MAIN CONTENT                                │
│  (280/72px)  │  (White bg, Navy 950 text)                   │
│  Navy 950    │  ┌────────────────────────────────────────┐  │
│  bg          │  │ Page Header (H1 + Actions)             │  │
│  White text  │  ├────────────────────────────────────────┤  │
│  Amber       │  │ Content Area (Cards, Tables, Charts)   │  │
│  active      │  │                                        │  │
│  indicator   │  └────────────────────────────────────────┘  │
└──────────────┴──────────────────────────────────────────────┘
```

### 3.3 Dashboards Operativos
- **Background:** White (light) / Navy 900 (dark)
- **Cards:** Elevated shadow, White surface, Navy text
- **KPIs:** Large numbers (Space Grotesk 600), Trend amber/green/red
- **Charts:** Gridlines Navy 100, Tooltips Navy 950, Series: Navy, Amber, Success, Error, Info
- **Alerts Banner:** Top of dashboard, Amber/Error bg, Dismissible

### 3.4 Mapas (Telemetría)
- **Base Map:** MapLibre GL — Style custom: Navy water, Slate land, White roads
- **Vehicle Markers:** SVG icons por tipo, colored by status (Green=OK, Amber=Warning, Red=Critical, Gray=Offline)
- **Clustering:** Circle con count, Navy bg, White text
- **Geofences:** Stroke Amber (warning) / Error (critical), Fill 10% opacity
- **Trip Replay:** Line Navy, Start/End markers, Speed heatmap (Blue→Amber→Red)

### 3.5 Mobile (PWA + Capacitor)
- **Bottom Nav:** 5 items max, Navy bg, Amber active, White inactive
- **Touch Targets:** Min 48x48px (Material guideline)
- **Safe Areas:** inset padding para notch/home indicator
- **Pull-to-refresh:** Native feel, Navy spinner
- **Offline Banner:** Fixed top, Amber bg, "Sin conexión — Cambios se sincronizarán"

### 3.6 Email Templates
- **Container:** 600px max, White bg, Navy 200 border
- **Header:** Navy 950 bg, Logo white, 48px height
- **Body:** Inter, Navy 700 text, 1.6 line-height
- **CTA:** Amber button, Navy text, Rounded 8px
- **Footer:** Slate 100 bg, Slate 500 text, Unsubscribe link

### 3.7 WhatsApp/Telegram Templates (HSM)
- **Header:** Logo pequeño (24px) + "RUTAPULSO" en bold
- **Body:** Inter, variables en `{{variable}}` (negrita en render)
- **Footer:** "Responder STOP para darse de baja" / Legal link
- **Botones:** Quick replies (máx 3), URL buttons (máx 2)

---

## 4. Accesibilidad (WCAG 2.1 AA)

### 4.1 Contraste
| Combinación | Ratio | Estado |
|-------------|-------|--------|
| Navy 950 / White | 19.5:1 | ✅ AAA |
| Navy 700 / White | 12.6:1 | ✅ AAA |
| Navy 600 / White | 7.3:1 | ✅ AA |
| Amber 500 / Navy 950 | 4.8:1 | ✅ AA (Large text) |
| Amber 500 / White | 2.8:1 | ❌ No usar para texto — Solo UI gráfica |
| Amber 600 / White | 4.1:1 | ✅ AA (Large text ≥18px) |
| Error 500 / White | 4.5:1 | ✅ AA |
| Success 500 / White | 3.0:1 | ❌ No usar para texto — Solo UI gráfica |
| Success 600 / White | 4.6:1 | ✅ AA |

**Regla:** Texto sobre Amber/Success/Error → Usar versión 600/700 para contraste AA

### 4.2 Focus Visible
- **Focus Ring:** `0 0 0 3px rgb(59 130 246 / 0.4)` (Info 500 @ 40%)
- **Offset:** 2px
- **Never:** `outline: none` sin reemplazo visible

### 4.3 Navegación Teclado
- **Tab Order:** Lógico, visual = DOM order
- **Skip Links:** "Saltar al contenido principal" (primer tab)
- **Focus Trap:** Modales, Drawers, Toasts
- **ARIA:** Labels, Roles, States, Live regions para toasts/alerts

### 4.4 Reducir Movimiento
```css
@media (prefers-reduced-motion: reduce) {
  * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

---

## 5. Implementación Técnica

### 5.1 Design Tokens (packages/design-tokens)
```
packages/design-tokens/
├── src/
│   ├── colors.ts          # Paleta completa + semantic
│   ├── spacing.ts         # Espaciado scale
│   ├── typography.ts      # Font families, sizes, weights, line-heights
│   ├── border-radius.ts   # Radius scale
│   ├── shadows.ts         # Elevation scale
│   ├── motion.ts          # Durations, easings
│   ├── breakpoints.ts     # Responsive breakpoints
│   ├── z-index.ts         # Layering scale
│   └── index.ts           # Barrel export
├── tailwind.config.ts     # Tailwind 4 config (theme extend)
├── css-variables.css      # :root + [data-theme="dark"] variables
├── figma-tokens.json      # Export para Figma (Tokens Studio)
└── package.json
```

### 5.2 Tailwind 4 Integration
```css
/* apps/frontend/src/styles/global.css */
@import "tailwindcss";
@import "@packages/design-tokens/css-variables.css";

@theme {
  --color-navy-950: var(--color-navy-950);
  --color-amber-500: var(--color-amber-500);
  /* ... todos los tokens mapeados ... */
  
  --font-display: "Space Grotesk", var(--font-sans);
  --font-body: "Inter", var(--font-sans);
  --font-mono: "JetBrains Mono", var(--font-mono);
  
  --spacing-* : var(--space-*);
  --radius-* : var(--radius-*);
  --shadow-* : var(--shadow-*);
  --animate-* : var(--duration-*) var(--ease-*);
}
```

### 5.3 Angular Component Library (packages/ui)
- Standalone components con `input()`/`output()` signals
- Tailwind classes via `clsx`/`tailwind-merge`
- Theme-aware via `ThemeService` (signal-based)
- Storybook para documentación visual
- Chromatic para visual regression testing

---

## 6. Brand Guidelines — Do's & Don'ts

### 6.1 DO ✅
| Regla | Ejemplo |
|-------|---------|
| Mantener isotipo hexagonal rueda+pulso en fondos limpios, alto contraste | Logo navy sobre blanco, logo blanco sobre navy |
| Usar Navy 950 como color base estructural | Sidebar, header, botones primarios, texto principal |
| Usar Amber 500 SOLO para alertas, métricas críticas, acentos | Badge "Crítico", KPI consumo anómalo, CTA principal |
| Conservar jerarquía tipográfica clara: Space Grotesk headlines, Inter body | H1 Space Grotesk 700, Body Inter 400 |
| Espaciado generoso (múltiplos de 4px) | Cards gap-24, Section gap-48, Container padding-24 |
| Estados de foco visibles y accesibles | Focus ring Info 500 en todos los interactivos |
| Motion sutil y funcional (150-350ms) | Transitions ease-out, spring solo en FAB/toasts |
| Iconos Lucide outline stroke-2 consistentes | Truck, Wrench, Activity, Fuel, Package |

### 6.2 DON'T ❌
| Regla | Ejemplo Incorrecto |
|-------|-------------------|
| No deformar proporciones o colores del logotipo | Estirar isotipo, cambiar Navy por azul claro, rotar |
| No copiar escenas/elementos de imágenes de referencia ajenas | Usar foto de camión genérica como "brand image" |
| No saturar con paletas bajo contraste | Texto Amber 500 sobre White, Texto Success 500 sobre White |
| No usar tipografías decorativas en paneles operativos | Script fonts, display fonts en tablas/data grids |
| No usar `any` en TypeScript | `any` solo en migración temporal con TODO |
| No usar `document.querySelector` / `element.style` | Usar Angular refs + signals + Tailwind |
| No omitir aria-labels en botones icon-only | `<button aria-label="Editar vehículo"><EditIcon /></button>` |
| No hardcodear colores en componentes | Usar tokens: `bg-navy-950 text-white` no `bg-[#0F172A]` |

---

## 7. Assets y Entregables

### 7.1 Logo Package (por generar desde master)
```
/design/brand/logo/
├── svg/
│   ├── rutapulso-lockup-horizontal.svg
│   ├── rutapulso-lockup-vertical.svg
│   ├── rutapulso-isotipo.svg
│   └── rutapulso-wordmark.svg
├── png/
│   ├── 512x512/
│   ├── 1024x1024/
│   └── 2048x2048/
├── webp/ & avif/ (optimizados)
├── favicon/
│   ├── favicon.ico (32x32)
│   ├── favicon-16x16.png
│   ├── favicon-32x32.png
│   ├── apple-touch-icon.png (180x180)
│   └── android-chrome-192x192.png / 512x512.png
└── brand-guidelines.pdf (este documento exportado)
```

### 7.2 Design System Artifacts (Gentle Design)
```
design/
├── system.md                 # Especificación completa (este doc)
├── tokens/                   # JSON para Figma/Code sync
├── components/               # Artifacts por componente
│   ├── buttons/
│   ├── forms/
│   ├── data-display/
│   ├── navigation/
│   ├── feedback/
│   └── layout/
├── patterns/                 # Patrones compuestos
│   ├── dashboard-layout/
│   ├── vehicle-card/
│   ├── maintenance-kanban/
│   ├── telemetry-map/
│   └── unified-inbox/
├── prototypes/               # Figma/Excalidraw refs
└── screens/                  # Pantallas clave para review
    ├── login/
    ├── dashboard/
    ├── fleet-list/
    ├── maintenance-order/
    ├── live-map/
    ├── fuel-entry/
    ├── tire-pressure/
    ├── unified-inbox/
    └── mobile-bottom-nav/
```

---

## 8. Versionado y Mantenimiento

| Versión | Fecha | Cambios | Autor |
|---------|-------|---------|-------|
| 1.0.0 | 2025-01-13 | Versión inicial completa | el Gentleman |

### 8.1 Proceso de Cambio
1. **Propuesta:** Issue tipo `design:` con mockups/razones
2. **Revisión:** Design review (async) + Accessibility check
3. **Aprobación:** Tech Lead + PO
4. **Implementación:** PR actualizando tokens + componentes afectados
5. **Documentación:** Actualizar `design/system.md` + Storybook + Figma
6. **Release:** Version bump en `packages/design-tokens` + Changelog

---

## 9. Referencias

- **Logo Master:** `/home/bladimir/Descargas/Gemini_Generated_Image_vukayxvukayxvuka.jpeg`
- **Gentle Design Skill:** `gentle-design` + `gentle-ui-design` para prototipado
- **Tailwind 4 Docs:** https://tailwindcss.com/docs
- **Lucide Angular:** https://lucide.dev/guide/packages/lucide-angular
- **WCAG 2.1:** https://www.w3.org/WAI/WCAG21/quickref/
- **MapLibre GL Style Spec:** https://maplibre.org/maplibre-style-spec/

---

*Documento vivo — Fuente de verdad visual. Cualquier discrepancia entre código y este doc: gana este doc. Actualizar tokens + componentes + doc en mismo PR.*