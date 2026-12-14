/**
 * RUTAPULSO Design Tokens - Main Entry Point
 * Version: 1.0.0
 * Source: docs/BRAND_DESIGN.md
 *
 * Usage:
 * import { colors, spacing, typography, shadows, motion, breakpoints, zIndex } from '@rutapulso/design-tokens';
 * import '@rutapulso/design-tokens/css-variables.css'; // For global CSS variables
 */

// =============================================================================
// EXPORTS
// =============================================================================

export * from './colors';
export * from './spacing';
export * from './typography';
export * from './border-radius';
export * from './shadows';
export * from './motion';
export * from './breakpoints';
export * from './z-index';

// =============================================================================
// COMPOSITE TOKEN OBJECT
// =============================================================================

import { colors } from './colors';
import { spacing, semanticSpacing } from './spacing';
import { typography, semanticTypography, fontFamilies, fontWeights, lineHeights, letterSpacings } from './typography';
import { borderRadius, semanticBorderRadius } from './border-radius';
import { shadows, semanticShadows } from './shadows';
import { motion, durations, easings, motionPatterns, componentMotion } from './motion';
import { breakpoints, semanticBreakpoints, containerMaxWidths } from './breakpoints';
import { zIndex, semanticZIndex } from './z-index';

/**
 * Complete design token object for programmatic access
 * Useful for: theme generators, Figma sync, runtime theming
 */
export const designTokens = {
  version: '1.0.0',
  name: 'RUTAPULSO',
  colors,
  spacing,
  semanticSpacing,
  typography,
  semanticTypography,
  fontFamilies,
  fontWeights,
  lineHeights,
  letterSpacings,
  borderRadius,
  semanticBorderRadius,
  shadows,
  semanticShadows,
  motion,
  durations,
  easings,
  motionPatterns,
  componentMotion,
  breakpoints,
  semanticBreakpoints,
  containerMaxWidths,
  zIndex,
  semanticZIndex,
} as const;

// =============================================================================
// CSS VARIABLES AGGREGATE
// =============================================================================

import {
  lightCssVariables,
  darkCssVariables,
} from './colors';
import { spacingCssVariables, semanticSpacingCssVariables } from './spacing';
import { typographyCssVariables } from './typography';
import { borderRadiusCssVariables, semanticBorderRadiusCssVariables } from './border-radius';
import { shadowsCssVariables, semanticShadowsCssVariables } from './shadows';
import { motionCssVariables } from './motion';
import { breakpointsCssVariables, containerCssVariables } from './breakpoints';
import { zIndexCssVariables, semanticZIndexCssVariables } from './z-index';

/**
 * All CSS variables combined for injection
 */
export const allCssVariables = {
  ...lightCssVariables,
  ...darkCssVariables,
  ...spacingCssVariables,
  ...semanticSpacingCssVariables,
  ...typographyCssVariables,
  ...borderRadiusCssVariables,
  ...semanticBorderRadiusCssVariables,
  ...shadowsCssVariables,
  ...semanticShadowsCssVariables,
  ...motionCssVariables,
  ...breakpointsCssVariables,
  ...containerCssVariables,
  ...zIndexCssVariables,
  ...semanticZIndexCssVariables,
} as const;

// =============================================================================
// TAILWIND 4 THEME CONFIGURATION
// =============================================================================

/**
 * Ready-to-use Tailwind 4 theme extension
 * Import in your CSS: @theme { ...theme }
 */
export const tailwindTheme = {
  colors: {
    navy: {
      50: lightCssVariables['--color-navy-50'],
      100: lightCssVariables['--color-navy-100'],
      200: lightCssVariables['--color-navy-200'],
      300: lightCssVariables['--color-navy-300'],
      400: lightCssVariables['--color-navy-400'],
      500: lightCssVariables['--color-navy-500'],
      600: lightCssVariables['--color-navy-600'],
      700: lightCssVariables['--color-navy-700'],
      800: lightCssVariables['--color-navy-800'],
      900: lightCssVariables['--color-navy-900'],
      950: lightCssVariables['--color-navy-950'],
    },
    amber: {
      50: lightCssVariables['--color-amber-50'],
      100: lightCssVariables['--color-amber-100'],
      200: lightCssVariables['--color-amber-200'],
      300: lightCssVariables['--color-amber-300'],
      400: lightCssVariables['--color-amber-400'],
      500: lightCssVariables['--color-amber-500'],
      600: lightCssVariables['--color-amber-600'],
      700: lightCssVariables['--color-amber-700'],
      800: lightCssVariables['--color-amber-800'],
      900: lightCssVariables['--color-amber-900'],
    },
    success: {
      50: lightCssVariables['--color-success-50'],
      100: lightCssVariables['--color-success-100'],
      500: lightCssVariables['--color-success-500'],
      600: lightCssVariables['--color-success-600'],
      700: lightCssVariables['--color-success-700'],
    },
    warning: {
      50: lightCssVariables['--color-warning-50'],
      100: lightCssVariables['--color-warning-100'],
      500: lightCssVariables['--color-warning-500'],
      600: lightCssVariables['--color-warning-600'],
      700: lightCssVariables['--color-warning-700'],
    },
    error: {
      50: lightCssVariables['--color-error-50'],
      100: lightCssVariables['--color-error-100'],
      500: lightCssVariables['--color-error-500'],
      600: lightCssVariables['--color-error-600'],
      700: lightCssVariables['--color-error-700'],
    },
    info: {
      50: lightCssVariables['--color-info-50'],
      100: lightCssVariables['--color-info-100'],
      500: lightCssVariables['--color-info-500'],
      600: lightCssVariables['--color-info-600'],
      700: lightCssVariables['--color-info-700'],
    },
  },

  fontFamily: {
    display: ['var(--font-display)'],
    body: ['var(--font-body)'],
    mono: ['var(--font-mono)'],
  },

  fontSize: {
    display: ['var(--text-display)'],
    h1: ['var(--text-h1)'],
    h2: ['var(--text-h2)'],
    h3: ['var(--text-h3)'],
    h4: ['var(--text-h4)'],
    'body-lg': ['var(--text-body-lg)'],
    body: ['var(--text-body)'],
    'body-sm': ['var(--text-body-sm)'],
    caption: ['var(--text-caption)'],
    mono: ['var(--text-mono)'],
  },

  spacing: {
    0: 'var(--space-0)',
    1: 'var(--space-1)',
    2: 'var(--space-2)',
    3: 'var(--space-3)',
    4: 'var(--space-4)',
    5: 'var(--space-5)',
    6: 'var(--space-6)',
    8: 'var(--space-8)',
    10: 'var(--space-10)',
    12: 'var(--space-12)',
    16: 'var(--space-16)',
    20: 'var(--space-20)',
    24: 'var(--space-24)',
  },

  borderRadius: {
    none: 'var(--radius-none)',
    sm: 'var(--radius-sm)',
    md: 'var(--radius-md)',
    lg: 'var(--radius-lg)',
    xl: 'var(--radius-xl)',
    full: 'var(--radius-full)',
  },

  boxShadow: {
    xs: 'var(--shadow-xs)',
    sm: 'var(--shadow-sm)',
    md: 'var(--shadow-md)',
    lg: 'var(--shadow-lg)',
    xl: 'var(--shadow-xl)',
    focus: 'var(--shadow-focus)',
  },

  transitionDuration: {
    instant: 'var(--duration-instant)',
    fast: 'var(--duration-fast)',
    normal: 'var(--duration-normal)',
    slow: 'var(--duration-slow)',
    slower: 'var(--duration-slower)',
  },

  transitionTimingFunction: {
    linear: 'var(--ease-linear)',
    in: 'var(--ease-in)',
    out: 'var(--ease-out)',
    'in-out': 'var(--ease-in-out)',
    spring: 'var(--ease-spring)',
  },

  zIndex: {
    base: 'var(--z-base)',
    dropdown: 'var(--z-dropdown)',
    sticky: 'var(--z-sticky)',
    fixed: 'var(--z-fixed)',
    modal: 'var(--z-modal)',
    popover: 'var(--z-popover)',
    tooltip: 'var(--z-tooltip)',
    toast: 'var(--z-toast)',
  },

  screens: {
    xs: 'var(--breakpoint-xs)',
    sm: 'var(--breakpoint-sm)',
    md: 'var(--breakpoint-md)',
    lg: 'var(--breakpoint-lg)',
    xl: 'var(--breakpoint-xl)',
    '2xl': 'var(--breakpoint-2xl)',
  },
} as const;

// =============================================================================
// FIGMA TOKENS EXPORT (for Tokens Studio plugin)
// =============================================================================

export const figmaTokens = {
  $themes: ['light', 'dark'],
  $metadata: {
    tokenSetOrder: ['light', 'dark'],
  },
  color: {
    brand: {
      navy: {
        $type: 'color',
        $description: 'Primary structural color',
        50: { $value: colors.brand.navy[50] },
        100: { $value: colors.brand.navy[100] },
        200: { $value: colors.brand.navy[200] },
        300: { $value: colors.brand.navy[300] },
        400: { $value: colors.brand.navy[400] },
        500: { $value: colors.brand.navy[500] },
        600: { $value: colors.brand.navy[600] },
        700: { $value: colors.brand.navy[700] },
        800: { $value: colors.brand.navy[800] },
        900: { $value: colors.brand.navy[900] },
        950: { $value: colors.brand.navy[950], $description: 'BASE - Primary background' },
      },
      amber: {
        $type: 'color',
        $description: 'Safety/accent color for alerts and CTAs',
        50: { $value: colors.brand.amber[50] },
        100: { $value: colors.brand.amber[100] },
        200: { $value: colors.brand.amber[200] },
        300: { $value: colors.brand.amber[300] },
        400: { $value: colors.brand.amber[400] },
        500: { $value: colors.brand.amber[500], $description: 'BASE - Primary accent' },
        600: { $value: colors.brand.amber[600] },
        700: { $value: colors.brand.amber[700] },
        800: { $value: colors.brand.amber[800] },
        900: { $value: colors.brand.amber[900] },
      },
    },
    semantic: {
      success: {
        $type: 'color',
        50: { $value: colors.semantic.success[50] },
        100: { $value: colors.semantic.success[100] },
        500: { $value: colors.semantic.success[500] },
        600: { $value: colors.semantic.success[600] },
        700: { $value: colors.semantic.success[700] },
      },
      warning: {
        $type: 'color',
        50: { $value: colors.semantic.warning[50] },
        100: { $value: colors.semantic.warning[100] },
        500: { $value: colors.semantic.warning[500] },
        600: { $value: colors.semantic.warning[600] },
        700: { $value: colors.semantic.warning[700] },
      },
      error: {
        $type: 'color',
        50: { $value: colors.semantic.error[50] },
        100: { $value: colors.semantic.error[100] },
        500: { $value: colors.semantic.error[500] },
        600: { $value: colors.semantic.error[600] },
        700: { $value: colors.semantic.error[700] },
      },
      info: {
        $type: 'color',
        50: { $value: colors.semantic.info[50] },
        100: { $value: colors.semantic.info[100] },
        500: { $value: colors.semantic.info[500] },
        600: { $value: colors.semantic.info[600] },
        700: { $value: colors.semantic.info[700] },
      },
    },
  },
  spacing: {
    $type: 'dimension',
    ...Object.fromEntries(
      Object.entries(spacing).map(([key, value]) => [key, { $value: value, $type: 'dimension' }])
    ),
  },
  typography: {
    fontFamilies: {
      display: { $value: fontFamilies.display, $type: 'fontFamily' },
      body: { $value: fontFamilies.body, $type: 'fontFamily' },
      mono: { $value: fontFamilies.mono, $type: 'fontFamily' },
    },
    fontWeights: Object.fromEntries(
      Object.entries(fontWeights).map(([key, value]) => [key, { $value: value, $type: 'fontWeight' }])
    ),
    lineHeights: Object.fromEntries(
      Object.entries(lineHeights).map(([key, value]) => [key, { $value: value, $type: 'lineHeight' }])
    ),
    letterSpacings: Object.fromEntries(
      Object.entries(letterSpacings).map(([key, value]) => [key, { $value: value, $type: 'letterSpacing' }])
    ),
    fontSizes: Object.fromEntries(
      Object.entries(typography).filter(([key]) => typeof typography[key as keyof typeof typography] === 'object' && 'value' in typography[key as keyof typeof typography])
        .map(([key, value]) => [key, { $value: (value as any).value, $type: 'fontSize' }])
    ),
  },
  borderRadius: {
    $type: 'borderRadius',
    ...Object.fromEntries(
      Object.entries(borderRadius).map(([key, value]) => [key, { $value: value, $type: 'borderRadius' }])
    ),
  },
  shadows: {
    $type: 'boxShadow',
    ...Object.fromEntries(
      Object.entries(shadows).map(([key, value]) => [key, { $value: value, $type: 'boxShadow' }])
    ),
  },
  motion: {
    durations: Object.fromEntries(
      Object.entries(durations).map(([key, value]) => [key, { $value: value, $type: 'duration' }])
    ),
    easings: Object.fromEntries(
      Object.entries(easings).map(([key, value]) => [key, { $value: value, $type: 'easing' }])
    ),
  },
  breakpoints: Object.fromEntries(
    Object.entries(breakpoints).map(([key, value]) => [key, { $value: value, $type: 'dimension' }])
  ),
  zIndex: Object.fromEntries(
    Object.entries(zIndex).map(([key, value]) => [key, { $value: value, $type: 'number' }])
  ),
} as const;