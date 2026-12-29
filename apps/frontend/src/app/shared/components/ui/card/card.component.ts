import { Component, input, computed } from "@angular/core";
import { CommonModule } from "@angular/common";
import { clsx } from "clsx";

export type CardVariant = "elevated" | "outlined" | "filled" | "interactive";

@Component({
  selector: "rtp-card",
  standalone: true,
  imports: [CommonModule],
  template: `
    <article
      [class]="computedClasses()"
      [attr.data-interactive]="variant() === 'interactive' ? 'true' : null"
    >
      @if (header()) {
        <header class="px-6 py-4 border-b border-navy-200 dark:border-navy-700">
          <ng-content select="[slot=header]" />
          @if (!hasHeaderSlot()) {
            <div class="flex items-center justify-between">
              <h3
                class="font-display font-semibold text-navy-900 dark:text-white"
              >
                {{ header() }}
              </h3>
              <ng-content select="[slot=header-action]" />
            </div>
          }
        </header>
      }

      <div class="p-6">
        <ng-content />
      </div>

      @if (footer()) {
        <footer
          class="px-6 py-4 border-t border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-900/50 rounded-b-lg"
        >
          <ng-content select="[slot=footer]" />
        </footer>
      }
    </article>
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class CardComponent {
  header = input<string>("");
  footer = input<string>("");
  variant = input<CardVariant>("elevated");
  padding = input(true);
  hover = input(false);

  // This would need content projection detection - simplified for now
  hasHeaderSlot = () => false;

  computedClasses = computed(() => {
    const base = "rounded-lg transition-all duration-fast";

    const variantClasses: Record<CardVariant, string> = {
      elevated:
        "bg-white dark:bg-navy-800 border border-navy-200 dark:border-navy-700 shadow-sm",
      outlined:
        "bg-white dark:bg-navy-800 border-2 border-navy-300 dark:border-navy-600",
      filled:
        "bg-navy-50 dark:bg-navy-900/50 border border-navy-200 dark:border-navy-700",
      interactive:
        "bg-white dark:bg-navy-800 border border-navy-200 dark:border-navy-700 shadow-sm cursor-pointer hover:shadow-md hover:border-navy-300 dark:hover:border-navy-600",
    };

    return clsx(
      base,
      variantClasses[this.variant()],
      this.hover() && "hover:shadow-lg",
    );
  });
}
