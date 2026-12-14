/**
 * Build script for design tokens
 * Generates JSON, CSS variables, and Tailwind config from TypeScript source
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '../..');
const SRC = resolve(ROOT, 'src');
const DIST = resolve(ROOT, 'dist');

async function build() {
  console.log('🔨 Building design tokens...');

  // Ensure dist directory exists
  if (!existsSync(DIST)) {
    mkdirSync(DIST, { recursive: true });
  }

  // Read source tokens
  const colors = await import('../src/colors.ts');
  const spacing = await import('../src/spacing.ts');
  const typography = await import('../src/typography.ts');
  const borderRadius = await import('../src/border-radius.ts');
  const shadows = await import('../src/shadows.ts');
  const motion = await import('../src/motion.ts');
  const breakpoints = await import('../src/breakpoints.ts');
  const zIndex = await import('../src/z-index.ts');

  // Generate combined tokens object
  const tokens = {
    version: '1.0.0',
    name: 'RUTAPULSO',
    generatedAt: new Date().toISOString(),
    colors: colors.colors,
    spacing: spacing.spacing,
    semanticSpacing: spacing.semanticSpacing,
    typography: typography.typography,
    semanticTypography: typography.semanticTypography,
    fontFamilies: typography.fontFamilies,
    fontWeights: typography.fontWeights,
    lineHeights: typography.lineHeights,
    letterSpacings: typography.letterSpacings,
    borderRadius: borderRadius.borderRadius,
    semanticBorderRadius: borderRadius.semanticBorderRadius,
    shadows: shadows.shadows,
    semanticShadows: shadows.semanticShadows,
    motion: motion.motion,
    durations: motion.durations,
    easings: motion.easings,
    motionPatterns: motion.motionPatterns,
    componentMotion: motion.componentMotion,
    breakpoints: breakpoints.breakpoints,
    semanticBreakpoints: breakpoints.semanticBreakpoints,
    containerMaxWidths: breakpoints.containerMaxWidths,
    zIndex: zIndex.zIndex,
    semanticZIndex: zIndex.semanticZIndex,
  };

  // Write JSON
  writeFileSync(
    resolve(DIST, 'tokens.json'),
    JSON.stringify(tokens, null, 2)
  );

  console.log('✅ Generated dist/tokens.json');

  // Generate CSS variables (already have css-variables.css, but generate from tokens too)
  const cssVars = generateCssVariables(tokens);
  writeFileSync(
    resolve(DIST, 'css-variables.css'),
    cssVars
  );

  console.log('✅ Generated dist/css-variables.css');

  // Generate Tailwind config
  const tailwindConfig = generateTailwindConfig(tokens);
  writeFileSync(
    resolve(DIST, 'tailwind.config.js'),
    tailwindConfig
  );

  console.log('✅ Generated dist/tailwind.config.js');

  console.log('🎉 Build complete!');
}

function generateCssVariables(tokens: any): string {
  let css = '/**\n * RUTAPULSO Design Tokens - CSS Variables\n * Auto-generated - DO NOT EDIT\n */\n\n';

  // Light theme
  css += ':root,\n[data-theme="light"] {\n';
  css += formatCssVariables(flattenTokens(tokens.colors.brand), 'color');
  css += formatCssVariables(flattenTokens(tokens.colors.semantic), 'color');
  css += formatCssVariables(flattenTokens(tokens.colors.neutral), 'color');
  css += formatCssVariables(tokens.spacing, 'space');
  css += formatCssVariables(tokens.borderRadius, 'radius');
  css += formatCssVariables(tokens.shadows, 'shadow');
  css += formatCssVariables(tokens.durations, 'duration');
  css += formatCssVariables(tokens.easings, 'ease');
  css += formatCssVariables(tokens.breakpoints, 'breakpoint');
  css += formatCssVariables(tokens.containerMaxWidths, 'container');
  css += formatCssVariables(tokens.zIndex, 'z');
  css += '}\n\n';

  // Dark theme
  css += '[data-theme="dark"] {\n';
  // Invert colors for dark mode
  css += generateDarkModeVariables(tokens);
  css += '}\n\n';

  // Reduced motion
  css += '@media (prefers-reduced-motion: reduce) {\n';
  css += '  *, *::before, *::after {\n';
  css += '    animation-duration: 0.01ms !important;\n';
  css += '    animation-iteration-count: 1 !important;\n';
  css += '    transition-duration: 0.01ms !important;\n';
  css += '    scroll-behavior: auto !important;\n';
  css += '  }\n';
  css += '}\n';

  return css;
}

function generateDarkModeVariables(tokens: any): string {
  // Simplified - in reality would use the darkCssVariables from colors.ts
  let css = '';

  // Navy inverted
  const navyKeys = Object.keys(tokens.colors.brand.navy);
  navyKeys.forEach(key => {
    const idx = navyKeys.indexOf(key);
    const invertedKey = navyKeys[navyKeys.length - 1 - idx];
    css += `  --color-navy-${key}: var(--color-navy-${invertedKey});\n`;
  });

  // Amber lighter
  css += '  --color-amber-500: #FBBF24;\n';
  css += '  --color-amber-600: #FBBF24;\n';

  // Semantic lighter
  css += '  --color-success-500: #34D399;\n';
  css += '  --color-warning-500: #FBBF24;\n';
  css += '  --color-error-500: #F87171;\n';
  css += '  --color-info-500: #60A5FA;\n';

  // Surfaces
  css += '  --color-surface-primary: #0F172A;\n';
  css += '  --color-surface-secondary: #111827;\n';
  css += '  --color-surface-tertiary: #1E293B;\n';

  // Text
  css += '  --color-text-primary: #FFFFFF;\n';
  css += '  --color-text-secondary: #94A3B8;\n';
  css += '  --color-text-muted: #64748B;\n';
  css += '  --color-text-inverse: #0F172A;\n';
  css += '  --color-text-link: #93C5FD;\n';

  // Backgrounds
  css += '  --color-bg-primary: #0F172A;\n';
  css += '  --color-bg-secondary: #111827;\n';
  css += '  --color-bg-tertiary: #1E293B;\n';

  return css;
}

function flattenTokens(obj: any, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}-${key}` : key;
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      Object.assign(result, flattenTokens(value, newKey));
    } else {
      result[newKey] = String(value);
    }
  }
  return result;
}

function formatCssVariables(tokens: Record<string, string>, prefix: string): string {
  let css = '';
  for (const [key, value] of Object.entries(tokens)) {
    css += `  --${prefix}-${key}: ${value};\n`;
  }
  return css;
}

function generateTailwindConfig(tokens: any): string {
  return `/**
 * RUTAPULSO Tailwind Config - Auto-generated from design tokens
 * Copy to your project's tailwind.config.js
 */

export default {
  theme: {
    extend: {
      colors: {
        navy: {
          50: '${tokens.colors.brand.navy[50]}',
          100: '${tokens.colors.brand.navy[100]}',
          200: '${tokens.colors.brand.navy[200]}',
          300: '${tokens.colors.brand.navy[300]}',
          400: '${tokens.colors.brand.navy[400]}',
          500: '${tokens.colors.brand.navy[500]}',
          600: '${tokens.colors.brand.navy[600]}',
          700: '${tokens.colors.brand.navy[700]}',
          800: '${tokens.colors.brand.navy[800]}',
          900: '${tokens.colors.brand.navy[900]}',
          950: '${tokens.colors.brand.navy[950]}',
        },
        amber: {
          50: '${tokens.colors.brand.amber[50]}',
          100: '${tokens.colors.brand.amber[100]}',
          200: '${tokens.colors.brand.amber[200]}',
          300: '${tokens.colors.brand.amber[300]}',
          400: '${tokens.colors.brand.amber[400]}',
          500: '${tokens.colors.brand.amber[500]}',
          600: '${tokens.colors.brand.amber[600]}',
          700: '${tokens.colors.brand.amber[700]}',
          800: '${tokens.colors.brand.amber[800]}',
          900: '${tokens.colors.brand.amber[900]}',
        },
        success: {
          50: '${tokens.colors.semantic.success[50]}',
          100: '${tokens.colors.semantic.success[100]}',
          500: '${tokens.colors.semantic.success[500]}',
          600: '${tokens.colors.semantic.success[600]}',
          700: '${tokens.colors.semantic.success[700]}',
        },
        warning: {
          50: '${tokens.colors.semantic.warning[50]}',
          100: '${tokens.colors.semantic.warning[100]}',
          500: '${tokens.colors.semantic.warning[500]}',
          600: '${tokens.colors.semantic.warning[600]}',
          700: '${tokens.colors.semantic.warning[700]}',
        },
        error: {
          50: '${tokens.colors.semantic.error[50]}',
          100: '${tokens.colors.semantic.error[100]}',
          500: '${tokens.colors.semantic.error[500]}',
          600: '${tokens.colors.semantic.error[600]}',
          700: '${tokens.colors.semantic.error[700]}',
        },
        info: {
          50: '${tokens.colors.semantic.info[50]}',
          100: '${tokens.colors.semantic.info[100]}',
          500: '${tokens.colors.semantic.info[500]}',
          600: '${tokens.colors.semantic.info[600]}',
          700: '${tokens.colors.semantic.info[700]}',
        },
      },
      fontFamily: {
        display: ['${tokens.fontFamilies.display}'],
        body: ['${tokens.fontFamilies.body}'],
        mono: ['${tokens.fontFamilies.mono}'],
      },
      spacing: ${JSON.stringify(Object.fromEntries(
        Object.entries(tokens.spacing).map(([k, v]) => [k, v])
      ), null, 6)},
      borderRadius: ${JSON.stringify(Object.fromEntries(
        Object.entries(tokens.borderRadius).map(([k, v]) => [k, v])
      ), null, 6)},
      boxShadow: ${JSON.stringify(Object.fromEntries(
        Object.entries(tokens.shadows).map(([k, v]) => [k, v])
      ), null, 6)},
      transitionDuration: ${JSON.stringify(Object.fromEntries(
        Object.entries(tokens.durations).map(([k, v]) => [k, v])
      ), null, 6)},
      transitionTimingFunction: ${JSON.stringify(Object.fromEntries(
        Object.entries(tokens.easings).map(([k, v]) => [k, v])
      ), null, 6)},
      screens: ${JSON.stringify(Object.fromEntries(
        Object.entries(tokens.breakpoints).map(([k, v]) => [k, v])
      ), null, 6)},
      zIndex: ${JSON.stringify(Object.fromEntries(
        Object.entries(tokens.zIndex).map(([k, v]) => [k, v])
      ), null, 6)},
    },
  },
};`;
}

build().catch(console.error);