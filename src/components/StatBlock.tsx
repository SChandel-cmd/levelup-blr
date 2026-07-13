import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { colors, space } from '@/theme';

type Props = {
  label: string;
  value: string | number;
  accent?: boolean;
};

/** Mono label above a big number — the design's core stat unit. */
export function StatBlock({ label, value, accent = false }: Props) {
  return (
    <View style={styles.wrap}>
      <Text variant="label" color={colors.textFaint}>
        {label}
      </Text>
      <Text variant="stat" color={accent ? colors.accent : colors.text} style={styles.value}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xs },
  value: { marginTop: space.xs },
});
