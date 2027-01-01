// MUST be the first import: initializes zone.js, the shared ProxyZone and
// the Angular TestBed (docs/VITEST_MIGRATION_EPIC.md "Working Pattern").
import "../test-init";
import { expect } from "vitest";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { AppComponent } from "./app.component";

// NOTE: use the global test/beforeEach/describe (vitest `globals: true`);
// importing `test` from 'vitest' would bypass the ProxyZone wrappers that
// test-init.ts installs on the globals.
describe("AppComponent", () => {
  let fixture: ComponentFixture<AppComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppComponent],
    });
    fixture = TestBed.createComponent(AppComponent);
  });

  test("should create the app", () => {
    expect(fixture.componentInstance).toBeTruthy();
  });
});
