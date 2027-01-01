// MUST be the first import: initializes zone.js, the shared ProxyZone and
// the Angular TestBed (docs/VITEST_MIGRATION_EPIC.md "Working Pattern").
import "../../../../../test-init";
import { expect } from "vitest";
import { Input } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { CardComponent } from "./card.component";

// Angular's JIT compiler — which TestBed uses under Vitest, unlike the AOT
// application build — only recognizes signal inputs declared via field
// decorators (@angular/compiler: "For JIT, decorators are used to declare
// signal inputs"). The component's undecorated `x = input(...)` class fields
// are therefore invisible to JIT: the compiled definition has no inputs and
// `componentRef.setInput()` silently does nothing. Applying @Input metadata
// with the internal `isSignal` flag before the def compiles (first `ɵcmp`
// access, i.e. TestBed.createComponent) restores the real input pipeline.
// Test-only: has no effect on the AOT application build.
for (const field of ["header", "footer", "variant", "padding", "hover"]) {
  Input({ isSignal: true } as any)(CardComponent.prototype, field);
}

describe("CardComponent", () => {
  let fixture: ComponentFixture<CardComponent>;
  let article: HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CardComponent],
    });
    fixture = TestBed.createComponent(CardComponent);
    fixture.detectChanges();
    article = fixture.nativeElement.querySelector("article");
  });

  test("should create the card", () => {
    expect(fixture.componentInstance).toBeTruthy();
    expect(article).toBeTruthy();
  });

  test("applies the elevated variant classes by default", () => {
    expect(article.className).toContain("shadow-sm");
  });

  test("applies a thicker border for the outlined variant", () => {
    fixture.componentRef.setInput("variant", "outlined");
    fixture.detectChanges();

    expect(article.className).toContain("border-2");
  });

  test("marks itself interactive for the interactive variant", () => {
    fixture.componentRef.setInput("variant", "interactive");
    fixture.detectChanges();

    expect(article.getAttribute("data-interactive")).toBe("true");
    expect(article.className).toContain("cursor-pointer");
  });

  test("renders the header when provided", () => {
    fixture.componentRef.setInput("header", "Panel de control");
    fixture.detectChanges();

    const heading = article.querySelector("h3");
    expect(heading).toBeTruthy();
    expect(heading?.textContent).toContain("Panel de control");
  });

  test("renders the footer when provided", () => {
    fixture.componentRef.setInput("footer", "Acciones");
    fixture.detectChanges();

    expect(article.querySelector("footer")).toBeTruthy();
  });
});
