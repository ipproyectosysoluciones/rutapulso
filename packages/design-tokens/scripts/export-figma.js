/**
 * Export design tokens for Figma Tokens Studio
 * Generates figma-tokens.json compatible with Tokens Studio plugin
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '../..');
const DIST = resolve(ROOT, 'dist');

async function exportFigma() {
  console.log('🎨 Exporting Figma tokens...');

  // Ensure dist directory exists
  if (!existsSync(DIST)) {
    mkdirSync(DIST, { recursive: true });
  }

  // Read source tokens
  const { colors } = await import('../src/colors.ts');
  const { spacing } = await import('../src/spacing.ts');
  const { typography, fontFamilies, fontWeights, lineHeights, letterSpacings } = await import('../src/typography.ts');
  const { borderRadius } = await import('../src/border-radius.ts');
  const { shadows } = await import('../src/shadows.ts');
  const { durations, easings } = await import('../src/motion.ts');
  const { breakpoints } = await import('../src/breakpoints.ts');
  const { zIndex } = await import('../src/z-index.ts');

  const figmaTokens = {
    $themes: ['light', 'dark'],
    $metadata: {
      tokenSetOrder: ['light', 'dark'],
      version: '1.0.0',
      name: 'RUTAPULSO Design System',
      description: 'Design tokens for RUTAPULSO fleet management platform',
      generatedAt: new Date().toISOString(),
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
      $type: 'spacing',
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
        Object.entries(typography)
          .filter(([key]) => typeof typography[key as keyof typeof typography] === 'object' && 'value' in typography[key as keyof typeof typography])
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
  };

  // Write Figma tokens
  writeFileSync(
    resolve(DIST, 'figma-tokens.json'),
    JSON.stringify(figmaTokens, null, 2)
  );

  console.log('✅ Generated dist/figma-tokens.json');
  console.log('📋 Import in Figma: Tokens Studio → Import → Select figma-tokens.json');
  console.log('🎉 Figma export complete!');
}

exportFigma().catch(console.error);