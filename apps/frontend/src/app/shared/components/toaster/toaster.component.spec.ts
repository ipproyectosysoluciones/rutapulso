// MUST be the first import: initializes zone.js, the shared ProxyZone and
// the Angular TestBed (docs/VITEST_MIGRATION_EPIC.md "Working Pattern").
import "../../../../test-init";
import { expect } from "vitest";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ToasterComponent } from "./toaster.component";
import { ToasterService } from "./toaster.service";

describe("ToasterComponent", () => {
  let fixture: ComponentFixture<ToasterComponent>;
  let service: ToasterService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ToasterComponent],
    });
    fixture = TestBed.createComponent(ToasterComponent);
    service = TestBed.inject(ToasterService);
    fixture.detectChanges();
  });

  test("renders an empty notifications region", () => {
    const region = fixture.nativeElement.querySelector('[role="region"]');
    expect(region).toBeTruthy();
    expect(
      fixture.nativeElement.querySelectorAll('[role="alert"]').length,
    ).toBe(0);
  });

  test("shows a toast when the service emits one", () => {
    service.success("Guardado", "Los cambios se guardaron", 0);
    fixture.detectChanges();

    const alerts = fixture.nativeElement.querySelectorAll('[role="alert"]');
    expect(alerts.length).toBe(1);
    expect(alerts[0].textContent).toContain("Guardado");
    expect(alerts[0].textContent).toContain("Los cambios se guardaron");
  });

  test("close button removes the toast", () => {
    service.info("Info", "Mensaje informativo", 0);
    fixture.detectChanges();

    const closeButton = fixture.nativeElement.querySelector(
      'button[aria-label="Cerrar notificación"]',
    );
    expect(closeButton).toBeTruthy();

    closeButton.click();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll('[role="alert"]').length,
    ).toBe(0);
  });
});
