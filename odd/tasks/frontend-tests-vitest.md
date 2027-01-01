# Feature: frontend-tests-vitest

Migrate frontend tests from Karma (broken, discovers 0 tests) to Vitest with Angular 18 ProxyZone integration.
Epic documented in `docs/VITEST_MIGRATION_EPIC.md`; each epic runs separately, honoring its rules.
Base: `dev` branch; uncommitted migration work carried into `epic/frontend-tests-vitest`.

## Specs

- S1: "git checkout -b epic/frontend-tests-vitest" — epic branch created from `dev`.
- S2: "Usar src/test-init.ts como base (override global test/beforeEach en ProxyZone)" — test wiring follows the Working Pattern in `docs/VITEST_MIGRATION_EPIC.md`: `test-init.ts` imported first, global `test`/`beforeEach` overridden to run inside a shared ProxyZone.
- S3: "Ejecutar: pnpm test" — `pnpm test` (apps/frontend, `vitest run`) is the test command.
- S4: "Target: 1 test pasando → expandir cobertura" — first milestone is one passing test; then coverage expands with tests for existing components/services.
- S5: "documentado en docs/VITEST_MIGRATION_EPIC.md,, cada epic por separado cumpliendo las reglas y directrices de la documentación" — follow the epic doc's rules and file inventory; no scope beyond this epic.

## Tasks

- T1 (S1): Create branch `epic/frontend-tests-vitest` from `dev`. Route: inline. Commit: n/a (branch only).
- T2 (S5): Repair migration state: fix `angular.json` (stray "Removed test architect" line breaks JSON), remove unreferenced leftover files (`custom-test-environment.ts`, `global-setup.ts`, `test-zone-helper.ts`, duplicate `vitest.config.ts`, broken `vitest-environment-angular.ts`) per the epic doc file inventory. Route: inline. Commit: 2f0f6cb (cache/gitignore) + ab340db.
- T3 (S2, S3, S4): Wire `test-init.ts` + spec files per the epic doc Working Pattern; get one test passing via `pnpm test` (RED → GREEN). Route: inline. Commit: ab340db. Evidence: RED "Need to call TestBed.initTestEnvironment() first" + "Expected to be running in 'ProxyZone'" → GREEN 1/1, lint + typecheck clean.
- T4 (S4): Expand coverage: add tests for existing frontend components/services. Route: delegated to gentle-ai-worker (context backstop) after signal-input breakage surfaced; parent verified with own commands. Commit: 8569e31 (specs), 35c33dd (vitest globals types fix), 462410e (coverage path aligned with CI).
- T5 (S4): Close: full frontend verification GREEN (`pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`), update epic doc status. Route: inline. Evidence: test 32/32, test:ci 32/32 + lcov at apps/frontend/coverage/, lint exit 0, typecheck exit 0, build exit 0 (job-2). Commit: docs commit closing the epic.

## Log

- L1 (user, original request): "Iniciamos la siguiente epic de test:

git checkout -b epic/frontend-tests-vitest
# Usar src/test-init.ts como base (override global test/beforeEach en ProxyZone)
# Ejecutar: pnpm test
# Target: 1 test pasando → expandir cobertura

documentado en docs/VITEST_MIGRATION_EPIC.md,, cada epic por separado cumpliendo las reglas y directrices de la documentación"
- L2 (evidence, T3): Working Pattern needed three corrections, each from observed failures: (1) `@angular/core/testing` registers cleanup hooks via `globalThis.beforeEach/afterEach` at module load, so the global wrappers must be installed BEFORE it is imported (dynamic `await import`), and `afterEach` must be wrapped too; (2) specs must use the wrapped globals, not `import { test } from 'vitest'` (ESM bindings bypass `globalThis` overrides); (3) the custom environment's module graph is isolated from test files, so its `initTestEnvironment` never reached them and it provided no DOM — replaced with built-in `environment: 'jsdom'`. ProxyZone mechanism verified standalone in node before wiring.
- L3 (evidence, T4): Coverage specs written for button, badge, card, toaster.service, toaster.component (32 tests total). 19 pass; 13 fail in button/badge/card with a single root symptom: signal input writes never apply — `componentInstance.variant.set()` throws ".set is not a function" and `componentRef.setInput()` is a silent no-op, while templates read signals fine (defaults render). @angular/core resolves to 18.2.14. Prime suspect: `deps.optimizer.client.enabled: true` in vitest.config.mjs. Also observed: vitest alias `@rutapulso/frontend/*` does not resolve in specs (self-referencing package import vs optimizer) — specs use relative test-init paths per the epic doc pattern. Diagnostic probe src/app/probe.spec.ts console output was suppressed by the runner; worker must write diagnostics to a file. Delegated diagnosis+fix to gentle-ai-worker task myd5qptt-1-p9q3 (surfaces: apps/frontend/src/app/**/*.spec.ts, apps/frontend/vitest.config.mjs).- L4 (evidence, T4 root cause, worker-confirmed + parent-verified): TestBed compiles components with Angular's JIT compiler, which only registers signal inputs declared via field decorators (`@angular/compiler`: "For JIT, decorators are used to declare signal inputs"); bare `x = input(...)` fields are AOT-only discoveries. Pre-fix evidence: compiled def `inputs: []`, `tNode.inputs = null`, `setInput` silent no-op; in Angular 18.2 InputSignals are read-only callable functions without `.set` by design (`createInputSignal`), so the instance `.set` TypeError was expected behavior, not corruption. Fix: specs register `@Input({isSignal: true})` metadata on the component prototype at module scope before first `ɵcmp` access — test-only, AOT build unaffected. Ruled out with evidence: dep optimizer (cache holds no pre-bundled deps; suite passes with it enabled), duplicate @angular/core (single resolved path), esbuild transform (signals genuine). Post-fix: 32/32 tests, lint/typecheck/build exit 0 (parent re-ran all).
- L4 (evidence, T4 root cause, worker-confirmed + parent-verified): TestBed compiles components with Angular's JIT compiler, which only registers signal inputs declared via field decorators (`@angular/compiler`: "For JIT, decorators are used to declare signal inputs"); bare `x = input(...)` fields are AOT-only discoveries. Pre-fix evidence: compiled def `inputs: []`, `tNode.inputs = null`, `setInput` silent no-op; in Angular 18.2 InputSignals are read-only callable functions without `.set` by design (`createInputSignal`), so the instance `.set` TypeError was expected behavior, not corruption. Fix: specs register `@Input({isSignal: true})` metadata on the component prototype at module scope before first `ɵcmp` access — test-only, AOT build unaffected. Ruled out with evidence: dep optimizer (cache holds no pre-bundled deps; suite passes with it enabled), duplicate @angular/core (single resolved path), esbuild transform (signals genuine). Post-fix: 32/32 tests, lint/typecheck/build exit 0 (parent re-ran all).
- L5 (delivery note): slice boundary — 638 authored changed lines across 5 commits on epic/frontend-tests-vitest since origin/dev (past the ~400-line slice; lockfile excluded). Delivery shape (single PR vs chained) is the user's decision at publish time; PRs per repo policy max ~400 lines → likely chained PRs or docs-referenced slices.
