/**
 * RUTAPULSO Design Tokens - Shadows (Elevation)
 * Source: docs/BRAND_DESIGN.md
 */

export const shadows = {
  /** Subtle: cards hover, minimal elevation */
  xs: '0 1px 2px 0 rgb(15 23 42 / 0.05)',

  /** Default: cards, standard elevation */
  sm: '0 1px 3px 0 rgb(15 23 42 / 0.1), 0 1px 2px -1px rgb(15 23 42 / 0.1)',

  /** Elevated: dropdowns, popovers, tooltips */
  md: '0 4px 6px -1px rgb(15 23 42 / 0.1), 0 2px 4px -2px rgb(15 23 42 / 0.1)',

  /** High: modals, drawers, sheets */
  lg: '0 10px 15px -3px rgb(15 23 42 / 0.1), 0 4px 6px -4px rgb(15 23 42 / 0.1)',

  /** Maximum: sheets, FAB, major overlays */
  xl: '0 20px 25px -5px rgb(15 23 42 / 0.1), 0 8px 10px -6px rgb(15 23 42 / 0.1)',

  /** Focus ring: accessibility */
  focus: '0 0 0 3px rgb(59 130 246 / 0.4)',

  /** Inner shadow: inset inputs, pressed states */
  inner: 'inset 0 2px 4px 0 rgb(15 23 42 / 0.05)',

  /** Colored shadows for brand accents */
  amber: '0 4px 14px 0 rgb(245 158 11 / 0.3)',
  navy: '0 4px 14px 0 rgb(15 23 42 / 0.3)',
  error: '0 4px 14px 0 rgb(239 68 68 / 0.3)',
  success: '0 4px 14px 0 rgb(16 185 129 / 0.3)',
} as const;

// Semantic aliases
export const semanticShadows = {
  /** Default card elevation */
  card: shadows.sm,
  /** Card hover elevation */
  cardHover: shadows.md,
  /** Dropdown, popover, tooltip */
  dropdown: shadows.md,
  /** Modal, drawer, sheet */
  modal: shadows.lg,
  /** FAB, major floating elements */
  fab: shadows.xl,
  /** Focus ring for accessibility */
  focus: shadows.focus,
  /** Input focus */
  inputFocus: shadows.focus,
  /** Button press (inner) */
  press: shadows.inner,
  /** Brand accent shadows */
  brand: {
    primary: shadows.navy,
    accent: shadows.amber,
    error: shadows.error,
    success: shadows.success,
  },
} as const;

// CSS Variable mappings
export const shadowsCssVariables = Object.fromEntries(
  Object.entries(shadows).map(([key, value]) => [`--shadow-${key}`, value])
) as Record<string, string>;

export const semanticShadowsCssVariables = {
  '--shadow-card': semanticShadows.card,
  '--shadow-card-hover': semanticShadows.cardHover,
  '--shadow-dropdown': semanticShadows.dropdown,
  '--shadow-modal': semanticShadows.modal,
  '--shadow-fab': semanticShadows.fab,
  '--shadow-focus': semanticShadows.focus,
  '--shadow-input-focus': semanticShadows.inputFocus,
  '--shadow-press': semanticShadows.press,
} as const;

export type ShadowScale = typeof shadows;
export type ShadowKey = keyof typeof shadows;