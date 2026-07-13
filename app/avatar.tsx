import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Svg, { Rect, Circle, Path, G } from 'react-native-svg';
import { Screen, Text, Kicker, Card, Button, showAlert } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { updateProfile } from '@/api/profiles';
import { colors, space, border, radius, fonts } from '@/theme';

// Screen 09 — Avatar · Modular pixel-art customizer.

type AvatarConfig = {
  skin: number;
  hair: number;
  top: number;
  bottom: number;
  belt: number;
};

const SKINS = ['#F4C89A', '#D4A27A', '#A0704A', '#7A5030', '#4A2C18'];
const HAIR_COLORS = [colors.accent, '#F4F4F4', '#FF4D4D', '#4DA6FF', '#111', '#A0704A'];
const TOPS = ['TANK', 'TEE', 'HOODIE', 'VEST', 'NONE'];
const TOP_COLORS = [colors.accent, '#FF4D4D', '#4DA6FF', '#F4F4F4', '#333'];
const BELTS = ['NONE', 'WHITE', 'BLUE', 'PURPLE', 'BROWN', 'BLACK'];
const BELT_COLORS = ['transparent', '#F4F4F4', '#4DA6FF', '#A44AD6', '#8B4513', '#111'];

const DEFAULT_CONFIG: AvatarConfig = { skin: 0, hair: 0, top: 0, bottom: 0, belt: 0 };

export default function Avatar() {
  const { session, profile, refreshProfile } = useAuth();
  const userId = session?.user?.id ?? '';
  const qc = useQueryClient();

  const savedConfig = profile?.avatar_config as Partial<AvatarConfig> | undefined;
  const [config, setConfig] = useState<AvatarConfig>({
    ...DEFAULT_CONFIG,
    ...(savedConfig ?? {}),
  });

  const saveMutation = useMutation({
    mutationFn: () => updateProfile(userId, { avatar_config: config as Record<string, unknown> }),
    onSuccess: async () => {
      await refreshProfile();
      showAlert('Saved', 'Your avatar has been updated.');
    },
    onError: (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  const set = <K extends keyof AvatarConfig>(key: K, val: number) =>
    setConfig((prev) => ({ ...prev, [key]: val }));

  const userLevel = profile?.level ?? 1;

  return (
    <Screen>
      <Kicker>Identity</Kicker>
      <Text variant="h1" style={styles.title}>AVATAR</Text>
      <Text variant="body" color={colors.textMuted} style={styles.blurb}>
        Build your fighter. Higher levels unlock new cosmetics.
      </Text>

      {/* Preview */}
      <View style={styles.previewWrap}>
        <AvatarPreview config={config} />
        <View style={styles.levelBadge}>
          <Text variant="label" color={colors.textFaint}>LVL {userLevel}</Text>
        </View>
      </View>

      {/* Skin tone */}
      <OptionRow
        label="SKIN"
        items={SKINS}
        selected={config.skin}
        onSelect={(i) => set('skin', i)}
        renderItem={(color, active) => (
          <View style={[option.swatch, { backgroundColor: color }, active && option.swatchActive]} />
        )}
      />

      {/* Hair */}
      <OptionRow
        label="HAIR COLOR"
        items={HAIR_COLORS}
        selected={config.hair}
        onSelect={(i) => set('hair', i)}
        renderItem={(color, active) => (
          <View style={[option.swatch, { backgroundColor: color }, active && option.swatchActive]} />
        )}
      />

      {/* Top */}
      <OptionRow
        label="TOP"
        items={TOPS}
        selected={config.top}
        onSelect={(i) => set('top', i)}
        renderItem={(label, active) => (
          <View style={[option.pill, active && option.pillActive]}>
            <Text variant="label" color={active ? colors.accentText : colors.textFaint} style={option.pillText}>
              {label}
            </Text>
          </View>
        )}
      />

      {/* Belt rank */}
      <OptionRow
        label="BELT RANK"
        items={BELTS}
        selected={config.belt}
        onSelect={(i) => set('belt', i)}
        renderItem={(label, active, i) => (
          <View style={[option.beltPill, { borderColor: BELT_COLORS[i] || colors.border }, active && option.beltActive]}>
            <View style={[option.beltBar, { backgroundColor: BELT_COLORS[i] }]} />
          </View>
        )}
      />

      <Button
        label="Save avatar"
        onPress={() => saveMutation.mutate()}
        loading={saveMutation.isPending}
      />
    </Screen>
  );
}

function OptionRow<T>({
  label,
  items,
  selected,
  onSelect,
  renderItem,
}: {
  label: string;
  items: T[];
  selected: number;
  onSelect: (i: number) => void;
  renderItem: (item: T, active: boolean, index: number) => React.ReactNode;
}) {
  return (
    <View style={styles.optionRow}>
      <Text variant="label" color={colors.textFaint} style={styles.optionLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.optionItems}>
          {items.map((item, i) => (
            <Pressable key={i} onPress={() => onSelect(i)}>
              {renderItem(item, selected === i, i)}
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

// ─── Pixel Avatar SVG ───────────────────────────────────────────────────────
function AvatarPreview({ config }: { config: AvatarConfig }) {
  const skin = SKINS[config.skin] ?? SKINS[0];
  const hairColor = HAIR_COLORS[config.hair] ?? HAIR_COLORS[0];
  const topColor = TOP_COLORS[config.top] ?? TOP_COLORS[0];
  const beltColor = BELT_COLORS[config.belt] ?? 'transparent';
  const showTop = TOPS[config.top] !== 'NONE';
  const showBelt = BELTS[config.belt] !== 'NONE';

  // Pixel grid: 16×24 cells, each 7px = 112×168px
  const P = 7;

  return (
    <Svg width={112} height={168} viewBox="0 0 112 168">
      {/* Background grid */}
      <Rect x={0} y={0} width={112} height={168} fill={colors.surface} />

      {/* Head (8×8 pixels centered at col 4-11, row 1-8) */}
      <G>
        {/* Head base */}
        {rect(4, 1, 8, 7, skin, P)}
        {/* Hair */}
        {rect(4, 1, 8, 2, hairColor, P)}
        {rect(4, 3, 1, 2, hairColor, P)}
        {rect(11, 3, 1, 2, hairColor, P)}
        {/* Eyes */}
        {rect(6, 4, 1, 1, '#1A1A1A', P)}
        {rect(9, 4, 1, 1, '#1A1A1A', P)}
        {/* Mouth */}
        {rect(7, 6, 2, 1, '#CC6655', P)}
      </G>

      {/* Neck */}
      {rect(7, 8, 2, 1, skin, P)}

      {/* Torso */}
      {showTop
        ? rect(3, 9, 10, 7, topColor, P)
        : rect(3, 9, 10, 7, skin, P)}

      {/* Arms */}
      {rect(1, 9, 2, 6, skin, P)}
      {rect(13, 9, 2, 6, skin, P)}

      {/* Belt */}
      {showBelt && rect(3, 15, 10, 1, beltColor, P)}

      {/* Legs */}
      {rect(3, 16, 4, 6, '#333', P)}
      {rect(9, 16, 4, 6, '#333', P)}

      {/* Feet */}
      {rect(2, 22, 5, 2, '#222', P)}
      {rect(9, 22, 5, 2, '#222', P)}

      {/* Pixel outline */}
      <Rect x={0.5} y={0.5} width={111} height={167} fill="none" stroke={colors.accent} strokeWidth={1} />
    </Svg>
  );
}

function rect(col: number, row: number, w: number, h: number, fill: string, P: number) {
  return <Rect key={`${col}-${row}`} x={col * P} y={row * P} width={w * P} height={h * P} fill={fill} />;
}

const styles = StyleSheet.create({
  title: { marginBottom: space.md },
  blurb: { marginBottom: space.xl },
  previewWrap: { alignItems: 'center', marginBottom: space.xl, position: 'relative' },
  levelBadge: { marginTop: space.md, paddingHorizontal: space.md, paddingVertical: space.xs, borderWidth: border.hair, borderColor: colors.border },
  optionRow: { marginBottom: space.xl },
  optionLabel: { marginBottom: space.md },
  optionItems: { flexDirection: 'row', gap: space.md },
});

const option = StyleSheet.create({
  swatch: { width: 36, height: 36, borderRadius: radius.sm, borderWidth: border.hair, borderColor: colors.border },
  swatchActive: { borderWidth: border.thick, borderColor: colors.accent },
  pill: { paddingHorizontal: space.md, paddingVertical: space.sm, borderWidth: border.hair, borderColor: colors.border, borderRadius: radius.sm },
  pillActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  pillText: { fontSize: 10 },
  beltPill: { width: 36, height: 36, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  beltActive: { borderColor: colors.accent },
  beltBar: { width: 24, height: 6, borderRadius: 2 },
});
