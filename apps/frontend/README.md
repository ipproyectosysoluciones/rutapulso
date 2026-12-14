# RUTAPULSO Frontend

Angular 18+ application with TanStack Router, TanStack Query, Tailwind CSS 4, and PWA support.

## 🚀 Quick Start

```bash
# From repository root
cd apps/frontend

# Install dependencies
pnpm install

# Copy environment
cp ../.env.example .env.local

# Start development server
pnpm dev
```

## 📁 Project Structure

```
apps/frontend/
├── src/
│   ├── app/
│   │   ├── core/                 # Core services, guards, interceptors
│   │   │   ├── auth/             # Authentication service
│   │   │   ├── guards/           # Route guards (auth, role, permission)
│   │   │   ├── interceptors/     # HTTP interceptors
│   │   │   ├── models/           # Core models (User, Auth, etc.)
│   │   │   └── services/         # Core services
│   │   ├── features/             # Feature modules (lazy-loaded)
│   │   │   ├── auth/             # Login, register, callbacks
│   │   │   ├── dashboard/        # Main dashboard
│   │   │   ├── fleet/            # Fleet management
│   │   │   ├── maintenance/      # Maintenance management
│   │   │   ├── telemetry/        # Telemetry & real-time
│   │   │   ├── fuel/             # Fuel management
│   │   │   ├── tires/            # Tire management
│   │   │   ├── inventory/        # Parts & inventory
│   │   │   ├── crm/              # CRM & workshops
│   │   │   ├── finance/          # Finance & payments
│   │   │   ├── communications/   # Unified communications
│   │   │   ├── automation/       # n8n workflows
│   │   │   └── admin/            # Administration
│   │   ├── layout/               # App shell, navigation, sidebar
│   │   ├── routing/              # TanStack Router configuration
│   │   ├── shared/               # Shared components, directives, pipes
│   │   │   ├── components/       # Reusable UI components
│   │   │   │   ├── ui/           # Base UI components (Button, Input, Card, etc.)
│   │   │   │   ├── toaster/      # Toast notifications
│   │   │   │   └── not-found/    # 404 page
│   │   │   ├── directives/       # Custom directives
│   │   │   ├── pipes/            # Custom pipes
│   │   │   └── utils/            # Utility functions
│   │   ├── app.component.ts      # Root component
│   │   ├── app.routes.ts         # Route definitions
│   │   └── app.config.ts         # App configuration
│   ├── assets/                   # Static assets
│   ├── environments/             # Environment configurations
│   ├── styles.scss               # Global styles (Tailwind 4)
│   └── main.ts                   # Application entry point
├── public/                       # Public assets (favicon, manifest, etc.)
├── angular.json                  # Angular CLI configuration
├── package.json                  # Dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
├── tailwind.config.ts            # Tailwind CSS configuration
├── ngsw-config.json              # Service Worker configuration
└── .env.example                  # Environment variables template
```

## 🛠 Tech Stack

- **Framework**: Angular 18+ (Standalone, Signals, Zoneless)
- **Routing**: TanStack Router (type-safe, file-based routes)
- **State Management**: TanStack Query v5 (server state) + Signals (UI state)
- **Styling**: Tailwind CSS 4 + CSS Variables (design tokens)
- **UI Components**: Custom components + Lucide Angular icons
- **PWA**: @angular/service-worker + Workbox (offline-first)
- **Testing**: Vitest (unit), Playwright (E2E)
- **Linting**: ESLint + Prettier

## 📦 Available Scripts

```bash
# Development
pnpm dev                    # Start dev server (port 4200)
pnpm dev:hmr                # Start with HMR

# Building
pnpm build                  # Production build
pnpm build:staging          # Staging build
pnpm build:dev              # Development build

# Testing
pnpm test                   # Unit tests (CI mode)
pnpm test:watch             # Unit tests (watch mode)
pnpm test:ci                # Unit tests with coverage
pnpm test:e2e               # E2E tests (Playwright)
pnpm test:e2e:ui            # E2E tests with UI

# Code Quality
pnpm lint                   # Run ESLint
pnpm lint:fix               # Fix ESLint issues
pnpm typecheck              # TypeScript type checking
pnpm format                 # Format with Prettier
pnpm format:check           # Check formatting

# PWA
pnpm build:prod             # Build with service worker
```

## 🎨 Design System

The app uses a custom design system based on the RUTAPULSO brand:

- **Colors**: Navy (#0F172A) base, Amber (#F59E0B) accent
- **Typography**: Space Grotesk (headlines), Inter (body)
- **Spacing**: 4px base scale
- **Components**: Button, Input, Card, Badge, Table, Modal, Toast, etc.

Design tokens are defined in `@rutapulso/design-tokens` package.

## 🔐 Authentication

- OAuth2/OIDC with Keycloak
- JWT tokens (access + refresh)
- Role-based access control (RBAC)
- Permission-based guards
- Automatic token refresh

## 📱 PWA Features

- Offline-first with IndexedDB (Dexie.js)
- Background sync for mutations
- Push notifications (Web Push + FCM + APNs)
- Install prompt
- App shortcuts

## 🌍 Internationalization

- Default locale: es-CO (Spanish Colombia)
- Supported: es-CO, es-CL, es-MX, es-AR, en-US
- Currency: COP, CLP, MXN, ARS, USD
- Timezone: America/Bogota (configurable)

## 🧪 Testing

### Unit Tests (Vitest)
```bash
pnpm test              # Run once
pnpm test:watch        # Watch mode
pnpm test:ci           # CI mode with coverage
```

### E2E Tests (Playwright)
```bash
pnpm test:e2e          # Run tests
pnpm test:e2e:ui       # With UI
```

## 📦 Building for Production

```bash
# Production build
pnpm build:prod

# Output in dist/apps/frontend/
# Includes:
# - Optimized bundles (ES2022)
# - Service worker (ngsw-worker.js)
# - Manifest (manifest.webmanifest)
# - Compressed assets (gzip, brotli)
```

## 🐳 Docker

```bash
# Build image
docker build -t rutapulso/frontend:latest .

# Run container
docker run -p 80:80 rutapulso/frontend:latest
```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment | `development` |
| `API_URL` | Backend API URL | `http://localhost:3000/api` |
| `WS_URL` | WebSocket URL | `ws://localhost:3001` |
| `KEYCLOAK_URL` | Keycloak URL | `http://localhost:8080` |
| `KEYCLOAK_REALM` | Keycloak realm | `rutapulso` |

See `.env.example` for all variables.

## 📚 Key Files

- **Routes**: `src/app/app.routes.ts`
- **Auth Service**: `src/app/core/services/auth.service.ts`
- **Guards**: `src/app/core/guards/`
- **Interceptors**: `src/app/core/interceptors/`
- **Layout**: `src/app/layout/shell/layout.component.ts`
- **Global Styles**: `src/styles.scss`
- **PWA Config**: `ngsw-config.json`
- **Manifest**: `public/manifest.webmanifest`

## 🤝 Contributing

1. Follow Conventional Commits
2. Run linting and tests before PR
3. Keep PRs under 400 lines
4. Update documentation for new features

## 📄 License

Proprietary - RUTAPULSO Team