// Per-test-file setup (vitest `setupFiles`): ensures zone.js and its
// testing patches are loaded before the test module graph is evaluated.
//
// The shared ProxyZone, the Vitest global wrappers and the Angular TestBed
// initialization live in src/test-init.ts, which every spec file imports
// first (docs/VITEST_MIGRATION_EPIC.md "Working Pattern").
import "zone.js";
import "zone.js/testing";
