import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from './Text';
import { colors, space } from '@/theme';

/** The "// LABEL" mono kicker used across the design. */
export function Kicker({ children }: { children: string }) {
  return (
    <View style={styles.row}>
      <Text variant="kicker" color={colors.accent}>
        {`// ${children}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { marginBottom: space.sm },
});
