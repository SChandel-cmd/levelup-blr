import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Animated, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, Kicker, Card } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { fetchUserAchievements } from '@/api/achievements';
import { useWorkoutStore } from '@/stores/workout';
import { colors, space, border, fonts } from '@/theme';

// Screen 07 — Complete · XP, points & achievements.
export default function Complete() {
  const router = useRouter();
  const { session } = useAuth();
  const userId = session?.user?.id ?? '';
  const { xpEarned, pointsEarned, leveledUp, newLevel, loggedSets, routineName, reset } = useWorkoutStore();

  const xpAnim = useRef(new Animated.Value(0)).current;
  const ptsAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  const [xpDisplay, setXpDisplay] = useState(0);
  const [ptsDisplay, setPtsDisplay] = useState(0);

  const { data: userAchievements = [] } = useQuery({
    queryKey: ['user_achievements', userId],
    queryFn: () => fetchUserAchievements(userId),
    enabled: !!userId,
  });

  // Get recently earned achievements (earned in last 5 minutes)
  const recentlyEarned = userAchievements.filter((ua) => {
    if (!ua.earned_at) return false;
    const earned = new Date(ua.earned_at).getTime();
    return Date.now() - earned < 5 * 60 * 1000;
  });

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, tension: 60, friction: 7 }),
    ]).start();

    // Count-up XP
    const xpListener = xpAnim.addListener(({ value }) => setXpDisplay(Math.floor(value)));
    const ptsListener = ptsAnim.addListener(({ value }) => setPtsDisplay(Math.floor(value)));
    Animated.sequence([
      Animated.delay(300),
      Animated.parallel([
        Animated.timing(xpAnim, { toValue: xpEarned, duration: 1200, useNativeDriver: false }),
        Animated.timing(ptsAnim, { toValue: pointsEarned, duration: 1200, useNativeDriver: false }),
      ]),
    ]).start();

    return () => {
      xpAnim.removeListener(xpListener);
      ptsAnim.removeListener(ptsListener);
    };
  }, []);

  function handleDone() {
    reset();
    router.replace('/(tabs)/home');
  }

  return (
    <SafeAreaView style={styles.safe}>
      <Animated.View style={[styles.container, { transform: [{ scale: scaleAnim }] }]}>
        <Kicker>Session</Kicker>

        {leveledUp ? (
          <>
            <Text variant="hero" color={colors.accent} style={styles.lvlUpLabel}>
              LEVEL UP!
            </Text>
            <Text variant="h1" style={styles.title}>
              YOU ARE NOW{'\n'}LEVEL {newLevel}
            </Text>
          </>
        ) : (
          <Text variant="h1" style={styles.title}>
            WORKOUT{'\n'}COMPLETE
          </Text>
        )}

        {/* Reward stats */}
        <Card accent style={styles.rewardCard}>
          <View style={styles.rewardRow}>
            <View style={styles.rewardStat}>
              <Text variant="label" color={colors.textFaint}>XP EARNED</Text>
              <Text variant="stat" color={colors.accent} style={styles.bigNum}>
                +{xpDisplay}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.rewardStat}>
              <Text variant="label" color={colors.textFaint}>POINTS</Text>
              <Text variant="stat" color={colors.text} style={styles.bigNum}>
                +{ptsDisplay}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.rewardStat}>
              <Text variant="label" color={colors.textFaint}>SETS</Text>
              <Text variant="stat" color={colors.text} style={styles.bigNum}>
                {loggedSets.length}
              </Text>
            </View>
          </View>
        </Card>

        {/* Newly earned achievements */}
        {recentlyEarned.length > 0 && (
          <View style={styles.achievements}>
            <Text variant="label" color={colors.textFaint} style={styles.achLabel}>
              ACHIEVEMENTS UNLOCKED
            </Text>
            {recentlyEarned.map((ua) => (
              <Card key={ua.achievement_id} style={styles.achCard}>
                <Text variant="h3" color={colors.accent}>⬡ {ua.achievement?.name}</Text>
                <Text variant="body" color={colors.textMuted}>{ua.achievement?.description}</Text>
                <Text variant="label" color={colors.accent}>+{ua.achievement?.points} pts</Text>
              </Card>
            ))}
          </View>
        )}

        {/* Routine summary */}
        <Text variant="body" color={colors.textMuted} style={styles.summary}>
          {routineName ? `${routineName} · ` : ''}{loggedSets.length} sets logged
        </Text>
      </Animated.View>

      {/* Done CTA */}
      <Pressable style={styles.doneBtn} onPress={handleDone}>
        <Text variant="label" color={colors.accentText} style={styles.doneBtnText}>
          BACK TO HOME →
        </Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, justifyContent: 'space-between' },
  container: { flex: 1, padding: space.xl, paddingTop: space.xxxl },
  lvlUpLabel: { fontSize: 42, lineHeight: 42, marginBottom: space.md },
  title: { marginBottom: space.xl },
  rewardCard: { gap: space.md, marginBottom: space.xl },
  rewardRow: { flexDirection: 'row', alignItems: 'center' },
  rewardStat: { flex: 1, alignItems: 'center', gap: space.xs },
  bigNum: { fontSize: 36, marginTop: space.sm },
  divider: { width: border.hair, height: 60, backgroundColor: colors.border },
  achievements: { gap: space.md, marginBottom: space.xl },
  achLabel: { marginBottom: space.sm },
  achCard: { gap: space.xs },
  summary: { textAlign: 'center' },
  doneBtn: {
    backgroundColor: colors.accent,
    margin: space.xl,
    padding: space.lg,
    alignItems: 'center',
  },
  doneBtnText: { fontFamily: fonts.mono, letterSpacing: 2 },
});
