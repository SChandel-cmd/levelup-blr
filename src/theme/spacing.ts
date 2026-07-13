export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  // Brutalist = mostly sharp. Small radii only where softening reads intentional.
  none: 0,
  sm: 2,
  md: 6,
  pill: 999,
} as const;

export const border = {
  hair: 1,
  thick: 2,
} as const;
