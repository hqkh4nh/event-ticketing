/** Semantic colors shared by NativeWind and React Native. */
export type ColorRole =
  | 'surface'
  | 'surface-container-lowest'
  | 'surface-container-low'
  | 'surface-container'
  | 'surface-container-high'
  | 'on-surface'
  | 'on-surface-variant'
  | 'outline'
  | 'outline-variant'
  | 'primary'
  | 'on-primary'
  | 'primary-container'
  | 'on-primary-container'
  | 'error'
  | 'on-error'
  | 'success'
  | 'on-success'
  | 'warning'
  | 'on-warning'
  | 'status-success-fg'
  | 'status-success-bg'
  | 'status-success-border'
  | 'status-success-icon'
  | 'status-warning-fg'
  | 'status-warning-bg'
  | 'status-warning-border'
  | 'status-warning-icon'
  | 'status-danger-fg'
  | 'status-danger-bg'
  | 'status-danger-border'
  | 'status-danger-icon'
  | 'status-info-fg'
  | 'status-info-bg'
  | 'status-info-border'
  | 'status-info-icon'
  | 'status-neutral-fg'
  | 'status-neutral-bg'
  | 'status-neutral-border'
  | 'status-neutral-icon'
  | 'icon-default'
  | 'control-focus'
  | 'control-hover'
  | 'control-pressed'
  | 'control-disabled-bg'
  | 'control-disabled-fg'
  | 'control-selected-bg'
  | 'control-selected-fg'
  | 'control-primary-hover'
  | 'control-primary-pressed'
  | 'notification-bg'
  | 'notification-fg'
  | 'chart-revenue'
  | 'chart-tickets'
  | 'chart-grid'
  | 'media-on-overlay'
  | 'media-overlay'
  | 'qr-paper'
  | 'qr-ink';

export type Palette = Record<ColorRole, string>;

const light: Palette = {
  surface: '#f4f5f8',
  'surface-container-lowest': '#ffffff',
  'surface-container-low': '#eff0f5',
  'surface-container': '#e9ebf2',
  'surface-container-high': '#dfe2ec',
  'on-surface': '#181a22',
  'on-surface-variant': '#535a69',
  outline: '#737986',
  'outline-variant': '#d6d9e2',

  primary: '#ad3929',
  'on-primary': '#ffffff',
  'primary-container': '#f9e9e6',
  'on-primary-container': '#8b2d20',

  error: '#a12f4a',
  'on-error': '#ffffff',

  success: '#176145',
  'on-success': '#ffffff',

  warning: '#634d19',
  'on-warning': '#ffffff',

  'status-success-fg': '#225c46',
  'status-success-bg': '#e7f2ec',
  'status-success-border': '#638674',
  'status-success-icon': '#2a6a52',
  'status-warning-fg': '#674b18',
  'status-warning-bg': '#f6efd9',
  'status-warning-border': '#a07e3d',
  'status-warning-icon': '#74551d',
  'status-danger-fg': '#8b3347',
  'status-danger-bg': '#f8e8ec',
  'status-danger-border': '#ab6b7f',
  'status-danger-icon': '#9a3b51',
  'status-info-fg': '#254c69',
  'status-info-bg': '#e6eff7',
  'status-info-border': '#63839e',
  'status-info-icon': '#315d7d',
  'status-neutral-fg': '#485160',
  'status-neutral-bg': '#e9ebf2',
  'status-neutral-border': '#777f8e',
  'status-neutral-icon': '#535d6d',
  'icon-default': '#535a69',
  'control-focus': '#444e96',
  'control-hover': '#e9ebf2',
  'control-pressed': '#dfe2ec',
  'control-disabled-bg': '#e9ebf2',
  'control-disabled-fg': '#535a69',
  'control-selected-bg': '#f9e9e6',
  'control-selected-fg': '#8b2d20',
  'control-primary-hover': '#962e20',
  'control-primary-pressed': '#87291d',
  'notification-bg': '#e6eff7',
  'notification-fg': '#254c69',
  'chart-revenue': '#4d5b9e',
  'chart-tickets': '#39767a',
  'chart-grid': '#d6d9e2',
  'media-on-overlay': '#ffffff',
  'media-overlay': '#000000',
  'qr-paper': '#ffffff',
  'qr-ink': '#000000',
};

const dark: Palette = {
  surface: '#111216',
  'surface-container-lowest': '#1b1d23',
  'surface-container-low': '#17191f',
  'surface-container': '#272a32',
  'surface-container-high': '#30333e',
  'on-surface': '#f4f5f7',
  'on-surface-variant': '#b0b4c1',
  outline: '#7a7f8b',
  'outline-variant': '#363943',

  primary: '#ff7057',
  'on-primary': '#191418',
  'primary-container': '#302327',
  'on-primary-container': '#ffafa1',

  error: '#ffabb9',
  'on-error': '#421d2a',

  success: '#a2e3c2',
  'on-success': '#153b2c',

  warning: '#f1d695',
  'on-warning': '#352a13',

  'status-success-fg': '#b1ddc7',
  'status-success-bg': '#20362e',
  'status-success-border': '#639282',
  'status-success-icon': '#9dd3b6',
  'status-warning-fg': '#ebd29b',
  'status-warning-bg': '#392f21',
  'status-warning-border': '#9a804d',
  'status-warning-icon': '#e0bd79',
  'status-danger-fg': '#f0b2bf',
  'status-danger-bg': '#3b2630',
  'status-danger-border': '#a96e80',
  'status-danger-icon': '#eea1b3',
  'status-info-fg': '#b9d8ef',
  'status-info-bg': '#213345',
  'status-info-border': '#698aa7',
  'status-info-icon': '#a4c9e7',
  'status-neutral-fg': '#c5c9d4',
  'status-neutral-bg': '#272a32',
  'status-neutral-border': '#717787',
  'status-neutral-icon': '#b0b4c1',
  'icon-default': '#b0b4c1',
  'control-focus': '#a5aff0',
  'control-hover': '#272a32',
  'control-pressed': '#30333e',
  'control-disabled-bg': '#272a32',
  'control-disabled-fg': '#b0b4c1',
  'control-selected-bg': '#302327',
  'control-selected-fg': '#ffafa1',
  'control-primary-hover': '#ff8a75',
  'control-primary-pressed': '#ffa08d',
  'notification-bg': '#213345',
  'notification-fg': '#b9d8ef',
  'chart-revenue': '#a5aff0',
  'chart-tickets': '#78bdc1',
  'chart-grid': '#454955',
  'media-on-overlay': '#ffffff',
  'media-overlay': '#000000',
  'qr-paper': '#ffffff',
  'qr-ink': '#000000',
};

export const palette = { light, dark };

/** The CSS variable a colour role resolves to, shared with tailwind.config.js. */
export function colorVarName(role: ColorRole): string {
  return `--color-${role}`;
}

/**
 * Converts `#006b5f` to `0 107 95`. Tailwind needs the channels unwrapped so
 * that `rgb(var(--color-primary) / <alpha-value>)` can apply opacity.
 */
export function hexToRgbChannels(hex: string): string {
  const value = parseInt(hex.slice(1), 16);
  return `${(value >> 16) & 255} ${(value >> 8) & 255} ${value & 255}`;
}
