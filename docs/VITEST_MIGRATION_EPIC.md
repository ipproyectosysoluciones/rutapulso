# Epic: Frontend Tests Migration to Vitest

**Status**: Executed on `epic/frontend-tests-vitest` — migration complete, 32 tests GREEN, ready for review/merge  
**Branch**: `epic/frontend-tests-vitest` (from `dev` @ `be81c26`)  
**Priority**: Medium (unblocks CI `frontend-test` job)

---

## Current State

### What Works (CI Core Pipeline GREEN)
- Backend Go: Tests + Lint + Build ✅
- Frontend TypeScript: Lint + TypeCheck + Build ✅  
- design-tokens: Lint (tsc --noEmit) ✅
- pnpm 12.31.0 + lockfile ✅
- Angular 18.2.14 aligned ✅
- CI Core: Quality Gates, CodeQL, PR Validation ✅

### What's Blocked
- ~~**Frontend Tests (Karma)**: Discovers 0 tests~~ — resolved: Karma replaced by Vitest on `epic/frontend-tests-vitest`
- ~~**Vitest Migration**: Angular zone.js + ProxyZone integration incomplete~~ — resolved: see "Epic Execution" below

---

## Work Done on Vitest Migration

### Files Created/Modified

| File | Purpose | Status |
|------|---------|--------|
| `apps/frontend/vitest.config.mjs` | ESM config with jsdom, single thread | ✅ Created |
| `apps/frontend/src/test-init.ts` | Global test init with ProxyZone + test/beforeEach override | ✅ Created |
| `apps/frontend/src/vitest-environment-angular.ts` | Custom Vitest environment for Angular | ✅ Created |
| `apps/frontend/src/setup-tests.ts` | Per-test-file setup | ✅ Created |
| `apps/frontend/package.json` | `"type": "module"`, scripts updated | ✅ Updated |
| `apps/frontend/angular.json` | Removed test architect (karma) | ✅ Updated |

### Key Technical Challenges

1. **Zone.js + ESM**: `Zone.ProxyZoneSpec` not available on `Zone` default export in ESM
   - Works: `global.Zone.ProxyZoneSpec` or `import 'zone.js/testing'; Zone.ProxyZoneSpec`
   - Requires: `import 'zone.js/testing'` before using

2. **ProxyZone Activation**: Angular needs `ProxyZoneSpec` loaded for `fakeAsync`, `TestBed`, etc.
   - `Zone.ProxyZoneSpec.isLoaded()` returns `false` unless a ProxyZone is currently running
   - Must fork ProxyZone AND run test code inside it

3. **Vitest Global Override**: Need to wrap `test` and `beforeEach` in ProxyZone
   - Save original functions BEFORE importing vitest globals
   - Override `globalThis.test` and `globalThis.beforeEach`

4. **Custom Environment**: `environment: './src/vitest-environment-angular.ts'` 
   - Runs once per test run, good for `TestBed.initTestEnvironment()`

---

## Working Pattern (for resume)

```typescript
// src/test-init.ts - MUST be first import in every test file
import 'zone.js';
import 'zone.js/testing';
import { getTestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';

getTestBed().initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());

// Create shared ProxyZone
const proxyZoneSpec = new global.Zone.ProxyZoneSpec();
const sharedProxyZone = global.Zone.current.fork(proxyZoneSpec);

// Save originals BEFORE vitest globals load
const originalTest = globalThis.test;
const originalBeforeEach = globalThis.beforeEach;

// Override to run in ProxyZone
globalThis.test = function(name, fn) {
  return originalTest(name, () => sharedProxyZone.run(fn));
};
globalThis.beforeEach = function(fn) {
  return originalBeforeEach(() => sharedProxyZone.run(fn));
};
```

```typescript
// test file - MUST import test-init FIRST
import './test-init';
import { test, expect } from 'vitest';
import { TestBed } from '@angular/core/testing';

test('works', () => {
  // Zone.current === 'ProxyZone'
  // Zone.ProxyZoneSpec.isLoaded() === true
});
```

---

## Epic Execution (epic/frontend-tests-vitest)

Milestones: branch created → migration state repaired → 1 test passing (RED→GREEN) → coverage expanded to 32 tests.

### Corrections applied to the original Working Pattern

1. **Override order**: `@angular/core/testing` registers its cleanup hooks via `globalThis.beforeEach`/`globalThis.afterEach` at module load, and those hooks assert ProxyZone presence. The global wrappers (test, beforeEach **and afterEach**) must be installed BEFORE `@angular/core/testing` is evaluated — done with dynamic `await import()` inside `test-init.ts`.
2. **Globals, not ESM imports**: specs must use the global `test`/`beforeEach`/`describe` (vitest `globals: true`). `import { test } from 'vitest'` binds the original function and bypasses the ProxyZone wrappers.
3. **Custom environment removed**: the custom environment's module graph is isolated from test files (its `initTestEnvironment` never reached them) and it provided no DOM. Replaced with built-in `environment: 'jsdom'`.
4. **CI was already wired**: `.github/workflows/ci.yml` `frontend-test` already runs `pnpm test:ci` (= `vitest run --coverage`); no workflow change needed. Coverage output was realigned to `apps/frontend/coverage/lcov.info` (the path the job uploads) — commit `462410e`.

### Key finding: signal inputs need JIT registration in specs

TestBed compiles components with Angular's **JIT** compiler, which only registers signal inputs declared via field decorators (`@angular/compiler`: "For JIT, decorators are used to declare signal inputs"). The components' bare `x = input(...)` fields are AOT-only discoveries, so the compiled def had `inputs: []` and `componentRef.setInput()` was a silent no-op (and in Angular 18.2 InputSignals are read-only callable functions — `instance.input.set()` throws by design).

**Fix pattern (test-only)**: at spec module scope, before the first `ɵcmp` access, register the metadata:

```typescript
import { Input } from '@angular/core';
for (const field of ['variant', 'size', /* ...all signal inputs... */]) {
  Input({ isSignal: true } as any)(MyComponent.prototype, field);
}
```

The AOT application build is unaffected. Revisit if Angular is upgraded past 18 (AOT test compilation may obsolete this).

### Verification (all re-run by the parent, not self-reported)

- `pnpm test`: 6 files, **32 tests passing**
- `pnpm test:ci`: 32 passing + `apps/frontend/coverage/lcov.info` produced (matches CI upload path)
- `pnpm lint` (tsc --noEmit): exit 0
- `pnpm typecheck` (tsconfig.app.json): exit 0
- `pnpm build` (production): exit 0

### Commits on the epic branch

- `2f0f6cb` chore(frontend): untrack Angular build cache and fix gitignore pattern
- `ab340db` test(frontend): migrate unit tests from Karma to Vitest
- `8569e31` test(frontend): expand coverage for UI components and toaster
- `35c33dd` fix(frontend): resolve vitest globals types for spec files
- `462410e` fix(frontend): align vitest coverage output with CI upload path

## Next Steps for Resume

1. ~~Create feature branch~~ — done: `epic/frontend-tests-vitest`
2. ~~Use existing files as base~~ — done (leftovers removed: `custom-test-environment.ts`, `global-setup.ts`, `test-zone-helper.ts`, duplicate `vitest.config.ts`, broken custom environment)
3. ~~Fix test-init.ts~~ — done (see corrections above)
4. ~~Add more test files~~ — done: app, button, badge, card, toaster service + component (32 tests)
5. ~~Update CI~~ — already wired to `pnpm test:ci`; coverage path fixed
6. **Remaining**: merge decision (user), further coverage (e.g. `InputComponent` CVA, auth guards, `AuthService`), and optionally evaluating AOT test compilation to retire the JIT `@Input` registration workaround.

---

## Resources

- Angular Testing Guide: https://angular.io/guide/testing
- Zone.js Testing: https://github.com/angular/zone.js/tree/main/packages/zone-testing
- Vitest Angular: https://github.com/vitest-dev/vitest/tree/main/examples/angular
- ProxyZoneSpec: https://github.com/angular/zone.js/blob/main/packages/zone-testing/src/proxy_zone_spec.ts

---

## Commit Reference

All Vitest migration work is in `dev` branch:
- `vitest.config.mjs` - ESM config
- `src/test-init.ts` - Global test initialization
- `src/vitest-environment-angular.ts` - Custom environment
- `src/setup-tests.ts` - Per-file setup
- `package.json` - `"type": "module"` + vitest scripts

**Ready to resume when epic is prioritized.**
