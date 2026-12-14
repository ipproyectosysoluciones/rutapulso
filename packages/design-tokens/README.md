# @rutapulso/design-tokens

Design tokens for RUTAPULSO platform - Colors, spacing, typography, shadows, motion, breakpoints, z-index.

## 📦 Installation

```bash
# From repository root
pnpm add @rutapulso/design-tokens
```

## 🚀 Usage

### CSS Variables (Recommended)

Import in your global CSS:

```css
@import '@rutapulso/design-tokens/css-variables.css';
```

Then use in your styles:

```css
.my-component {
  background-color: var(--color-navy-950);
  color: var(--color-white);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  transition: all var(--duration-normal) var(--ease-out);
}
```

### TypeScript/JavaScript

```typescript
import {
  colors,
  spacing,
  typography,
  shadows,
  motion,
  breakpoints,
  zIndex,
  designTokens,      // Complete token object
  tailwindTheme,     // Ready for Tailwind 4 config
  figmaTokens,       // For Figma Tokens Studio
} from '@rutapulso/design-tokens';

// Use individual tokens
const primaryColor = colors.brand.navy[950]; // '#0F172A'
const spacingMd = spacing[4]; // '16px'
const fontSizeH1 = typography.h1.mobile; // 'clamp(1.75rem, 4vw, 2.5rem)'
```

### Tailwind CSS 4

```css
@import 'tailwindcss';
@import '@rutapulso/design-tokens/css-variables.css';

@theme {
  /* Colors automatically mapped from CSS variables */
  --color-navy-950: var(--color-navy-950);
  --color-amber-500: var(--color-amber-500);
  /* ... all tokens available */

  /* Or use the pre-built theme object */
  /* Requires PostCSS plugin for object spreading */
}
```

## 🎨 Token Categories

| Category | File | Description |
|----------|------|-------------|
| **Colors** | `colors.ts` | Brand (Navy/Amber), Semantic (Success/Warning/Error/Info), Component-specific |
| **Spacing** | `spacing.ts` | 4px base scale, semantic aliases, container widths |
| **Typography** | `typography.ts` | Font families, sizes (clamp), weights, line heights |
| **Border Radius** | `border-radius.ts` | Scale + semantic aliases |
| **Shadows** | `shadows.ts` | Elevation scale, brand shadows, semantic aliases |
| **Motion** | `motion.ts` | Durations, easings, component patterns, reduced motion |
| **Breakpoints** | `breakpoints.ts` | Mobile-first, container queries, media queries |
| **Z-Index** | `z-index.ts` | Layering system with semantic aliases |

## 🌙 Dark Mode

Automatic via `[data-theme="dark"]` attribute:

```html
<html data-theme="dark">
```

Or toggle via JavaScript:

```typescript
document.documentElement.setAttribute('data-theme', 'dark');
localStorage.setItem('theme', 'dark');
```

## ♿ Accessibility

- **WCAG 2.1 AA** compliant contrast ratios
- **Reduced motion** support via `prefers-reduced-motion`
- **High contrast** support via `prefers-contrast`
- **Focus visible** rings on all interactive elements
- **Color contrast verified** (see `colors.ts` contrastRatios)

## 📱 Responsive Breakpoints

```typescript
// Mobile-first
xs: 480px   // Extra small phones
sm: 640px   // Phones
md: 768px   // Tablets
lg: 1024px  // Laptops
xl: 1280px  // Desktops
2xl: 1536px // Large desktops
```

## 🔧 Development

```bash
# Type check
pnpm typecheck

# Format
pnpm format

# Lint
pnpm lint

# Build (generates declaration files)
pnpm build

# Export for Figma
pnpm tokens:figma
```

## 📊 Figma Integration

Export tokens for Figma Tokens Studio:

```bash
pnpm tokens:figma
```

Outputs `figma-tokens.json` compatible with [Tokens Studio for Figma](https://tokens.studio/).

## 📄 License

Proprietary - RUTAPULSO Team