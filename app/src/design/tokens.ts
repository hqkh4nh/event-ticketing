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
  | 'secondary'
  | 'on-secondary'
  | 'secondary-container'
  | 'on-secondary-container'
  | 'tertiary'
  | 'on-tertiary'
  | 'tertiary-container'
  | 'on-tertiary-container'
  | 'error'
  | 'on-error'
  | 'error-container'
  | 'on-error-container'
  | 'success'
  | 'on-success'
  | 'success-container'
  | 'on-success-container'
  | 'warning'
  | 'on-warning'
  | 'warning-container'
  | 'on-warning-container';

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

  secondary: '#444e96',
  'on-secondary': '#ffffff',
  'secondary-container': '#e8ebfc',
  'on-secondary-container': '#394389',

  tertiary: '#704380',
  'on-tertiary': '#ffffff',
  'tertiary-container': '#f2e9f7',
  'on-tertiary-container': '#613671',

  error: '#a12f4a',
  'on-error': '#ffffff',
  'error-container': '#f9e7ed',
  'on-error-container': '#8d2841',

  success: '#176145',
  'on-success': '#ffffff',
  'success-container': '#e2f3eb',
  'on-success-container': '#16583f',

  warning: '#634d19',
  'on-warning': '#ffffff',
  'warning-container': '#f7efd8',
  'on-warning-container': '#634d19',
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

  secondary: '#a5aff0',
  'on-secondary': '#1e2545',
  'secondary-container': '#2a3050',
  'on-secondary-container': '#c4ccff',

  tertiary: '#e0b9f0',
  'on-tertiary': '#382440',
  'tertiary-container': '#35293e',
  'on-tertiary-container': '#e0b9f0',

  error: '#ffabb9',
  'on-error': '#421d2a',
  'error-container': '#402530',
  'on-error-container': '#ffabb9',

  success: '#a2e3c2',
  'on-success': '#153b2c',
  'success-container': '#1e382e',
  'on-success-container': '#a2e3c2',

  warning: '#f1d695',
  'on-warning': '#352a13',
  'warning-container': '#3c3323',
  'on-warning-container': '#f1d695',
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
