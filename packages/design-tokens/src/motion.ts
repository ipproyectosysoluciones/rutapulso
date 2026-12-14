/**
 * RUTAPULSO Design Tokens - Motion & Animation
 * Source: docs/BRAND_DESIGN.md
 */

// =============================================================================
// DURATIONS
// =============================================================================

export const durations = {
  /** No animation */
  instant: '0ms',
  /** Micro: hover, focus, tooltip show/hide */
  fast: '150ms',
  /** Transitions: tabs, accordion, dropdown, simple state changes */
  normal: '250ms',
  /** Modals, drawers, sheets, page transitions */
  slow: '350ms',
  /** Complex: wizard steps, onboarding, major state changes */
  slower: '500ms',
} as const;

// =============================================================================
// EASINGS
// =============================================================================

export const easings = {
  /** Linear - mechanical, no acceleration */
  linear: 'linear',
  /** Ease in - accelerating */
  in: 'cubic-bezier(0.4, 0, 1, 1)',
  /** Ease out - decelerating (DEFAULT for exits, reveals) */
  out: 'cubic-bezier(0, 0, 0.2, 1)',
  /** Ease in-out - accelerate then decelerate (DEFAULT for full transitions) */
  inOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
  /** Spring - subtle bounce for FAB, toasts, playful elements */
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  /** Sharp - quick, decisive */
  sharp: 'cubic-bezier(0.4, 0, 0.6, 1)',
} as const;

// =============================================================================
// SEMANTIC MOTION PATTERNS
// =============================================================================

export const motionPatterns = {
  /** Micro-interactions: hover, focus, tap feedback */
  micro: {
    duration: durations.fast,
    easing: easings.out,
  },

  /** Standard transitions: tabs, accordions, dropdowns, modals */
  standard: {
    duration: durations.normal,
    easing: easings.inOut,
  },

  /** Page/route transitions */
  page: {
    duration: durations.slow,
    easing: easings.inOut,
  },

  /** Modal/drawer/sheet enter */
  enter: {
    duration: durations.slow,
    easing: easings.out,
  },

  /** Modal/drawer/sheet exit */
  exit: {
    duration: durations.fast,
    easing: easings.in,
  },

  /** Toast/notification enter */
  toastEnter: {
    duration: durations.normal,
    easing: easings.spring,
  },

  /** Toast/notification exit */
  toastExit: {
    duration: durations.fast,
    easing: easings.in,
  },

  /** Tooltip show */
  tooltipShow: {
    duration: durations.fast,
    easing: easings.out,
    delay: '200ms',
  },

  /** Tooltip hide */
  tooltipHide: {
    duration: '100ms',
    easing: easings.in,
  },

  /** Staggered children animation */
  stagger: {
    baseDuration: durations.normal,
    easing: easings.out,
    delayStep: '50ms',
  },

  /** Chart/graph drawing */
  chartDraw: {
    duration: durations.slower,
    easing: easings.out,
  },

  /** Loading spinner */
  spinner: {
    duration: '1000ms',
    easing: easings.linear,
    infinite: true,
  },

  /** Skeleton shimmer */
  skeleton: {
    duration: '1500ms',
    easing: easings.inOut,
    infinite: true,
  },
} as const;

// =============================================================================
// COMPONENT-SPECIFIC MOTION
// =============================================================================

export const componentMotion = {
  button: {
    hover: { duration: durations.fast, easing: easings.out },
    active: { duration: '50ms', easing: easings.in },
    focus: { duration: durations.fast, easing: easings.out },
    loading: { duration: '1000ms', easing: easings.linear, infinite: true },
  },

  input: {
    focus: { duration: durations.fast, easing: easings.out },
    error: { duration: durations.fast, easing: easings.spring },
  },

  card: {
    hover: { duration: durations.fast, easing: easings.out },
    interactive: { duration: durations.fast, easing: easings.out },
  },

  modal: {
    enter: { duration: durations.slow, easing: easings.out },
    exit: { duration: durations.fast, easing: easings.in },
    backdrop: { duration: durations.normal, easing: easings.out },
  },

  drawer: {
    enter: { duration: durations.slow, easing: easings.out },
    exit: { duration: durations.fast, easing: easings.in },
  },

  dropdown: {
    enter: { duration: durations.fast, easing: easings.out },
    exit: { duration: durations.fast, easing: easings.in },
  },

  tooltip: {
    enter: { duration: durations.fast, easing: easings.out, delay: '200ms' },
    exit: { duration: '100ms', easing: easings.in },
  },

  toast: {
    enter: { duration: durations.normal, easing: easings.spring },
    exit: { duration: durations.fast, easing: easings.in },
    progress: { duration: '5000ms', easing: easings.linear },
  },

  tabs: {
    indicator: { duration: durations.normal, easing: easings.out },
    panel: { duration: durations.fast, easing: easings.out },
  },

  table: {
    rowHover: { duration: durations.fast, easing: easings.out },
    sort: { duration: durations.normal, easing: easings.out },
  },

  fab: {
    hover: { duration: durations.fast, easing: easings.spring },
    active: { duration: '50ms', easing: easings.in },
  },

  accordion: {
    enter: { duration: durations.normal, easing: easings.out },
    exit: { duration: durations.fast, easing: easings.in },
  },

  stepper: {
    stepChange: { duration: durations.normal, easing: easings.inOut },
    connector: { duration: durations.fast, easing: easings.out },
  },
} as const;

// =============================================================================
// REDUCED MOTION
// =============================================================================

/**
 * CSS for prefers-reduced-motion
 * All animations reduced to 0.01ms
 */
export const reducedMotionCss = `
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
`;

// =============================================================================
// CSS VARIABLE MAPPINGS
// =============================================================================

export const motionCssVariables = {
  // Durations
  '--duration-instant': durations.instant,
  '--duration-fast': durations.fast,
  '--duration-normal': durations.normal,
  '--duration-slow': durations.slow,
  '--duration-slower': durations.slower,

  // Easings
  '--ease-linear': easings.linear,
  '--ease-in': easings.in,
  '--ease-out': easings.out,
  '--ease-in-out': easings.inOut,
  '--ease-spring': easings.spring,
  '--ease-sharp': easings.sharp,
} as const;

export type DurationKey = keyof typeof durations;
export type EasingKey = keyof typeof easings;