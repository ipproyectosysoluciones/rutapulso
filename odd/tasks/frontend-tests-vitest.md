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
- T2 (S5): Repair migration state: fix `angular.json` (stray "Removed test architect" line breaks JSON), remove unreferenced leftover files (`custom-test-environment.ts`, `global-setup.ts`, `test-zone-helper.ts`) per the epic doc file inventory. Route: inline. Commit: pending.
- T3 (S2, S3, S4): Wire `test-init.ts` + spec files per the epic doc Working Pattern; get one test passing via `pnpm test` (RED → GREEN). Route: inline. Commit: pending.
- T4 (S4): Expand coverage: add tests for existing frontend components/services. Route: inline. Commit: pending.
- T5 (S4): Close: full frontend verification GREEN (`pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`), update epic doc status. Route: inline. Commit: pending.

## Log

- L1 (user, original request): "Iniciamos la siguiente epic de test:

git checkout -b epic/frontend-tests-vitest
# Usar src/test-init.ts como base (override global test/beforeEach en ProxyZone)
# Ejecutar: pnpm test
# Target: 1 test pasando → expandir cobertura

documentado en docs/VITEST_MIGRATION_EPIC.md,, cada epic por separado cumpliendo las reglas y directrices de la documentación"