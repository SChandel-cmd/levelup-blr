import React from 'react';
import { View, StyleSheet, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Screen, Text, Kicker, ProgressBar } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { fetchAchievementsWithState } from '@/api/achievements';
import { colors, space, border, radius, fonts } from '@/theme';
import type { AchievementWithState } from '@/api/achievements';

// Alternate accent colors across earned trophies for visual variety
const ACCENT_COLORS = [colors.accent, colors.danger];

function accentForIndex(i: number) {
  return ACCENT_COLORS[i % ACCENT_COLORS.length];
}

export default function Trophies() {
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user?.id ?? '';

  const { data: achievements = [], isLoading } = useQuery({
    queryKey: ['achievements_state', userId],
    queryFn: () => fetchAchievementsWithState(userId),
    enabled: !!userId,
  });

  const earned = achievements.filter((a) => a.earned);
  const inProgress = achievements.filter((a) => !a.earned && a.progress > 0);
  const locked = achievements.filter((a) => !a.earned && a.progress === 0);
  const gridItems = [...earned, ...locked];

  return (
    <Screen>
      <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
        <Text style={styles.backText}>← BACK</Text>
      </Pressable>
      <Kicker>ACHIEVEMENTS</Kicker>
      <Text variant="h1" style={styles.title}>TROPHIES</Text>
      <Text style={styles.count}>{earned.length} OF {achievements.length} UNLOCKED</Text>

      {isLoading ? (
        <ActivityIndicator color={colors.accent} style={styles.loader} />
      ) : (
        <>
          {/* Trophy grid */}
          {gridItems.length > 0 && (
            <View style={styles.grid}>
              {gridItems.map((a, i) => {
                const color = a.earned ? accentForIndex(earned.indexOf(a)) : undefined;
                return <TrophyCard key={a.id} achievement={a} accentColor={color} />;
              })}
            </View>
          )}

          {/* In Progress */}
          {inProgress.length > 0 && (
            <View style={styles.section}>
              <Kicker>IN PROGRESS</Kicker>
              {inProgress.map((a, i) => (
                <ProgressRow key={a.id} achievement={a} accentColor={accentForIndex(i)} />
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

function TrophyCard({
  achievement: a,
  accentColor,
}: {
  achievement: AchievementWithState;
  accentColor?: string;
}) {
  const isLocked = !a.earned && a.progress === 0;
  const borderColor = accentColor ?? colors.border;

  return (
    <View style={[card.wrap, { borderColor }, isLocked && card.lockedWrap]}>
      <View style={[card.iconBox, accentColor ? { backgroundColor: accentColor + '22', borderColor } : card.iconBoxDefault]}>
        {isLocked ? (
          <Text variant="h2" style={card.iconText}>🔒</Text>
        ) : a.earned ? (
          <Text variant="h2" style={[card.iconText, { color: accentColor }]}>
            {getIcon(a)}
          </Text>
        ) : (
          <Text variant="h2" style={card.iconText}>◈</Text>
        )}
      </View>
      <Text
        variant="label"
        color={isLocked ? colors.textFaint : colors.text}
        style={card.name}
      >
        {a.name.toUpperCase()}
      </Text>
    </View>
  );
}

function ProgressRow({
  achievement: a,
  accentColor,
}: {
  achievement: AchievementWithState;
  accentColor: string;
}) {
  const progress = Math.min(1, a.progress / Math.max(1, a.goal));
  return (
    <View style={row.wrap}>
      <View style={row.header}>
        <Text variant="label" color={colors.text} style={row.label}>{a.name.toUpperCase()}</Text>
        <Text variant="label" color={accentColor} style={row.count}>
          {a.progress}/{a.goal}
        </Text>
      </View>
      <ProgressBar progress={progress} height={6} color={accentColor} />
    </View>
  );
}

function getIcon(a: AchievementWithState): string {
  const n = a.name.toLowerCase();
  if (n.includes('first') || n.includes('blood')) return '◆';
  if (n.includes('streak') || n.includes('consistency')) return '✓';
  if (n.includes('pr') || n.includes('heavy') || n.includes('rank')) return '★';
  if (n.includes('century') || n.includes('100') || n.includes('iron')) return '◆';
  return '◆';
}

const styles = StyleSheet.create({
  backBtn: { marginBottom: space.lg },
  backText: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.textFaint },
  title: { marginBottom: space.xs },
  count: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1.5, color: colors.textFaint, textTransform: 'uppercase', marginBottom: space.xl },
  loader: { marginTop: space.xxxl },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.md,
    marginTop: space.xl,
    marginBottom: space.xl,
  },
  section: { gap: space.md },
});

const card = StyleSheet.create({
  wrap: {
    width: '47%',
    backgroundColor: colors.surface,
    borderWidth: border.thick,
    borderRadius: radius.sm,
    padding: space.lg,
    alignItems: 'center',
    gap: space.md,
  },
  lockedWrap: { opacity: 0.5 },
  iconBox: {
    width: 56,
    height: 56,
    borderWidth: border.thick,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxDefault: { borderColor: colors.border, backgroundColor: 'transparent' },
  iconText: { fontSize: 26, lineHeight: 32 },
  name: { fontSize: 10, textAlign: 'center', letterSpacing: 0.5 },
});

const row = StyleSheet.create({
  wrap: {
    backgroundColor: colors.surface,
    borderWidth: border.hair,
    borderColor: colors.border,
    borderRadius: radius.sm,
    padding: space.lg,
    gap: space.md,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { fontSize: 11, letterSpacing: 0.5 },
  count: { fontSize: 11, fontWeight: '700' },
});
