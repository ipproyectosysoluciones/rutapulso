import { Injectable, signal, computed, effect } from "@angular/core";

export type ToastType = "success" | "warning" | "error" | "info";

export interface Toast {
  id: string;
  type: ToastType;
  title?: string;
  message?: string;
  duration?: number; // ms, 0 = no auto-dismiss
  progress: number; // 100 to 0
  createdAt: number;
}

interface ToastOptions {
  type: ToastType;
  title?: string;
  message?: string;
  duration?: number;
}

@Injectable({
  providedIn: "root",
})
export class ToasterService {
  private _toasts = signal<Toast[]>([]);

  readonly toasts = this._toasts.asReadonly();

  // Default durations by type
  private readonly defaultDurations: Record<ToastType, number> = {
    success: 4000,
    warning: 6000,
    error: 8000,
    info: 5000,
  };

  show(options: ToastOptions): string {
    const id = this.generateId();
    const duration = options.duration ?? this.defaultDurations[options.type];

    const toast: Toast = {
      id,
      type: options.type,
      title: options.title,
      message: options.message,
      duration,
      progress: 100,
      createdAt: Date.now(),
    };

    this._toasts.update((toasts) => [...toasts, toast]);

    // Start progress animation
    if (duration > 0) {
      this.animateProgress(id, duration);
    }

    return id;
  }

  success(title?: string, message?: string, duration?: number): string {
    return this.show({ type: "success", title, message, duration });
  }

  warning(title?: string, message?: string, duration?: number): string {
    return this.show({ type: "warning", title, message, duration });
  }

  error(title?: string, message?: string, duration?: number): string {
    return this.show({ type: "error", title, message, duration });
  }

  info(title?: string, message?: string, duration?: number): string {
    return this.show({ type: "info", title, message, duration });
  }

  remove(id: string): void {
    this._toasts.update((toasts) => toasts.filter((t) => t.id !== id));
  }

  clear(): void {
    this._toasts.set([]);
  }

  private animateProgress(id: string, duration: number): void {
    const startTime = Date.now();
    const interval = 50; // Update every 50ms

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.max(0, 100 - (elapsed / duration) * 100);

      this._toasts.update((toasts) =>
        toasts.map((t) => (t.id === id ? { ...t, progress } : t)),
      );

      if (progress > 0) {
        setTimeout(animate, interval);
      } else {
        this.remove(id);
      }
    };

    setTimeout(animate, interval);
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }
}
