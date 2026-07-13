import React from 'react';
import { View, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen, Text, ProgressBar } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { levelFromXp } from '@/api/profiles';
import { colors, space, border, fonts } from '@/theme';
import { useWorkoutStore } from '@/stores/workout';
import { useQuery } from '@tanstack/react-query';
import { fetchRoutines } from '@/api/routines';

export default function Home() {
  const { profile, signOut, session } = useAuth();
  const router = useRouter();
  const prepareWorkout = useWorkoutStore((s) => s.prepareWorkout);
  const userId = session?.user?.id ?? '';

  const { data: routines = [] } = useQuery({
    queryKey: ['routines', userId],
    queryFn: () => fetchRoutines(userId),
    enabled: !!userId,
  });

  const xp = profile?.xp ?? 0;
  const { level, intoLevel, needForNext } = levelFromXp(xp);
  const rankTitle = profile?.display_name ? profile.display_name.toUpperCase() : 'THE ROOKIE';
  const points = profile?.total_points ?? 0;
  const streak = profile?.streak_days ?? 0;
  const todayRoutine = routines[0] ?? null;

  function handleTodaySession() {
    if (todayRoutine) {
      prepareWorkout(todayRoutine.id, todayRoutine.name, todayRoutine.exercises);
    } else {
      prepareWorkout('', 'Quick Session', []);
    }
    router.push('/workout/check-in');
  }

  return (
    <Screen>
      {/* Header row */}
      <View style={styles.header}>
        <View style={styles.rankBadge}>
          <Text style={styles.bullet}>◆ </Text>
          <Text style={styles.rankText}>{rankTitle}</Text>
        </View>
        <Pressable onPress={signOut} style={styles.pointsBadge} hitSlop={12}>
          <Text style={styles.bullet}>◆ </Text>
          <Text style={styles.pointsText}>{points.toLocaleString()}</Text>
        </Pressable>
      </View>

      {/* Hero title */}
      <View style={styles.heroWrap}>
        <Text style={styles.heroText}>LEVEL{'\n'}UP</Text>
      </View>

      {/* Rank / XP card */}
      <View style={styles.rankCard}>
        <View style={styles.rankRow}>
          <View>
            <Text style={styles.cardLabel}>RANK</Text>
            <Text style={styles.lvText}>LV {level}</Text>
          </View>
          <View style={styles.streakBlock}>
            <Text style={styles.cardLabel}>STREAK</Text>
            <View style={styles.streakRow}>
              <Text style={styles.streakNum}>{streak}</Text>
              <Text style={styles.streakUnit}>d</Text>
            </View>
          </View>
        </View>
        <View style={styles.progressWrap}>
          <ProgressBar progress={needForNext ? intoLevel / needForNext : 0} height={6} />
          <Text style={styles.xpLabel}>
            {intoLevel} / {needForNext} XP → NEXT LEVEL
          </Text>
        </View>
      </View>

      {/* Today's session card */}
      <Pressable style={styles.todayCard} onPress={handleTodaySession}>
        <View style={styles.todayContent}>
          <Text style={styles.todayKicker}>// TODAY</Text>
          <Text style={styles.todayTitle}>
            {todayRoutine ? todayRoutine.name.toUpperCase() : 'QUICK SESSION'}
          </Text>
          <Text style={styles.todayMeta}>
            {todayRoutine
              ? `${todayRoutine.exercises.length} EX`
              : 'START TRAINING'}
          </Text>
        </View>
        <Text style={styles.todayArrow}>{'▶︎'}</Text>
      </Pressable>

      {/* Navigation grid */}
      <View style={styles.grid}>
        <NavTile num="01" label="WORKOUTS" onPress={() => router.push('/(tabs)/workouts')} />
        <NavTile num="02" label="EXERCISES" onPress={() => router.push('/exercises')} />
        <NavTile num="03" label="PARAMETERS" onPress={() => router.push('/parameters')} />
        <NavTile num="04" label="DATA" onPress={() => router.push('/(tabs)/data')} />
        <NavTile num="05" label="SKILL TREE" onPress={() => router.push('/skills')} />
        <NavTile num="06" label="AVATAR" onPress={() => router.push('/(tabs)/avatar')} />
        <NavTile num="07" label="TROPHIES" onPress={() => router.push('/trophies')} />
      </View>
    </Screen>
  );
}

function NavTile({ num, label, onPress }: { num: string; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [tile.wrap, pressed && tile.active]}
    >
      {({ pressed }) => (
        <>
          <Text style={[tile.num, pressed && tile.numActive]}>{num}</Text>
          <Text style={[tile.label, pressed && tile.labelActive]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: space.xl,
  },
  rankBadge: { flexDirection: 'row', alignItems: 'center' },
  pointsBadge: { flexDirection: 'row', alignItems: 'center' },
  bullet: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.accent,
    letterSpacing: 0,
  },
  rankText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.accent,
    letterSpacing: 1.5,
  },
  pointsText: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.accent,
    letterSpacing: 1,
  },
  heroWrap: { marginBottom: space.xl },
  heroText: {
    fontFamily: fonts.display,
    fontSize: 80,
    lineHeight: 80,
    color: colors.text,
    letterSpacing: -2,
  },
  rankCard: {
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    padding: space.lg,
    marginBottom: space.lg,
    gap: space.lg,
  },
  rankRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cardLabel: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 1.5,
    color: colors.textFaint,
    textTransform: 'uppercase',
  },
  lvText: {
    fontFamily: fonts.display,
    fontSize: 48,
    lineHeight: 52,
    color: colors.text,
    letterSpacing: -1,
    marginTop: space.xs,
  },
  streakBlock: { alignItems: 'flex-end' },
  streakRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: space.xs },
  streakNum: {
    fontFamily: fonts.mono,
    fontSize: 48,
    lineHeight: 52,
    color: colors.danger,
    letterSpacing: -1,
  },
  streakUnit: {
    fontFamily: fonts.mono,
    fontSize: 22,
    color: colors.danger,
    marginBottom: 6,
    marginLeft: 2,
  },
  progressWrap: { gap: space.sm },
  xpLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.textFaint,
    textTransform: 'uppercase',
  },
  todayCard: {
    backgroundColor: colors.accent,
    padding: space.lg,
    paddingVertical: space.xl,
    marginBottom: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  todayContent: { flex: 1, gap: space.xs },
  todayKicker: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 1.5,
    color: colors.accentText,
    textTransform: 'uppercase',
  },
  todayTitle: {
    fontFamily: fonts.display,
    fontSize: 28,
    lineHeight: 30,
    color: colors.accentText,
    letterSpacing: -0.5,
  },
  todayMeta: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.accentText,
    opacity: 0.7,
    textTransform: 'uppercase',
  },
  todayArrow: {
    fontSize: 20,
    color: colors.accentText,
    marginLeft: space.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
});

const tile = StyleSheet.create({
  wrap: {
    flexBasis: '47.5%',
    flexGrow: 1,
    backgroundColor: colors.surface,
    padding: space.lg,
    paddingVertical: space.xl,
    gap: space.xl,
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
  },
  active: {
    borderColor: colors.accent,
    borderWidth: 2,
    backgroundColor: '#0D1100',
  },
  num: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.textFaint,
    letterSpacing: 1,
  },
  numActive: { color: colors.accent },
  label: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: colors.text,
    letterSpacing: -0.3,
  },
  labelActive: { color: colors.accent },
});
