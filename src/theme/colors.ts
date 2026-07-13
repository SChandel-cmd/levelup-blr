/**
 * Level Up color tokens — extracted verbatim from the design source.
 * Neon-brutalist, dark. Accent is the neon lime (#D6FF00).
 */
export const colors = {
  // Surfaces
  bg: '#0A0A0A',
  bgPure: '#000000',
  surface: '#111111',
  surfaceRaised: '#161616',

  // Accent
  accent: '#D6FF00',
  accentDim: 'rgba(214,255,0,0.14)',
  accentText: '#0A0A0A', // text placed on top of accent fills

  // Text
  text: '#F4F4F4',
  textMuted: 'rgba(244,244,244,0.6)',
  textFaint: 'rgba(244,244,244,0.45)',
  textDisabled: 'rgba(244,244,244,0.3)',

  // Lines
  border: '#222222',
  borderStrong: '#333333',

  // Status
  success: '#65E667',
  danger: '#FF4D4D',
  warning: '#FFB020',
} as const;

export type ColorToken = keyof typeof colors;
