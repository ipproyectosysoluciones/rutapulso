/**
 * RUTAPULSO Design Tokens - Breakpoints
 * Mobile-first responsive breakpoints
 * Source: docs/BRAND_DESIGN.md
 */

export const breakpoints = {
  /** Extra small phones */
  xs: '480px',
  /** Small phones / large phones */
  sm: '640px',
  /** Tablets portrait */
  md: '768px',
  /** Tablets landscape / small laptops */
  lg: '1024px',
  /** Desktops */
  xl: '1280px',
  /** Large desktops */
  '2xl': '1536px',
} as const;

// Semantic breakpoint names
export const semanticBreakpoints = {
  /** Mobile only */
  mobileOnly: `(max-width: ${parseInt(breakpoints.sm) - 1}px)`,
  /** Tablet and up */
  tabletUp: `(min-width: ${breakpoints.md})`,
  /** Desktop and up */
  desktopUp: `(min-width: ${breakpoints.lg})`,
  /** Large desktop and up */
  largeDesktopUp: `(min-width: ${breakpoints.xl})`,
  /** Touch devices (approximate) */
  touch: '(pointer: coarse)',
  /** Non-touch devices */
  noTouch: '(pointer: fine)',
  /** Reduced motion */
  reducedMotion: '(prefers-reduced-motion: reduce)',
  /** Dark mode preference */
  darkMode: '(prefers-color-scheme: dark)',
  /** Light mode preference */
  lightMode: '(prefers-color-scheme: light)',
  /** High contrast */
  highContrast: '(prefers-contrast: more)',
} as const;

// Container max-widths
export const containerMaxWidths = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1440px',
  full: '100%',
} as const;

// CSS Variable mappings
export const breakpointsCssVariables = Object.fromEntries(
  Object.entries(breakpoints).map(([key, value]) => [`--breakpoint-${key}`, value])
) as Record<string, string>;

export const containerCssVariables = Object.fromEntries(
  Object.entries(containerMaxWidths).map(([key, value]) => [`--container-${key}`, value])
) as Record<string, string>;

export type BreakpointKey = keyof typeof breakpoints;
export type ContainerSizeKey = keyof typeof containerMaxWidths;

// =============================================================================
// RESPONSIVE UTILITIES (for Tailwind config reference)
// =============================================================================

export const responsiveUtilities = {
  /** Hide on mobile, show on tablet+ */
  hideMobile: { '@media (max-width: 639px)': { display: 'none' } },
  /** Show on mobile, hide on tablet+ */
  showMobile: { '@media (min-width: 640px)': { display: 'none' } },
  /** Hide on tablet, show on desktop+ */
  hideTablet: { '@media (min-width: 640px) and (max-width: 1023px)': { display: 'none' } },
  /** Container queries ready */
  containerQuery: { containerType: 'inline-size' },
} as const;