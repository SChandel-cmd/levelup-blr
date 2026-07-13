import React from 'react';
import { View, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { colors, space, radius, border } from '@/theme';

type Props = {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  accent?: boolean; // draws the neon border
};

/** Brutalist bordered surface. */
export function Card({ children, style, accent = false }: Props) {
  return (
    <View style={[styles.card, accent && styles.accent, style]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: border.hair,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: space.lg,
  },
  accent: { borderColor: colors.accent, borderWidth: border.thick },
});
