---
title: RUTAPULSO — Rust for Desktop and Mobile (Pre-Approved Phase)
owner: platform-team
sources:
  - docs/PAPER.md
  - docs/PRD.md
  - apps/frontend/
  - apps/backend-go/
verified: 9f56310
status: current
---

# RUTAPULSO — Rust for Desktop and Mobile (Pre-Approved Phase)

> **Status:** Research and design phase — **Pre-approved**
> **Version:** 0.1.0-draft
> **Date:** 2026-01-16
> **Author:** RUTAPULSO Team

---

## 1. Executive Summary

This document describes the strategy for implementing **Desktop** and **Native Mobile** versions of RUTAPULSO using **Rust** as the primary language, while maintaining the existing architecture (Go backend + Angular frontend PWA) and leveraging shared code.

### Objectives

- **Desktop:** Cross-platform native app (Windows, macOS, Linux) with superior performance vs Electron
- **Mobile:** Native iOS/Android app sharing business logic with Desktop
- **Unification:** Maximum code sharing between Desktop, Mobile, and Web (existing PWA)
- **Performance:** Startup < 500ms, memory < 100MB base, 60fps UI

### Non-Objectives (current phase)

- Replace Go backend (remains as API)
- Replace Angular PWA frontend (remains as web channel)
- Full implementation — only design, PoC, and stack decision

---

## 2. Context and Previous Decisions

### Current Stack

| Layer | Technology | Status |
|-------|------------|--------|
| Backend API | Go (Clean Architecture + DDD) | ✅ Producing |
| Frontend Web/PWA | Angular 18 + Signals + TanStack Router/Query | ✅ In development |
| Design Tokens | CSS Variables + Tailwind 4 | ✅ Configured |
| Auth | Keycloak (OIDC) | ✅ Integrated |
| Database | PostgreSQL 16 + TimescaleDB | ✅ Schema defined |

### Identified Gap

- PWA limitations: hardware access (Bluetooth OBD-II, GPS background), native push notifications, robust offline storage, performance on older devices
- Capacitor (current wrapper proposal) adds WebView overhead and doesn't solve deep native access
- **Rust + Tauri** solves: small native binary, OS API access, system WebView (WebView2 on Windows, WebKit on macOS/Linux/Android, WKWebView on iOS)

---

## 3. Proposed Architecture

### 3.1 Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                      RUTAPULSO ECOSYSTEM                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐         │
│  │   WEB PWA   │    │  DESKTOP    │    │   MOBILE    │         │
│  │  (Angular)  │    │  (Tauri)    │    │  (Tauri)    │         │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘         │
│         │                  │                  │                 │
│         └──────────────────┼──────────────────┘                 │
│                            ▼                                    │
│              ┌─────────────────────────┐                        │
│              │   SHARED CORE (Rust)    │                        │
│              │  ┌───────────────────┐  │                        │
│              │  │ Business Logic    │  │  ← Domain models,      │
│              │  │ (port from Go)    │  │     validation, rules  │
│              │  ├───────────────────┤  │                        │
│              │  │ Offline Sync      │  │  ← CRDT/Event sourcing │
│              │  │ Engine            │  │     for offline-first  │
│              │  ├───────────────────┤  │                        │
│              │  │ Crypto/Storage    │  │  ← SQLCipher, Keychain │
│              │  │ (secure)          │  │     / Keystore         │
│              │  ├───────────────────┤  │                        │
│              │  │ Hardware Bridge   │  │  ← Bluetooth OBD-II,   │
│              │  │ (platform)        │  │     GPS, Sensors       │
│              │  └───────────────────┘  │                        │
│              └───────────┬─────────────┘                        │
│                          │                                       │
│         ┌────────────────┼────────────────┐                     │
│         ▼                ▼                ▼                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │   GO API    │  │  KEYCLOAK   │  │  NATS/      │             │
│  │  (Backend)  │  │   (Auth)    │  │  TIMESCALE  │             │
│  └─────────────┘  └─────────────┘  └─────────────┘             │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 3.2 Sharing Layers

| Layer | Shared | Technology | Synchronization |
|-------|--------|------------|-----------------|
| **Domain Models** | ✅ Yes | Rust structs + serde | Codegen from Go sqlc / OpenAPI |
| **Validations** | ✅ Yes | Rust (validator crate) | Shared tests |
| **Business Rules** | ✅ Partial | Rust (critical port) | Property-based tests |
| **Offline Engine** | ✅ Yes | Rust (automerge/CRDT) | Desktop/Mobile only |
| **Crypto/Storage** | ✅ Yes | Rust (sqlcipher, keyring) | Desktop/Mobile only |
| **Hardware Bridge** | ❌ No | Rust (platform-specific) | Mobile only (Bluetooth) |
| **UI** | ❌ No | Angular (Web) / Tauri (Desktop/Mobile) | Design tokens shared |

---

## 4. Detailed Technology Stack

### 4.1 Desktop/Mobile: Tauri 2.x

| Component | Choice | Justification |
|-----------|--------|---------------|
| **Framework** | Tauri 2.x | Rust backend + system WebView, ~3-5MB binaries |
| **Frontend** | Angular 18 (existing) | Reuses components, TanStack Router/Query |
| **WebView** | WebView2 (Win), WebKit (Linux/macOS/Android), WKWebView (iOS) | Native, no bundled Chromium |
| **IPC** | Tauri commands + Events | Type-safe via `tauri-plugin-specta` |
| **Plugins** | `tauri-plugin-sql` (SQLCipher), `tauri-plugin-http`, `tauri-plugin-notification`, `tauri-plugin-bluetooth` (custom) | Mature ecosystem |
| **Mobile** | Tauri Mobile (iOS/Android) | Stable beta, same codebase |

### 4.2 Rust Core (Shared)

| Crate | Purpose | Status |
|-------|---------|--------|
| `rutapulso-core` | Domain models, validations, business rules | 📋 Design |
| `rutapulso-offline` | Sync engine (CRDT/event sourcing), SQLite + SQLCipher | 📋 Design |
| `rutapulso-crypto` | Key management (Keychain/Keystore), encryption | 📋 Design |
| `rutapulso-hardware` | Bluetooth OBD-II, GPS, sensors (platform-specific) | 📋 Design |
| `rutapulso-tauri` | Tauri commands, state management, IPC | 📋 Design |

### 4.3 Codegen / Go ↔ Rust Sync

```
Go (sqlc)          →  OpenAPI/JSON Schema  →  Rust (schemars + serde)
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│ sqlc.yaml   │ ──────► │ openapi.json │ ──────► │ types.rs    │
│ models/     │         │ (source of   │         │ validators  │
│ queries/    │         │  truth)      │         │ tests       │
└─────────────┘         └──────────────┘         └─────────────┘
```

---

## 5. Implementation Strategy (Phases)

### Phase 0: Foundation (Current - Pre-Approved) 📍 WE ARE HERE

- [ ] Document architecture (this doc)
- [ ] PoC: Tauri + Angular + basic IPC
- [ ] PoC: Codegen Go → Rust (fleet models)
- [ ] PoC: SQLCipher + offline read/write
- [ ] Decision: Tauri Mobile vs alternatives (see §6)
- [ ] Effort estimation and risks

**Deliverable:** `docs/RUST_DESKTOP_MOBILE.md` v0.1.0 + separate PoC repo

### Phase 1: Shared Core (M1-M2)

- [ ] `rutapulso-core`: Domain models (Vehicle, Driver, Maintenance, Telemetry)
- [ ] Validations ported from Go (shared property tests)
- [ ] Codegen pipeline CI: Go sqlc → OpenAPI → Rust types
- [ ] `rutapulso-crypto`: Keychain/Keystore abstraction, AES-256-GCM

### Phase 2: Offline Engine (M2-M3)

- [ ] `rutapulso-offline`: SQLite + SQLCipher local
- [ ] Local event sourcing + CRDT sync (automerge-rs or custom)
- [ ] Conflict resolution: last-writer-wins + semantic merge for domain
- [ ] Background sync with exponential retry + NATS JetStream

### Phase 3: Tauri Desktop (M3-M4)

- [ ] Tauri 2 + Angular 18 integration
- [ ] Tauri commands for core + offline + crypto
- [ ] System tray, auto-updater (tauri-updater), deep links
- [ ] Code signing (Windows: signtool, macOS: codesign/notarize, Linux: AppImage)

### Phase 4: Tauri Mobile (M4-M5)

- [ ] iOS: WKWebView + Keychain + Bluetooth (CoreBluetooth)
- [ ] Android: WebKit + Keystore + Bluetooth (GATT)
- [ ] Push notifications (APNs/FCM via Tauri plugin)
- [ ] Background tasks (BGTaskScheduler / WorkManager)

### Phase 5: Hardware Bridge (M5-M6)

- [ ] Bluetooth OBD-II (ELM327, J1939, RP1210)
- [ ] GPS background tracking (geofences, trip detection)
- [ ] Sensor fusion (accelerometer for driving score)

### Phase 6: Polish & Release (M6+)

- [ ] Native telemetry (OpenTelemetry Rust → Grafana)
- [ ] Crash reporting (Sentry Rust)
- [ ] A/B testing framework
- [ ] App Store / Microsoft Store / Flathub / Snapcraft publishing

---

## 6. Alternatives Analysis (For Decision)

| Option | Desktop | Mobile | Code Sharing | Effort | Risk | Verdict |
|--------|---------|--------|--------------|--------|------|---------|
| **Tauri 2 (Rust + Angular)** | ✅ Native | ✅ Beta | ✅ High (Angular + Rust core) | Medium | Low | 🟢 **Recommended** |
| Tauri 2 (Rust + Leptos/Dioxus) | ✅ Native | ✅ Beta | ✅ Total (all Rust) | High | Medium | 🟡 Only if UI rewrite |
| Flutter (Dart) | ✅ | ✅ | ❌ Rewrite UI | High | Medium | 🔴 Not aligned with stack |
| React Native (TS) | ❌ (macOS only) | ✅ | ⚠️ Partial (JS bridge) | Medium | High | 🔴 No real desktop |
| Electron + Capacitor | ✅ | ✅ | ✅ Angular | Low | High (size, perf) | 🟡 Fallback |
| Kotlin Multiplatform + Compose | ✅ | ✅ | ⚠️ Logic only | Very High | High | 🔴 Learning curve |

### Decision Criteria

1. **Angular reuse:** Tauri uses WebView → Angular components work unchanged
2. **Rust Core:** Offline logic, crypto, hardware in native Rust
3. **Binary size:** Tauri ~5MB vs Electron ~80MB vs Flutter ~15MB
4. **Performance:** OS WebView (no Chromium bundle)
5. **Rust ecosystem:** sqlcipher, automerge, bluetooth, crypto mature
6. **Mobile readiness:** Tauri Mobile in stable beta (v2.0.0-rc)

---

## 7. Proposed Project Structure

```
rutapulso/
├── apps/
│   ├── frontend/                 # Angular PWA (existing)
│   ├── backend-go/               # Go API (existing)
│   ├── backend-ts/               # TS BFF (existing)
│   ├── desktop/                  # 🆕 Tauri Desktop App
│   │   ├── src/
│   │   │   ├── tauri/            # Tauri config, main.rs
│   │   │   ├── angular/          # Angular app (symlink to apps/frontend)
│   │   │   └── rust/             # Rust sidecar commands
│   │   ├── Cargo.toml
│   │   ├── tauri.conf.json
│   │   └── build.rs
│   └── mobile/                   # 🆕 Tauri Mobile App (shared with desktop)
│       ├── ios/                  # Xcode project (generated)
│       ├── android/              # Gradle project (generated)
│       └── (shares src/ with desktop)
├── crates/                       # 🆕 Rust Workspace (shared core)
│   ├── rutapulso-core/           # Domain models, validations
│   ├── rutapulso-offline/        # Offline engine, sync
│   ├── rutapulso-crypto/         # Crypto, secure storage
│   ├── rutapulso-hardware/       # Bluetooth, GPS, sensors
│   └── rutapulso-tauri/          # Tauri commands, state
├── packages/
│   ├── design-tokens/            # Shared (existing)
│   ├── ui/                       # Angular components (existing)
│   └── types/                    # TypeScript types (existing)
├── tools/
│   └── codegen/                  # 🆕 Go → OpenAPI → Rust pipeline
└── docs/
    ├── RUST_DESKTOP_MOBILE.md    # This document
    └── ARCHITECTURE.md           # Update with Rust layer
```

---

## 8. Versioning and Governance

### Semantic Versioning per Crate

| Crate | Versioning | Policy |
|-------|------------|--------|
| `rutapulso-core` | `0.y.z` (pre-1.0) | Breaking changes in minor until 1.0 |
| `rutapulso-offline` | `0.y.z` | Sync protocol changes = minor |
| `rutapulso-crypto` | `0.y.z` | Algorithm changes = minor |
| `rutapulso-hardware` | `0.y.z` | Platform-specific, version per platform |
| `rutapulso-tauri` | `0.y.z` | Tauri API changes = patch/minor |
| **Desktop/Mobile App** | `v0.y.z` | Aligned with main release train |

### Release Train

```
main (dev) ──► dev releases (weekly) ──► staging (RC) ──► main (monthly)
     │                                        │
     ▼                                        ▼
Tauri Desktop/Mobile                    Tauri Desktop/Mobile
built from same commit                  signed & notarized
```

### Quality Gates (Rust)

```yaml
# .github/workflows/rust-ci.yml (to be created)
- cargo fmt --check
- cargo clippy -D warnings
- cargo test --workspace
- cargo audit (security)
- cargo deny check (licenses, bans)
- cargo tarpaulin (coverage > 80% core)
- tauri build (smoke test)
```

---

## 9. Risks and Mitigations

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| Tauri Mobile not stable in time | Medium | High | Fallback: Capacitor + Rust WASM for core |
| Codegen Go→Rust breaks | Medium | Medium | Contract tests in CI, version OpenAPI |
| Bluetooth OBD-II fragmented | High | Medium | Abstract drivers, test ELM327 + J1939 early |
| Mobile binary size > 50MB | Low | Medium | `cargo bloat`, LTO, strip, dynamic linking where possible |
| iOS/Android code signing complex | Medium | High | Fastlane + Tauri CLI automation, document early |
| Team lacks Rust experience | Medium | High | Training, pair programming, hire 1 senior Rust |

---

## 10. Immediate Next Steps

1. **Create separate PoC repo** (`rutapulso-tauri-poc`) to avoid polluting main
2. **PoC 1:** Tauri 2 + Angular 18 + `greet` command + type-safe IPC (`specta`)
3. **PoC 2:** Codegen `apps/backend-go/internal/fleet/domain` → Rust structs + validators
4. **PoC 3:** SQLCipher + `rusqlite` + basic offline query
5. **PoC 4:** Tauri Mobile build iOS + Android (hello world)
6. **Decision meeting** (week 2): Go/No-Go for Phase 1

---

## 11. References

- [Tauri 2 Documentation](https://tauri.app/v2/)
- [Tauri Mobile Guide](https://tauri.app/v2/guides/mobile/)
- [tauri-plugin-specta](https://github.com/tauri-apps/plugins-workspace/tree/v2/plugins/specta) — Type-safe IPC
- [automerge-rs](https://github.com/automerge/automerge-rs) — CRDT for offline sync
- [sqlcipher-rs](https://github.com/rusqlite/rusqlite/tree/master/sqlcipher) — Encrypted SQLite
- [keyring-rs](https://github.com/hwchen/keyring-rs) — Keychain/Keystore/Credential Manager abstraction
- [btleplug](https://github.com/deviceplug/btleplug) — Cross-platform Bluetooth LE

---

## 12. Changelog

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 0.1.0-draft | 2026-01-16 | Initial creation, architecture, phases, stack, risks | RUTAPULSO Team |

---

> **Note:** This document is in **pre-approved** phase. Does not commit to implementation until formal approval and resource assignment. Serves as technical basis for discussion and decision.