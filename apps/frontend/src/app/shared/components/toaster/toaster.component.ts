import { Component, signal, computed, effect, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  LucideAngularModule,
  X,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
} from "lucide-angular";
import { ToasterService, Toast } from "./toaster.service";

@Component({
  selector: "rtp-toaster",
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div
      class="fixed top-4 right-4 z-70 flex flex-col gap-2 w-full max-w-sm sm:max-w-md"
      role="region"
      aria-label="Notificaciones"
      aria-live="polite"
    >
      @for (toast of toasts(); track toast.id) {
        <div
          class="relative flex items-start gap-3 p-4 bg-white dark:bg-navy-800 rounded-lg shadow-xl border animate-in"
          [ngClass]="{
            'border-success-500': toast.type === 'success',
            'border-warning-500': toast.type === 'warning',
            'border-error-500': toast.type === 'error',
            'border-info-500': toast.type === 'info',
          }"
          role="alert"
          [attr.aria-live]="toast.type === 'error' ? 'assertive' : 'polite'"
        >
          <!-- Icon -->
          <div
            class="flex-shrink-0 mt-0.5"
            [ngClass]="{
              'text-success-500': toast.type === 'success',
              'text-warning-500': toast.type === 'warning',
              'text-error-500': toast.type === 'error',
              'text-info-500': toast.type === 'info',
            }"
          >
            <lucide-icon
              [img]="getIcon(toast.type)"
              class="w-5 h-5"
              aria-hidden="true"
            />
          </div>

          <!-- Content -->
          <div class="flex-1 min-w-0">
            @if (toast.title) {
              <p class="font-medium text-navy-900 dark:text-white">
                {{ toast.title }}
              </p>
            }
            @if (toast.message) {
              <p class="text-sm text-navy-600 dark:text-navy-300 mt-0.5">
                {{ toast.message }}
              </p>
            }
          </div>

          <!-- Close button -->
          <button
            type="button"
            class="flex-shrink-0 p-1 rounded text-navy-400 hover:text-navy-600 dark:hover:text-navy-200 transition-colors"
            (click)="remove(toast.id)"
            aria-label="Cerrar notificación"
          >
            <lucide-icon [img]="XIcon" class="w-4 h-4" />
          </button>

          <!-- Progress bar for auto-dismiss -->
          @if (toast.duration && toast.duration > 0) {
            <div
              class="absolute bottom-0 left-0 h-1 rounded-b-lg transition-all duration-75 ease-linear"
              [ngClass]="{
                'bg-success-500': toast.type === 'success',
                'bg-warning-500': toast.type === 'warning',
                'bg-error-500': toast.type === 'error',
                'bg-info-500': toast.type === 'info',
              }"
              [style.width.%]="toast.progress()"
            ></div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: contents;
      }
    `,
  ],
})
export class ToasterComponent {
  private toasterService = inject(ToasterService);
  readonly toasts = this.toasterService.toasts;

  readonly XIcon = X;
  readonly CheckCircle2Icon = CheckCircle2;
  readonly AlertCircleIcon = AlertCircle;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly InfoIcon = Info;

  getIcon(type: Toast["type"]) {
    switch (type) {
      case "success":
        return this.CheckCircle2Icon;
      case "warning":
        return this.AlertTriangleIcon;
      case "error":
        return this.AlertCircleIcon;
      case "info":
        return this.InfoIcon;
    }
  }

  remove(id: string) {
    this.toasterService.remove(id);
  }
}
