# Epic: Frontend Tests Migration to Vitest

**Status**: Documented - Ready to resume  
**Branch**: `dev` (commit `be81c26`)  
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
- **Frontend Tests (Karma)**: Discovers 0 tests (builder issue with `@angular-devkit/build-angular:karma` 18.2.21)
- **Vitest Migration**: Angular zone.js + ProxyZone integration incomplete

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

## Next Steps for Resume

1. **Create feature branch**: `git checkout -b epic/frontend-tests-vitest`
2. **Use existing files** as base (don't start from scratch)
3. **Fix test-init.ts** - ensure global override happens before vitest loads
5. **Add more test files** progressively
6. **Update CI** (`.github/workflows/ci.yml`) to use `pnpm test:ci` instead of `ng test`
6. **Target**: 1 test passing → expand coverage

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
