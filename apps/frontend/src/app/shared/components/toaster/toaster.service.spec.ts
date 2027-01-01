// MUST be the first import: initializes zone.js, the shared ProxyZone and
// the Angular TestBed (docs/VITEST_MIGRATION_EPIC.md "Working Pattern").
import "../../../../test-init";
import { describe, expect, test, beforeEach, afterEach, vi } from "vitest";
import { TestBed } from "@angular/core/testing";
import { ToasterService } from "./toaster.service";

describe("ToasterService", () => {
  let service: ToasterService;

  beforeEach(() => {
    // Fake timers keep the progress-animation intervals deterministic:
    // they never fire unless the test advances time explicitly.
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToasterService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test("starts with no toasts", () => {
    expect(service.toasts()).toEqual([]);
  });

  test("show adds a toast and returns its id", () => {
    const id = service.show({
      type: "success",
      title: "Listo",
      message: "Los cambios se guardaron",
      duration: 0,
    });

    expect(typeof id).toBe("string");
    const toasts = service.toasts();
    expect(toasts.length).toBe(1);
    expect(toasts[0].id).toBe(id);
    expect(toasts[0].type).toBe("success");
    expect(toasts[0].title).toBe("Listo");
    expect(toasts[0].message).toBe("Los cambios se guardaron");
    expect(toasts[0].progress).toBe(100);
  });

  test("applies the default duration when none is given", () => {
    service.show({ type: "warning", title: "Atención" });

    const toast = service.toasts()[0];
    expect(toast.type).toBe("warning");
    expect(toast.duration).toBe(6000);
  });

  test("success convenience method uses the success default duration", () => {
    service.success("Listo");

    const toast = service.toasts()[0];
    expect(toast.type).toBe("success");
    expect(toast.duration).toBe(4000);
  });

  test("error convenience method uses the error default duration", () => {
    service.error("Error");

    const toast = service.toasts()[0];
    expect(toast.type).toBe("error");
    expect(toast.duration).toBe(8000);
  });

  test("remove deletes only the toast with the given id", () => {
    const first = service.show({ type: "info", duration: 0 });
    const second = service.show({ type: "info", duration: 0 });

    service.remove(first);

    const toasts = service.toasts();
    expect(toasts.length).toBe(1);
    expect(toasts[0].id).toBe(second);
  });

  test("clear removes all toasts", () => {
    service.show({ type: "info", duration: 0 });
    service.show({ type: "info", duration: 0 });

    service.clear();

    expect(service.toasts()).toEqual([]);
  });

  test("auto-dismisses the toast once the duration elapses", () => {
    const id = service.success("Listo");
    expect(service.toasts().length).toBe(1);

    // The progress animation ticks every 50ms and removes the toast when
    // progress reaches 0 at the 4000ms default duration.
    vi.advanceTimersByTime(4100);

    expect(service.toasts().length).toBe(0);
    void id;
  });
});
