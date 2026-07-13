import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Screen } from './Screen';
import { Kicker } from './Kicker';
import { Text } from './Text';
import { Card } from './Card';
import { colors, space } from '@/theme';

type Props = {
  kicker: string;
  title: string;
  blurb: string;
  /** what still needs building for this screen, shown as a checklist */
  todos?: string[];
};

/**
 * Placeholder used by screens 04–14 until their exact PNG layouts are wired in.
 * On-brand, navigable, and self-documenting so the app runs end-to-end today.
 */
export function ScreenScaffold({ kicker, title, blurb, todos = [] }: Props) {
  return (
    <Screen>
      <Kicker>{kicker}</Kicker>
      <Text variant="h1" style={styles.title}>
        {title.toUpperCase()}
      </Text>
      <Text variant="body" color={colors.textMuted} style={styles.blurb}>
        {blurb}
      </Text>
      {todos.length > 0 && (
        <Card style={styles.card}>
          <Text variant="label" color={colors.accent}>
            TO BUILD
          </Text>
          <View style={styles.list}>
            {todos.map((t) => (
              <View key={t} style={styles.item}>
                <Text variant="body" color={colors.accent}>
                  ◦
                </Text>
                <Text variant="body" color={colors.textMuted} style={styles.itemText}>
                  {t}
                </Text>
              </View>
            ))}
          </View>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: space.md },
  blurb: { marginBottom: space.xl },
  card: { gap: space.md },
  list: { gap: space.sm, marginTop: space.sm },
  item: { flexDirection: 'row', gap: space.sm },
  itemText: { flex: 1 },
});
