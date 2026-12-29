import { Component, input, output, computed, HostBinding } from "@angular/core";
import { CommonModule } from "@angular/common";
import { LucideAngularModule } from "lucide-angular";
import { clsx } from "clsx";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "tertiary"
  | "danger"
  | "warning"
  | "success"
  | "ghost"
  | "link";

export type ButtonSize = "sm" | "md" | "lg" | "icon";

@Component({
  selector: "rtp-button",
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <button
      [type]="type()"
      [disabled]="disabled() || loading()"
      [class]="computedClasses()"
      (click)="onClick($event)"
      [attr.aria-busy]="loading()"
      [attr.aria-disabled]="disabled() || loading()"
    >
      @if (loading()) {
        <svg
          class="animate-spin -ml-1 mr-2 h-4 w-4"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            class="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            stroke-width="3"
            fill="none"
          />
          <path
            class="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      } @else if (icon()) {
        <lucide-icon [img]="icon()" class="w-4 h-4" aria-hidden="true" />
      }

      <span [class.hidden]="loading() && !label()">
        <ng-content />
      </span>

      @if (label() && !loading()) {
        <span>{{ label() }}</span>
      }
    </button>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }
    `,
  ],
})
export class ButtonComponent {
  // Inputs
  label = input<string>("");
  icon = input<any>(null);
  variant = input<ButtonVariant>("primary");
  size = input<ButtonSize>("md");
  type = input<"button" | "submit" | "reset">("button");
  disabled = input(false);
  loading = input(false);
  fullWidth = input(false);

  // Outputs
  clicked = output<MouseEvent>();

  // Computed classes
  computedClasses = computed(() => {
    const base =
      "inline-flex items-center justify-center font-display font-medium transition-all duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-info-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";

    const variantClasses: Record<ButtonVariant, string> = {
      primary:
        "bg-navy-950 text-white hover:bg-navy-900 active:bg-navy-800 dark:bg-white dark:text-navy-950 dark:hover:bg-navy-100",
      secondary:
        "bg-white text-navy-950 border border-navy-300 hover:bg-navy-50 hover:border-navy-400 active:bg-navy-100 dark:bg-navy-800 dark:text-white dark:border-navy-600 dark:hover:bg-navy-700",
      tertiary:
        "bg-transparent text-navy-700 hover:bg-navy-100 hover:text-navy-950 active:bg-navy-200 dark:text-navy-300 dark:hover:bg-navy-800",
      danger: "bg-error-500 text-white hover:bg-error-600 active:bg-error-700",
      warning:
        "bg-amber-500 text-navy-950 hover:bg-amber-400 active:bg-amber-600",
      success:
        "bg-success-500 text-white hover:bg-success-600 active:bg-success-700",
      ghost:
        "bg-transparent text-navy-600 hover:bg-navy-100 hover:text-navy-950 dark:text-navy-300 dark:hover:bg-navy-800",
      link: "bg-transparent text-info-600 underline underline-offset-2 hover:text-info-700 p-0 dark:text-info-400",
    };

    const sizeClasses: Record<ButtonSize, string> = {
      sm: "px-3 py-1.5 text-xs gap-1.5",
      md: "px-4 py-2 text-sm gap-2",
      lg: "px-6 py-3 text-base gap-2",
      icon: "p-2 w-10 h-10",
    };

    const widthClass = this.fullWidth() ? "w-full" : "";

    return clsx(
      base,
      variantClasses[this.variant()],
      sizeClasses[this.size()],
      widthClass,
    );
  });

  onClick(event: MouseEvent) {
    if (!this.disabled() && !this.loading()) {
      this.clicked.emit(event);
    }
  }
}
