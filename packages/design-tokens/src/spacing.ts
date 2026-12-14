/**
 * RUTAPULSO Design Tokens - Spacing
 * Base scale: 4px (0.25rem)
 * Source: docs/BRAND_DESIGN.md
 */

export const spacing = {
  0: '0',
  1: '4px',    // 0.25rem
  2: '8px',    // 0.5rem
  3: '12px',   // 0.75rem
  4: '16px',   // 1rem - BASE
  5: '20px',   // 1.25rem
  6: '24px',   // 1.5rem
  8: '32px',   // 2rem
  10: '40px',  // 2.5rem
  12: '48px',  // 3rem
  16: '64px',  // 4rem
  20: '80px',  // 5rem
  24: '96px',  // 6rem
} as const;

// Semantic spacing aliases
export const semanticSpacing = {
  /** Base unit (4px) */
  unit: spacing[1],

  /** Component internal padding */
  xs: spacing[1],    // 4px
  sm: spacing[2],    // 8px
  md: spacing[4],    // 16px
  lg: spacing[6],    // 24px
  xl: spacing[8],    // 32px
  '2xl': spacing[10], // 40px

  /** Layout gaps */
  gap: {
    none: spacing[0],
    xs: spacing[1],    // 4px
    sm: spacing[2],    // 8px
    md: spacing[4],    // 16px
    lg: spacing[6],    // 24px
    xl: spacing[8],    // 32px
    '2xl': spacing[12], // 48px
  },

  /** Page/section spacing */
  section: {
    sm: spacing[8],    // 32px
    md: spacing[12],   // 48px
    lg: spacing[16],   // 64px
    xl: spacing[20],   // 80px
  },

  /** Container padding */
  container: {
    mobile: spacing[4],   // 16px
    tablet: spacing[6],   // 24px
    desktop: spacing[8],  // 32px
  },

  /** Component-specific */
  component: {
    cardPadding: spacing[6],      // 24px
    cardGap: spacing[6],          // 24px
    formFieldGap: spacing[4],     // 16px
    formGroupGap: spacing[6],     // 24px
    buttonGap: spacing[2],        // 8px
    inputPadding: spacing[2],     // 8px (vertical) + spacing[3] (horizontal)
    badgePadding: '4px 8px',      // spacing[1] + spacing[2]
  },

  /** Layout dimensions */
  layout: {
    headerHeight: '64px',
    sidebarWidth: '280px',
    sidebarCollapsedWidth: '72px',
    fabSize: '56px',
    modalMaxWidth: '560px',
    drawerWidth: '384px',
  },
} as const;

// CSS Variable mappings
export const spacingCssVariables = Object.fromEntries(
  Object.entries(spacing).map(([key, value]) => [`--space-${key}`, value])
) as Record<string, string>;

export const semanticSpacingCssVariables = {
  '--space-unit': semanticSpacing.unit,
  '--space-xs': semanticSpacing.xs,
  '--space-sm': semanticSpacing.sm,
  '--space-md': semanticSpacing.md,
  '--space-lg': semanticSpacing.lg,
  '--space-xl': semanticSpacing.xl,
  '--space-2xl': semanticSpacing['2xl'],
} as const;

export type SpacingScale = typeof spacing;
export type SpacingKey = keyof typeof spacing;