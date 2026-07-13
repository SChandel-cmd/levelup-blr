import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '@/theme';

type Props = {
  /** 0..1 */
  progress: number;
  height?: number;
  color?: string;
};

export function ProgressBar({ progress, height = 8, color }: Props) {
  const clamped = Math.max(0, Math.min(1, progress));
  return (
    <View style={[styles.track, { height }]}>
      <View style={[styles.fill, { width: `${clamped * 100}%` }, color ? { backgroundColor: color } : null]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  fill: { height: '100%', backgroundColor: colors.accent },
});
