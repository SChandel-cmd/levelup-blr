import React from 'react';
import { TextInput, View, StyleSheet, TextInputProps } from 'react-native';
import { Text } from './Text';
import { colors, space, fonts, radius, border } from '@/theme';

type Props = TextInputProps & {
  label: string;
  suffix?: string;
};

/** Labelled input in the brutalist style. */
export function Field({ label, suffix, style, ...rest }: Props) {
  return (
    <View style={styles.wrap}>
      <Text variant="label" color={colors.textFaint}>
        {label}
      </Text>
      <View style={styles.inputRow}>
        <TextInput
          placeholderTextColor={colors.textDisabled}
          style={[styles.input, style]}
          {...rest}
        />
        {suffix ? (
          <Text variant="label" color={colors.textFaint} style={styles.suffix}>
            {suffix}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm, marginBottom: space.lg },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
  },
  input: {
    flex: 1,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 16,
    paddingVertical: space.lg,
  },
  suffix: { marginLeft: space.sm },
});
