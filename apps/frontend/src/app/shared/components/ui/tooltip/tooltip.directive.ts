import {
  Component,
  Directive,
  input,
  output,
  signal,
  computed,
  effect,
  ElementRef,
  inject,
  HostListener,
  HostBinding,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { clsx } from "clsx";

export type TooltipPosition = "top" | "bottom" | "left" | "right";
export type TooltipTrigger = "hover" | "focus" | "click";

interface TooltipConfig {
  content: string;
  position?: TooltipPosition;
  trigger?: TooltipTrigger;
  delay?: number;
  offset?: number;
  interactive?: boolean;
  ariaLabel?: string;
}

@Directive({
  selector: "[rtpTooltip]",
  standalone: true,
  host: {
    "[attr.aria-describedby]": "tooltipId()",
  },
})
export class TooltipDirective {
  private elementRef = inject(ElementRef<HTMLElement>);

  // Inputs via directive binding
  rtpTooltip = input.required<string>({ alias: "rtpTooltip" });
  rtpTooltipPosition = input<TooltipPosition>("top", {
    alias: "rtpTooltipPosition",
  });
  rtpTooltipTrigger = input<TooltipTrigger>("hover", {
    alias: "rtpTooltipTrigger",
  });
  rtpTooltipDelay = input(200, { alias: "rtpTooltipDelay" });
  rtpTooltipOffset = input(8, { alias: "rtpTooltipOffset" });
  rtpTooltipInteractive = input(false, { alias: "rtpTooltipInteractive" });

  // Internal state
  private _visible = signal(false);
  private _tooltipId = `tooltip-${Math.random().toString(36).substring(2, 9)}`;
  private hideTimeout: ReturnType<typeof setTimeout> | null = null;
  private showTimeout: ReturnType<typeof setTimeout> | null = null;

  // Computed
  tooltipId = computed(() => (this._visible() ? this._tooltipId : null));
  tooltipClasses = computed(() =>
    clsx(
      "rtp-tooltip",
      `rtp-tooltip--${this.rtpTooltipPosition()}`,
      this._visible() ? "rtp-tooltip--visible" : "",
      this.rtpTooltipInteractive() ? "rtp-tooltip--interactive" : "",
    ),
  );
  tooltipStyles = computed(() => ({
    "--tooltip-offset": `${this.rtpTooltipOffset()}px`,
  }));

  // Tooltip element (created dynamically)
  private tooltipElement: HTMLElement | null = null;

  @HostListener("mouseenter")
  onMouseEnter() {
    if (
      this.rtpTooltipTrigger() === "hover" ||
      this.rtpTooltipTrigger() === "focus"
    ) {
      this.show();
    }
  }

  @HostListener("mouseleave")
  onMouseLeave() {
    if (this.rtpTooltipTrigger() === "hover") {
      this.hide();
    }
  }

  @HostListener("focus")
  onFocus() {
    if (
      this.rtpTooltipTrigger() === "focus" ||
      this.rtpTooltipTrigger() === "hover"
    ) {
      this.show();
    }
  }

  @HostListener("blur")
  onBlur() {
    if (this.rtpTooltipTrigger() === "focus") {
      this.hide();
    }
  }

  @HostListener("click")
  onClick() {
    if (this.rtpTooltipTrigger() === "click") {
      this._visible.update((v) => !v);
    }
  }

  @HostListener("document:click", ["$event"])
  onDocumentClick(event: MouseEvent) {
    if (this.rtpTooltipTrigger() === "click" && this._visible()) {
      const target = event.target as HTMLElement;
      if (
        this.tooltipElement &&
        !this.tooltipElement.contains(target) &&
        !this.elementRef.nativeElement.contains(target)
      ) {
        this.hide();
      }
    }
  }

  @HostListener("keydown.escape")
  onEscape() {
    this.hide();
  }

  private show() {
    if (this.showTimeout) clearTimeout(this.showTimeout);
    if (this.hideTimeout) clearTimeout(this.hideTimeout);

    this.showTimeout = setTimeout(() => {
      this._visible.set(true);
      this.createTooltipElement();
    }, this.rtpTooltipDelay());
  }

  private hide() {
    if (this.showTimeout) clearTimeout(this.showTimeout);
    if (this.hideTimeout) clearTimeout(this.hideTimeout);

    this.hideTimeout = setTimeout(
      () => {
        this._visible.set(false);
        this.destroyTooltipElement();
      },
      this.rtpTooltipInteractive() ? 300 : 100,
    );
  }

  private createTooltipElement() {
    if (this.tooltipElement) return;

    this.tooltipElement = document.createElement("div");
    this.tooltipElement.id = this._tooltipId;
    this.tooltipElement.className = this.tooltipClasses();
    this.tooltipElement.setAttribute("role", "tooltip");
    this.tooltipElement.textContent = this.rtpTooltip();
    Object.assign(this.tooltipElement.style, this.tooltipStyles());

    // Position relative to host
    this.positionTooltip();

    document.body.appendChild(this.tooltipElement);

    // Re-position on scroll/resize
    window.addEventListener("scroll", this.positionTooltip.bind(this), {
      passive: true,
    });
    window.addEventListener("resize", this.positionTooltip.bind(this), {
      passive: true,
    });
  }

  private destroyTooltipElement() {
    if (this.tooltipElement) {
      window.removeEventListener("scroll", this.positionTooltip.bind(this));
      window.removeEventListener("resize", this.positionTooltip.bind(this));
      this.tooltipElement.remove();
      this.tooltipElement = null;
    }
  }

  private positionTooltip() {
    if (!this.tooltipElement) return;

    const hostRect = this.elementRef.nativeElement.getBoundingClientRect();
    const tooltipRect = this.tooltipElement.getBoundingClientRect();
    const offset = this.rtpTooltipOffset();
    const position = this.rtpTooltipPosition();

    let top = 0;
    let left = 0;

    switch (position) {
      case "top":
        top = hostRect.top - tooltipRect.height - offset;
        left = hostRect.left + (hostRect.width - tooltipRect.width) / 2;
        break;
      case "bottom":
        top = hostRect.bottom + offset;
        left = hostRect.left + (hostRect.width - tooltipRect.width) / 2;
        break;
      case "left":
        top = hostRect.top + (hostRect.height - tooltipRect.height) / 2;
        left = hostRect.left - tooltipRect.width - offset;
        break;
      case "right":
        top = hostRect.top + (hostRect.height - tooltipRect.height) / 2;
        left = hostRect.right + offset;
        break;
    }

    // Keep in viewport
    const viewportPadding = 8;
    left = Math.max(
      viewportPadding,
      Math.min(left, window.innerWidth - tooltipRect.width - viewportPadding),
    );
    top = Math.max(
      viewportPadding,
      Math.min(top, window.innerHeight - tooltipRect.height - viewportPadding),
    );

    this.tooltipElement.style.top = `${top}px`;
    this.tooltipElement.style.left = `${left}px`;
  }
}

// Component version for more control
@Component({
  selector: "rtp-tooltip",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="rtp-tooltip rtp-tooltip--{{ position() }} {{
        visible() ? 'rtp-tooltip--visible' : ''
      }}"
      [style.--tooltip-offset.px]="offset()"
      role="tooltip"
      [id]="tooltipId"
      [style.top.px]="tooltipTop()"
      [style.left.px]="tooltipLeft()"
    >
      <ng-content />
    </div>
  `,
  styles: [
    `
      .rtp-tooltip {
        position: fixed;
        z-index: var(--z-tooltip, 600);
        max-width: 280px;
        padding: var(--space-2) var(--space-3);
        font-size: var(--text-caption, 0.75rem);
        font-weight: 500;
        line-height: 1.4;
        color: var(--color-white);
        background-color: var(--color-navy-950);
        border-radius: var(--radius-sm, 4px);
        box-shadow: var(--shadow-lg);
        opacity: 0;
        visibility: hidden;
        transform: translateY(4px);
        transition: all var(--duration-fast, 150ms)
          var(--ease-out, cubic-bezier(0, 0, 0.2, 1));
        pointer-events: none;
        white-space: normal;
        word-wrap: break-word;
      }

      .rtp-tooltip--visible {
        opacity: 1;
        visibility: visible;
        transform: translateY(0);
      }

      .rtp-tooltip--interactive {
        pointer-events: auto;
      }

      /* Arrow */
      .rtp-tooltip::before {
        content: "";
        position: absolute;
        width: 0;
        height: 0;
        border: 6px solid transparent;
      }

      .rtp-tooltip--top::before {
        bottom: -12px;
        left: 50%;
        transform: translateX(-50%);
        border-top-color: var(--color-navy-950);
      }

      .rtp-tooltip--bottom::before {
        top: -12px;
        left: 50%;
        transform: translateX(-50%);
        border-bottom-color: var(--color-navy-950);
      }

      .rtp-tooltip--left::before {
        right: -12px;
        top: 50%;
        transform: translateY(-50%);
        border-left-color: var(--color-navy-950);
      }

      .rtp-tooltip--right::before {
        left: -12px;
        top: 50%;
        transform: translateY(-50%);
        border-right-color: var(--color-navy-950);
      }
    `,
  ],
})
export class TooltipComponent {
  content = input.required<string>();
  position = input<TooltipPosition>("top");
  visible = input(false);
  offset = input(8);
  interactive = input(false);

  tooltipId = `tooltip-${Math.random().toString(36).substring(2, 9)}`;
  tooltipTop = signal(0);
  tooltipLeft = signal(0);

  // Would need host element reference for positioning
}
