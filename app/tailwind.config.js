/**
 * Holds no colour values. Every role below resolves to a CSS variable that
 * `src/design/themes.ts` fills from `src/design/tokens.ts`, the single source
 * of truth. That is why `dark:` never appears on a colour class: the variable
 * already carries the active scheme.
 */

const COLOR_ROLES = [
  'surface',
  'surface-container-lowest',
  'surface-container-low',
  'surface-container',
  'surface-container-high',
  'on-surface',
  'on-surface-variant',
  'outline',
  'outline-variant',
  'primary',
  'on-primary',
  'primary-container',
  'on-primary-container',
  'error',
  'on-error',
  'success',
  'on-success',
  'warning',
  'on-warning',
  'status-success-fg',
  'status-success-bg',
  'status-success-border',
  'status-success-icon',
  'status-warning-fg',
  'status-warning-bg',
  'status-warning-border',
  'status-warning-icon',
  'status-danger-fg',
  'status-danger-bg',
  'status-danger-border',
  'status-danger-icon',
  'status-info-fg',
  'status-info-bg',
  'status-info-border',
  'status-info-icon',
  'status-neutral-fg',
  'status-neutral-bg',
  'status-neutral-border',
  'status-neutral-icon',
  'icon-default',
  'control-focus',
  'control-hover',
  'control-pressed',
  'control-disabled-bg',
  'control-disabled-fg',
  'control-selected-bg',
  'control-selected-fg',
  'control-primary-hover',
  'control-primary-pressed',
  'notification-bg',
  'notification-fg',
  'chart-series',
  'chart-grid',
  'media-on-overlay',
  'media-overlay',
  'qr-paper',
  'qr-ink',
];

const colors = Object.fromEntries(
  COLOR_ROLES.map((role) => [role, `rgb(var(--color-${role}) / <alpha-value>)`]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  // NativeWind's web runtime throws if darkMode is 'media' when styles inject
  // asynchronously into <head>; colour variables are supplied by themes.ts.
  darkMode: 'class',
  theme: {
    extend: {
      colors,
      fontSize: {
        'display-xl': ['58px', { lineHeight: '64px', letterSpacing: '-0.035em' }],
        'display-lg': ['36px', { lineHeight: '42px', letterSpacing: '-0.025em' }],
        'display-sm': ['24px', { lineHeight: '32px', letterSpacing: '-0.01em' }],
        'headline-md': ['20px', { lineHeight: '28px' }],
        'body-lg': ['18px', { lineHeight: '28px' }],
        'body-md': ['16px', { lineHeight: '24px' }],
        'label-md': ['14px', { lineHeight: '20px' }],
        'label-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.05em' }],
        'numeric-lg': ['28px', { lineHeight: '36px' }],
      },
      borderRadius: {
        DEFAULT: '0.5rem',
        md: '0.75rem',
        lg: '1rem',
        xl: '1.5rem',
        card: '10px',
        ctl: '8px',
        full: '9999px',
      },
      spacing: {
        'container-padding': '20px',
        gutter: '16px',
        'touch-target-min': '48px',
        'cta-height': '52px',
        'bottom-nav-height': '72px',
      },
      maxWidth: {
        // Reading width for detail/form/ticket screens on desktop web.
        content: '800px',
        // Browse width for the Explore and management grids.
        wide: '1280px',
      },
      fontFamily: {
        sans: ['BeVietnamPro_400Regular'],
        medium: ['BeVietnamPro_500Medium'],
        semibold: ['BeVietnamPro_600SemiBold'],
        bold: ['BeVietnamPro_700Bold'],
        // Display voice for headings and the wordmark; body stays Be Vietnam Pro.
        display: ['SpaceGrotesk_700Bold'],
        'display-medium': ['SpaceGrotesk_500Medium'],
        // Ticket codes only, per DESIGN.md (read/typed when a scanner fails).
        mono: ['JetBrainsMono_500Medium'],
      },
    },
  },
  plugins: [],
};
