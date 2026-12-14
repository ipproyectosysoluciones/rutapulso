/**
 * RUTAPULSO Design Tokens - Border Radius
 * Source: docs/BRAND_DESIGN.md
 */

export const borderRadius = {
  none: '0',
  sm: '4px',      // Inputs, buttons, badges
  md: '8px',      // Cards, dropdowns, modals small
  lg: '12px',     // Modals, drawers, sheets
  xl: '16px',     // Hero cards, featured
  full: '9999px', // Pills, avatars, FAB
} as const;

// Semantic aliases
export const semanticBorderRadius = {
  /** Input fields, buttons, badges */
  input: borderRadius.sm,
  /** Button elements */
  button: borderRadius.md,
  /** Card containers */
  card: borderRadius.md,
  /** Modal, drawer, sheet overlays */
  overlay: borderRadius.lg,
  /** Large featured cards */
  featured: borderRadius.xl,
  /** Pills, tags, avatars, FAB */
  pill: borderRadius.full,
  /** Tooltip, popover */
  tooltip: borderRadius.sm,
  /** Dropdown, select */
  dropdown: borderRadius.md,
  /** Table cells (if rounded) */
  table: borderRadius.sm,
} as const;

// CSS Variable mappings
export const borderRadiusCssVariables = Object.fromEntries(
  Object.entries(borderRadius).map(([key, value]) => [`--radius-${key}`, value])
) as Record<string, string>;

export const semanticBorderRadiusCssVariables = {
  '--radius-input': semanticBorderRadius.input,
  '--radius-button': semanticBorderRadius.button,
  '--radius-card': semanticBorderRadius.card,
  '--radius-overlay': semanticBorderRadius.overlay,
  '--radius-featured': semanticBorderRadius.featured,
  '--radius-pill': semanticBorderRadius.pill,
  '--radius-tooltip': semanticBorderRadius.tooltip,
  '--radius-dropdown': semanticBorderRadius.dropdown,
} as const;

export type BorderRadiusScale = typeof borderRadius;
export type BorderRadiusKey = keyof typeof borderRadius;