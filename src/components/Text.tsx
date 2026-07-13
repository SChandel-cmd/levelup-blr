import React from 'react';
import { Text as RNText, TextProps, StyleSheet } from 'react-native';
import { colors, type } from '@/theme';

type Variant = keyof typeof type;

type Props = TextProps & {
  variant?: Variant;
  color?: string;
  children: React.ReactNode;
};

/** Typed text primitive bound to the design's type scale. */
export function Text({ variant = 'body', color = colors.text, style, children, ...rest }: Props) {
  return (
    <RNText style={[type[variant], { color }, style]} {...rest}>
      {children}
    </RNText>
  );
}

export const styles = StyleSheet.create({});
