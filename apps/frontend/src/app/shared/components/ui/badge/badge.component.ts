import { Component, input, computed } from "@angular/core";
import { CommonModule } from "@angular/common";
import { clsx } from "clsx";

export type BadgeVariant =
  "default" | "success" | "warning" | "error" | "info" | "neutral";
export type BadgeSize = "sm" | "md" | "lg";
export type BadgeStyle = "solid" | "outline" | "dot" | "pill";

@Component({
  selector: "rtp-badge",
  standalone: true,
  imports: [CommonModule],
  template: `
    <span [class]="computedClasses()" [attr.aria-label]="ariaLabel()">
      @if (style() === "dot" && !icon()) {
        <span
          class="w-1.5 h-1.5 rounded-full bg-current mr-1.5"
          aria-hidden="true"
        ></span>
      }
      @if (icon()) {
        <lucide-icon [img]="icon()" class="w-3.5 h-3.5" aria-hidden="true" />
      }
      <span class="truncate">{{ label() }}</span>
      @if (count() !== null) {
        <span
          class="ml-1.5 px-1.5 py-0.5 text-xs font-medium rounded-full bg-white/20 dark:bg-white/10"
        >
          {{ count() }}
        </span>
      }
    </span>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
      }
    `,
  ],
})
export class BadgeComponent {
  label = input<string>("");
  count = input<number | null>(null);
  variant = input<BadgeVariant>("default");
  size = input<BadgeSize>("md");
  style = input<BadgeStyle>("solid");
  icon = input<any>(null);
  ariaLabel = input<string>("");

  computedClasses = computed(() => {
    const base = "inline-flex items-center font-medium";

    const sizeClasses: Record<BadgeSize, string> = {
      sm: "px-2 py-0.5 text-xs gap-1",
      md: "px-2.5 py-1 text-xs gap-1.5",
      lg: "px-3 py-1.5 text-sm gap-2",
    };

    const variantClasses: Record<BadgeVariant, Record<BadgeStyle, string>> = {
      default: {
        solid: "bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-navy-300",
        outline:
          "border border-navy-300 text-navy-700 dark:border-navy-600 dark:text-navy-300 bg-transparent",
        dot: "text-navy-700 dark:text-navy-300 bg-transparent",
        pill: "bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-navy-300 rounded-full",
      },
      success: {
        solid:
          "bg-success-50 text-success-700 dark:bg-success-900/20 dark:text-success-400",
        outline:
          "border border-success-300 text-success-700 dark:border-success-600 dark:text-success-400 bg-transparent",
        dot: "text-success-600 dark:text-success-400 bg-transparent",
        pill: "bg-success-50 text-success-700 dark:bg-success-900/20 dark:text-success-400 rounded-full",
      },
      warning: {
        solid:
          "bg-warning-50 text-warning-700 dark:bg-warning-900/20 dark:text-warning-400",
        outline:
          "border border-warning-300 text-warning-700 dark:border-warning-600 dark:text-warning-400 bg-transparent",
        dot: "text-warning-600 dark:text-warning-400 bg-transparent",
        pill: "bg-warning-50 text-warning-700 dark:bg-warning-900/20 dark:text-warning-400 rounded-full",
      },
      error: {
        solid:
          "bg-error-50 text-error-700 dark:bg-error-900/20 dark:text-error-400",
        outline:
          "border border-error-300 text-error-700 dark:border-error-600 dark:text-error-400 bg-transparent",
        dot: "text-error-600 dark:text-error-400 bg-transparent",
        pill: "bg-error-50 text-error-700 dark:bg-error-900/20 dark:text-error-400 rounded-full",
      },
      info: {
        solid:
          "bg-info-50 text-info-700 dark:bg-info-900/20 dark:text-info-400",
        outline:
          "border border-info-300 text-info-700 dark:border-info-600 dark:text-info-400 bg-transparent",
        dot: "text-info-600 dark:text-info-400 bg-transparent",
        pill: "bg-info-50 text-info-700 dark:bg-info-900/20 dark:text-info-400 rounded-full",
      },
      neutral: {
        solid: "bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-navy-300",
        outline:
          "border border-navy-300 text-navy-700 dark:border-navy-600 dark:text-navy-300 bg-transparent",
        dot: "text-navy-600 dark:text-navy-400 bg-transparent",
        pill: "bg-navy-100 text-navy-700 dark:bg-navy-800 dark:text-navy-300 rounded-full",
      },
    };

    return clsx(
      base,
      sizeClasses[this.size()],
      variantClasses[this.variant()][this.style()],
      this.style() === "pill" && "rounded-full",
    );
  });
}
