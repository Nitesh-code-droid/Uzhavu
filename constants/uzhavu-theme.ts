/**
 * Uzhavu design tokens.
 *
 * Flat colour only: no gradients, no blur, no glow.
 * Spacing follows an 8px grid, border weights are consistent at 2px.
 */

export const colors = {
  /** Primary sunset orange */
  sunset: '#E8731A',
  /** Pressed / active state */
  saffron: '#C95A0B',
  /** Page background */
  cream: '#FFF8EE',
  white: '#FFFFFF',
  /** Accent, used sparingly (logo sun disc, small highlights) */
  turmeric: '#F2B33D',
  /** All text */
  brown: '#3A1A0C',
  /** Tiny accents only (temple border stripe) */
  maroon: '#7A1F2B',

  /** Scene bands */
  skyCream: '#FFF3E2',
  skyPeach: '#FFD9B4',
  skyOrange: '#F69A4B',
  sunDisc: '#F2B33D',
  /** Low-sun core and the flat glow rings around it */
  sunCore: '#FFD877',
  sunGlow: '#FFC86B',
  palm: '#2F5D3A',
  palmDark: '#24482D',
  gopuram: '#C4661F',
  /** Periya Kovil vimana: farther than the gateway, so a shade lighter */
  templeFar: '#D27530',
  paddyLight: '#FFF8EE',
  paddyOrange: '#F2A863',

  /** Delta landscape: river, fields, trees */
  water: '#8DC3BD',
  waterLight: '#D3EAE2',
  waterBank: '#5F7F3A',
  fieldGreen: '#93AB55',
  fieldGreenDark: '#768F40',
  seedling: '#55772F',
  treeFar: '#8F9F5E',
  treeNear: '#62803A',

  /** Birds */
  crow: '#1F1B1A',
  crowNeck: '#57514D',
  egret: '#FFFFFF',
  egretShade: '#E9DFD1',
  beak: '#E8B53A',
  legs: '#3A2A1C',
  flock: '#5A2C14',

  /** Character */
  skin: '#A9633A',
  skinShade: '#8E4F2C',
  hair: '#241009',
  cloth: '#FFFFFF',
  clothShade: '#F1E3D3',
  mouth: '#4A1D12',
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 12,
  md: 16,
  pill: 999,
} as const;

export const border = {
  width: 2,
} as const;

/** Solid, unblurred offset shadow used across the screen. */
export const hardShadow = (offset = 4) => ({
  shadowColor: colors.brown,
  shadowOffset: { width: offset, height: offset },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: offset,
});

export const fonts = {
  heading: 'AnekTamil_800ExtraBold',
  headingBold: 'AnekTamil_700Bold',
  headingMedium: 'AnekTamil_600SemiBold',
  body: 'NotoSansTamil_500Medium',
  bodyRegular: 'NotoSansTamil_400Regular',
  latin: 'BalooThambi2_600SemiBold',
  latinBold: 'BalooThambi2_800ExtraBold',
} as const;

export const fontSizes = {
  caption: 20,
  label: 30,
  body: 16,
  small: 13,
  tiny: 10,
} as const;

/** Generous line height for Tamil script. */
export const lineHeights = {
  caption: 34,
  label: 40,
  body: 26,
} as const;
