// MUST be the first import: initializes zone.js, the shared ProxyZone and
// the Angular TestBed (docs/VITEST_MIGRATION_EPIC.md "Working Pattern").
import "../../../../../test-init";
import { expect } from "vitest";
import { Input } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ButtonComponent } from "./button.component";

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
  "icon",
  "variant",
  "size",
  "type",
  "disabled",
  "loading",
  "fullWidth",
]) {
  Input({ isSignal: true } as any)(ButtonComponent.prototype, field);
}

describe("ButtonComponent", () => {
  let fixture: ComponentFixture<ButtonComponent>;
  let button: HTMLButtonElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ButtonComponent],
    });
    fixture = TestBed.createComponent(ButtonComponent);
    fixture.detectChanges();
    button = fixture.nativeElement.querySelector("button");
  });

  test("should create the button", () => {
    expect(fixture.componentInstance).toBeTruthy();
    expect(button).toBeTruthy();
  });

  test("applies the primary variant classes by default", () => {
    expect(button.className).toContain("bg-navy-950");
  });

  test("applies the selected variant and size classes", () => {
    fixture.componentRef.setInput("variant", "danger");
    fixture.componentRef.setInput("size", "lg");
    fixture.detectChanges();

    expect(button.className).toContain("bg-error-500");
    expect(button.className).toContain("px-6");
  });

  test("adds the full width class when fullWidth is set", () => {
    fixture.componentRef.setInput("fullWidth", true);
    fixture.detectChanges();

    expect(button.className).toContain("w-full");
  });

  test("emits clicked when clicked", () => {
    let clicks = 0;
    fixture.componentInstance.clicked.subscribe(() => clicks++);

    button.click();

    expect(clicks).toBe(1);
  });

  test("does not emit clicked and disables itself when disabled", () => {
    fixture.componentRef.setInput("disabled", true);
    fixture.detectChanges();

    let clicks = 0;
    fixture.componentInstance.clicked.subscribe(() => clicks++);
    button.click();

    expect(clicks).toBe(0);
    expect(button.disabled).toBe(true);
  });

  test("marks itself busy and blocks clicks while loading", () => {
    fixture.componentRef.setInput("loading", true);
    fixture.detectChanges();

    let clicks = 0;
    fixture.componentInstance.clicked.subscribe(() => clicks++);
    button.click();

    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.disabled).toBe(true);
    expect(clicks).toBe(0);
  });
});
