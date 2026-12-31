/**
 * RUTAPULSO Design Tokens - Z-Index Scale
 * Layering system for consistent stacking context
 * Source: docs/BRAND_DESIGN.md
 */

export const zIndex = {
  /** Base content */
  base: 0,

  /** Dropdown menus, select options */
  dropdown: 100,

  /** Sticky headers, tables */
  sticky: 200,

  /** Fixed headers, footers */
  fixed: 300,

  /** Modals, dialogs */
  modal: 400,

  /** Popovers, tooltips (above modals) */
  popover: 500,

  /** Tooltips (highest in normal flow) */
  tooltip: 600,

  /** Toast notifications (above everything) */
  toast: 700,

  /** Loading overlays, full-screen spinners */
  loading: 800,

  /** Tour/onboarding highlights */
  tour: 900,
} as const;

// Semantic aliases
export const semanticZIndex = {
  /** Page content */
  content: zIndex.base,

  /** Navigation bars, headers */
  nav: zIndex.fixed,

  /** Sidebar (fixed) */
  sidebar: zIndex.fixed,

  /** Mobile sidebar overlay */
  sidebarOverlay: zIndex.sticky,

  /** Dropdown menus */
  dropdown: zIndex.dropdown,

  /** Select/combobox options */
  select: zIndex.dropdown,

  /** Date picker, color picker */
  picker: zIndex.dropdown,

  /** Modal dialog */
  modal: zIndex.modal,

  /** Modal backdrop */
  modalBackdrop: zIndex.modal - 1,

  /** Drawer/sheet */
  drawer: zIndex.modal,

  /** Drawer backdrop */
  drawerBackdrop: zIndex.modal - 1,

  /** Popover menu */
  popover: zIndex.popover,

  /** Tooltip */
  tooltip: zIndex.tooltip,

  /** Toast container */
  toast: zIndex.toast,

  /** Global loading indicator */
  loading: zIndex.loading,

  /** Onboarding/tour */
  tour: zIndex.tour,
} as const;

// CSS Variable mappings
export const zIndexCssVariables = Object.fromEntries(
  Object.entries(zIndex).map(([key, value]) => [`--z-${key}`, String(value)])
) as Record<string, string>;

export const semanticZIndexCssVariables = {
  '--z-content': semanticZIndex.content,
  '--z-nav': semanticZIndex.nav,
  '--z-sidebar': semanticZIndex.sidebar,
  '--z-sidebar-overlay': semanticZIndex.sidebarOverlay,
  '--z-dropdown': semanticZIndex.dropdown,
  '--z-select': semanticZIndex.select,
  '--z-picker': semanticZIndex.picker,
  '--z-modal': semanticZIndex.modal,
  '--z-modal-backdrop': semanticZIndex.modalBackdrop,
  '--z-drawer': semanticZIndex.drawer,
  '--z-drawer-backdrop': semanticZIndex.drawerBackdrop,
  '--z-popover': semanticZIndex.popover,
  '--z-tooltip': semanticZIndex.tooltip,
  '--z-toast': semanticZIndex.toast,
  '--z-loading': semanticZIndex.loading,
  '--z-tour': semanticZIndex.tour,
} as const;

export type ZIndexKey = keyof typeof zIndex;

// =============================================================================
// STACKING CONTEXT NOTES
// =============================================================================

/**
 * STACKING CONTEXT RULES:
 *
 * 1. Each z-index tier creates a new stacking context when positioned
 * 2. Children cannot escape their parent's stacking context
 * 3. Order within same context: later DOM = higher
 * 4. Use semantic aliases, not raw numbers
 *
 * EXAMPLE USAGE:
 *
 * .header { z-index: var(--z-nav); }           // 300
 * .sidebar { z-index: var(--z-sidebar); }       // 300
 * .sidebar-overlay { z-index: var(--z-sidebar-overlay); } // 200
 * .dropdown-menu { z-index: var(--z-dropdown); } // 100
 * .modal { z-index: var(--z-modal); }           // 400
 * .modal-backdrop { z-index: var(--z-modal-backdrop); } // 399
 * .toast { z-index: var(--z-toast); }           // 700
 * .tooltip { z-index: var(--z-tooltip); }       // 600
 */