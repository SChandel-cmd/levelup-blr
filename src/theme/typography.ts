/**
 * Two families from the design: Space Grotesk (display/body) + Space Mono (labels/numbers).
 * Loaded via expo-font in the root layout using @expo-google-fonts packages.
 */
export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  heading: 'SpaceGrotesk_600SemiBold',
  body: 'SpaceGrotesk_400Regular',
  bodyMedium: 'SpaceGrotesk_500Medium',
  mono: 'SpaceMono_400Regular',
} as const;

export const type = {
  // Big brutalist display, uppercase, tight tracking
  hero: { fontFamily: fonts.display, fontSize: 56, lineHeight: 56, letterSpacing: -2 },
  h1: { fontFamily: fonts.display, fontSize: 34, lineHeight: 34, letterSpacing: -1 },
  h2: { fontFamily: fonts.heading, fontSize: 22, lineHeight: 26, letterSpacing: -0.4 },
  h3: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 20, letterSpacing: -0.2 },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18 },
  // Space Mono for kickers / stat labels / numbers
  kicker: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase' as const },
  label: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, textTransform: 'uppercase' as const },
  stat: { fontFamily: fonts.mono, fontSize: 28, letterSpacing: -0.5 },
} as const;
