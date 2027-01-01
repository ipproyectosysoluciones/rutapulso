// MUST be the first import: initializes zone.js, the shared ProxyZone and
// the Angular TestBed (docs/VITEST_MIGRATION_EPIC.md "Working Pattern").
import "../../../../../test-init";
import { expect } from "vitest";
import { Input } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { BadgeComponent } from "./badge.component";

// Angular's JIT compiler — which TestBed uses under Vitest, unlike the AOT
// application build — only recognizes signal inputs declared via field
// decorators (@angular/compiler: "For JIT, decorators are used to declare
// signal inputs"). The component's undecorated `x = input(...)` class fields
// are therefore invisible to JIT: the compiled definition has no inputs and
// `componentRef.setInput()` silently does nothing. Applying @Input metadata
// with the internal `isSignal` flag before the def compiles (first `ɵcmp`
// access, i.e. TestBed.createComponent) restores the real input pipeline.
// Test-only: has no effect on the AOT application build.
for (const field of [
  "label",
  "count",
  "variant",
  "size",
  "style",
  "icon",
  "ariaLabel",
]) {
  Input({ isSignal: true } as any)(BadgeComponent.prototype, field);
}

describe("BadgeComponent", () => {
  let fixture: ComponentFixture<BadgeComponent>;
  let badge: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [BadgeComponent],
    });
    fixture = TestBed.createComponent(BadgeComponent);
    fixture.detectChanges();
    badge = fixture.nativeElement.querySelector("span");
  });

  test("should create the badge", () => {
    expect(fixture.componentInstance).toBeTruthy();
    expect(badge).toBeTruthy();
  });

  test("applies the default variant classes", () => {
    expect(badge.className).toContain("bg-navy-100");
  });

  test("applies the selected variant and style classes", () => {
    fixture.componentRef.setInput("variant", "success");
    fixture.componentRef.setInput("style", "solid");
    fixture.detectChanges();

    expect(badge.className).toContain("bg-success-50");
  });

  test("rounds the badge when the pill style is selected", () => {
    fixture.componentRef.setInput("style", "pill");
    fixture.detectChanges();

    expect(badge.className).toContain("rounded-full");
  });

  test("renders the label", () => {
    fixture.componentRef.setInput("label", "Activo");
    fixture.detectChanges();

    expect(badge.textContent).toContain("Activo");
  });

  test("renders the count when provided", () => {
    fixture.componentRef.setInput("count", 5);
    fixture.detectChanges();

    expect(badge.textContent).toContain("5");
  });

  test("renders the dot indicator for the dot style", () => {
    fixture.componentRef.setInput("style", "dot");
    fixture.detectChanges();

    const dot = badge.querySelector('span[aria-hidden="true"]');
    expect(dot).toBeTruthy();
    expect(dot?.className).toContain("bg-current");
  });
});
