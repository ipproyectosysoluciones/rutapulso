// Test initialization — MUST be the first import in every test file.
//
// Sets up zone.js, the shared ProxyZone and the Angular TestBed, and runs
// every test and hook inside the ProxyZone so Angular's testing hooks
// (resetFakeAsyncZoneIfExists -> ProxyZoneSpec.assertPresent) work.
// See docs/VITEST_MIGRATION_EPIC.md "Working Pattern".
import "zone.js";
import "zone.js/testing";

const ZoneGlobal = (globalThis as any).Zone as {
  current: any;
  ProxyZoneSpec: new () => any;
};

// Shared ProxyZone for the whole test file: TestBed, fakeAsync and the
// Angular cleanup hooks require an active ProxyZone.
const proxyZoneSpec = new ZoneGlobal.ProxyZoneSpec();
const sharedProxyZone = ZoneGlobal.current.fork(proxyZoneSpec);

// Wrap the Vitest globals BEFORE @angular/core/testing is imported: at
// module load time Angular registers its cleanup hooks via
// globalThis.beforeEach / globalThis.afterEach, and those hooks must also
// run inside the ProxyZone. ESM import bindings are not affected by these
// overrides, so test files must use the global test/beforeEach (vitest
// `globals: true`), not `import { test } from 'vitest'`.
const g = globalThis as any;
const originalTest = g.test;
const originalBeforeEach = g.beforeEach;
const originalAfterEach = g.afterEach;

if (typeof originalTest === "function") {
  g.test = (name: string, fn: (...args: any[]) => any, ...rest: any[]) =>
    originalTest(
      name,
      (...args: any[]) => sharedProxyZone.run(() => fn(...args)),
      ...rest,
    );
}

if (typeof originalBeforeEach === "function") {
  g.beforeEach = (fn: (...args: any[]) => any, ...rest: any[]) =>
    originalBeforeEach(
      (...args: any[]) => sharedProxyZone.run(() => fn(...args)),
      ...rest,
    );
}

if (typeof originalAfterEach === "function") {
  g.afterEach = (fn: (...args: any[]) => any, ...rest: any[]) =>
    originalAfterEach(
      (...args: any[]) => sharedProxyZone.run(() => fn(...args)),
      ...rest,
    );
}

// Dynamic import AFTER the overrides: evaluating @angular/core/testing
// registers the cleanup hooks through the wrapped globals above.
const { getTestBed } = await import("@angular/core/testing");
const { BrowserDynamicTestingModule, platformBrowserDynamicTesting } =
  await import("@angular/platform-browser-dynamic/testing");

getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
);
