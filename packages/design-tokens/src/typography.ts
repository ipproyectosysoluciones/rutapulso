/**
 * RUTAPULSO Design Tokens - Typography
 * Fonts: Space Grotesk (Headlines), Inter (Body/UI), JetBrains Mono (Code)
 * Source: docs/BRAND_DESIGN.md
 */

// =============================================================================
// FONT FAMILIES
// =============================================================================

export const fontFamilies = {
  /** Space Grotesk - Headlines, Buttons, Labels */
  display: '"Space Grotesk", system-ui, sans-serif',
  /** Inter - Body, UI, Data, Code */
  body: '"Inter", system-ui, sans-serif',
  /** JetBrains Mono - Code, VINs, plates, numbers */
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
} as const;

// CSS Variable mappings
export const fontFamilyCssVariables = {
  '--font-display': fontFamilies.display,
  '--font-body': fontFamilies.body,
  '--font-mono': fontFamilies.mono,
} as const;

// =============================================================================
// FONT WEIGHTS
// =============================================================================

export const fontWeights = {
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

// =============================================================================
// LINE HEIGHTS
// =============================================================================

export const lineHeights = {
  none: 1,
  tight: 1.1,
  snug: 1.2,
  normal: 1.5,
  relaxed: 1.6,
  loose: 2,
} as const;

// =============================================================================
// LETTER SPACING
// =============================================================================

export const letterSpacings = {
  tighter: '-0.02em',
  tight: '-0.01em',
  normal: '0',
  wide: '0.01em',
  wider: '0.02em',
  widest: '0.05em',
} as const;

// =============================================================================
// FONT SIZES (Responsive with clamp)
// =============================================================================

export const fontSizes = {
  // Display / Hero
  display: {
    mobile: 'clamp(2.5rem, 5vw, 4rem)',
    tablet: 'clamp(3rem, 5vw, 5rem)',
    desktop: 'clamp(3.5rem, 5vw, 6rem)',
    lineHeight: lineHeights.tight,
    letterSpacing: letterSpacings.tighter,
    weight: fontWeights.bold,
    family: fontFamilies.display,
  },

  // Headings
  h1: {
    mobile: 'clamp(1.75rem, 4vw, 2.5rem)',
    tablet: 'clamp(2rem, 4vw, 3rem)',
    desktop: 'clamp(2.25rem, 4vw, 3.5rem)',
    lineHeight: lineHeights.tight,
    letterSpacing: letterSpacings.tighter,
    weight: fontWeights.semibold,
    family: fontFamilies.display,
  },

  h2: {
    mobile: 'clamp(1.5rem, 3vw, 2rem)',
    tablet: 'clamp(1.75rem, 3vw, 2.25rem)',
    desktop: 'clamp(1.75rem, 3vw, 2.5rem)',
    lineHeight: lineHeights.snug,
    letterSpacing: letterSpacings.tight,
    weight: fontWeights.semibold,
    family: fontFamilies.display,
  },

  h3: {
    value: '1.25rem',
    lineHeight: lineHeights.snug,
    letterSpacing: letterSpacings.tight,
    weight: fontWeights.medium,
    family: fontFamilies.display,
  },

  h4: {
    value: '1.125rem',
    lineHeight: '1.3',
    weight: fontWeights.medium,
    family: fontFamilies.display,
  },

  // Body
  'body-lg': {
    value: '1.125rem',
    lineHeight: lineHeights.normal,
    weight: fontWeights.normal,
    family: fontFamilies.body,
  },

  body: {
    value: '1rem',
    lineHeight: lineHeights.normal,
    weight: fontWeights.normal,
    family: fontFamilies.body,
  },

  'body-sm': {
    value: '0.875rem',
    lineHeight: lineHeights.normal,
    weight: fontWeights.normal,
    family: fontFamilies.body,
  },

  caption: {
    value: '0.75rem',
    lineHeight: '1.4',
    letterSpacing: letterSpacings.wide,
    weight: fontWeights.medium,
    family: fontFamilies.body,
  },

  // Monospace / Data
  mono: {
    value: '0.875rem',
    lineHeight: lineHeights.relaxed,
    weight: fontWeights.medium,
    family: fontFamilies.mono,
  },

  // UI Elements
  button: {
    value: '0.875rem',
    lineHeight: '1',
    weight: fontWeights.medium,
    family: fontFamilies.display,
  },

  label: {
    value: '0.75rem',
    lineHeight: '1.4',
    weight: fontWeights.medium,
    family: fontFamilies.body,
  },

  overline: {
    value: '0.75rem',
    lineHeight: '1.4',
    letterSpacing: letterSpacings.widest,
    weight: fontWeights.semibold,
    family: fontFamilies.display,
    textTransform: 'uppercase' as const,
  },
} as const;

// =============================================================================
// SEMANTIC TYPOGRAPHY ALIASES
// =============================================================================

export const semanticTypography = {
  // Page/Section headers
  pageTitle: fontSizes.h1,
  sectionTitle: fontSizes.h2,
  subsectionTitle: fontSizes.h3,
  cardTitle: fontSizes.h4,

  // Body text
  lead: fontSizes['body-lg'],
  body: fontSizes.body,
  bodySmall: fontSizes['body-sm'],
  caption: fontSizes.caption,

  // Interactive
  button: fontSizes.button,
  label: fontSizes.label,
  input: fontSizes.body,

  // Data/Numbers
  data: fontSizes.mono,
  metric: {
    ...fontSizes.h1,
    family: fontFamilies.display,
    weight: fontWeights.bold,
    tabularNums: true,
  },

  // Code
  code: fontSizes.mono,
  pre: fontSizes.mono,
} as const;

// =============================================================================
// CSS VARIABLE MAPPINGS
// =============================================================================

export const typographyCssVariables = {
  // Families
  '--font-display': fontFamilies.display,
  '--font-body': fontFamilies.body,
  '--font-mono': fontFamilies.mono,

  // Weights
  '--font-weight-light': fontWeights.light,
  '--font-weight-normal': fontWeights.normal,
  '--font-weight-medium': fontWeights.medium,
  '--font-weight-semibold': fontWeights.semibold,
  '--font-weight-bold': fontWeights.bold,

  // Line heights
  '--line-height-none': lineHeights.none,
  '--line-height-tight': lineHeights.tight,
  '--line-height-snug': lineHeights.snug,
  '--line-height-normal': lineHeights.normal,
  '--line-height-relaxed': lineHeights.relaxed,
  '--line-height-loose': lineHeights.loose,

  // Letter spacing
  '--letter-spacing-tighter': letterSpacings.tighter,
  '--letter-spacing-tight': letterSpacings.tight,
  '--letter-spacing-normal': letterSpacings.normal,
  '--letter-spacing-wide': letterSpacings.wide,
  '--letter-spacing-wider': letterSpacings.wider,
  '--letter-spacing-widest': letterSpacings.widest,
} as const;

// =============================================================================
// GOOGLE FONTS IMPORT (for reference)
// =============================================================================

export const googleFontsImport = {
  url: 'https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300..700&family=Inter:wght@300..700&family=JetBrains+Mono:wght@400;500&display=swap',
  preload: [
    'https://fonts.gstatic.com/s/spacegrotesk/v16/space-grotesk-latin-300.woff2',
    'https://fonts.gstatic.com/s/spacegrotesk/v16/space-grotesk-latin-400.woff2',
    'https://fonts.gstatic.com/s/spacegrotesk/v16/space-grotesk-latin-500.woff2',
    'https://fonts.gstatic.com/s/spacegrotesk/v16/space-grotesk-latin-600.woff2',
    'https://fonts.gstatic.com/s/spacegrotesk/v16/space-grotesk-latin-700.woff2',
    'https://fonts.gstatic.com/s/inter/v18/inter-latin-300.woff2',
    'https://fonts.gstatic.com/s/inter/v18/inter-latin-400.woff2',
    'https://fonts.gstatic.com/s/inter/v18/inter-latin-500.woff2',
    'https://fonts.gstatic.com/s/inter/v18/inter-latin-600.woff2',
    'https://fonts.gstatic.com/s/inter/v18/inter-latin-700.woff2',
  ],
} as const;

export type FontFamilyKey = keyof typeof fontFamilies;
export type FontSizeKey = keyof typeof fontSizes;