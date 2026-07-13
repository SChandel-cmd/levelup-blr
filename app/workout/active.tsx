import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, Kicker, Button, Card, showAlert } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { startSession, logSet as logSetToDb, finishSession, fetchRecentSets, fetchPersonalBests } from '@/api/sessions';
import { saveCheckinEntries } from '@/api/parameters';
import { useWorkoutStore } from '@/stores/workout';
import { useWorkoutNotification } from '@/hooks/useWorkoutNotification';
import { colors, space, border, radius, fonts } from '@/theme';
import type { RoutineExercise, SessionSet } from '@/lib/database.types';

export default function Active() {
  const { session } = useAuth();
  const router = useRouter();
  const userId = session?.user?.id ?? '';

  const {
    routineId,
    routineName,
    exercises,
    checkinValues,
    sessionId,
    loggedSets,
    currentExerciseIndex,
    setSessionId,
    logSet,
    setCurrentExercise,
    setCompletionResult,
    reset,
  } = useWorkoutStore();

  useWorkoutNotification();

  const [resting, setResting] = useState(false);
  const [restSeconds, setRestSeconds] = useState(0);
  const restRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startMutation = useMutation({
    mutationFn: async () => {
      const s = await startSession(userId, routineId ?? undefined);
      setSessionId(s.id);
      if (checkinValues.length > 0) {
        await saveCheckinEntries(userId, s.id, checkinValues);
      }
      return s;
    },
  });

  useEffect(() => {
    if (!sessionId) startMutation.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (resting) {
      restRef.current = setInterval(() => {
        setRestSeconds((s) => {
          if (s <= 1) {
            setResting(false);
            clearInterval(restRef.current!);
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    }
    return () => { if (restRef.current) clearInterval(restRef.current); };
  }, [resting]);

  const finishMutation = useMutation({
    mutationFn: async () => {
      if (!sessionId) throw new Error('No session');
      const result = await finishSession(sessionId, userId, loggedSets.length);
      setCompletionResult(result.xpEarned, result.pointsEarned, result.leveledUp, result.newLevel);
      return result;
    },
    onSuccess: () => router.replace('/workout/complete'),
    onError: (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  function handleFinish() {
    showAlert(
      'Finish Workout?',
      `${loggedSets.length} sets logged. This will calculate your XP.`,
      [
        { text: 'Keep Going', style: 'cancel' },
        { text: 'Finish', onPress: () => finishMutation.mutate() },
      ],
    );
  }

  const currentExercise = exercises[currentExerciseIndex];
  const { data: recentSets = [] } = useQuery({
    queryKey: ['recent_sets', userId],
    queryFn: () => fetchRecentSets(userId, 90),
    enabled: !!userId,
  });

  const { data: personalBests = {} } = useQuery({
    queryKey: ['personal_bests', userId],
    queryFn: () => fetchPersonalBests(userId),
    enabled: !!userId,
  });

  const lastSessionByExercise = useMemo(() => {
    const byExercise: Record<
      string,
      { startedAt: string; sets: (SessionSet & { started_at: string })[] }
    > = {};

    for (const s of recentSets) {
      const exId = s.exercise_id;
      const startedAt = s.started_at;
      const existing = byExercise[exId];
      if (!existing || startedAt > existing.startedAt) {
        byExercise[exId] = { startedAt, sets: [s] };
      } else if (startedAt === existing.startedAt) {
        existing.sets.push(s);
      }
    }

    // Ensure stable ordering (set 1, 2, 3...) for display / lookup
    for (const k of Object.keys(byExercise)) {
      byExercise[k].sets.sort((a, b) => a.set_number - b.set_number);
    }

    return byExercise;
  }, [recentSets]);

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Kicker>Session</Kicker>
          <Text variant="h2">{routineName || 'ACTIVE'}</Text>
        </View>
        <TotalSetsChip count={loggedSets.length} />
      </View>

      {/* Rest overlay */}
      {resting && (
        <Card accent style={styles.restCard}>
          <Text variant="label" color={colors.textFaint}>REST</Text>
          <Text variant="hero" color={colors.accent} style={styles.restTimer}>
            {restSeconds}s
          </Text>
          <Pressable onPress={() => { setResting(false); clearInterval(restRef.current!); }}>
            <Text variant="label" color={colors.textFaint}>SKIP REST</Text>
          </Pressable>
        </Card>
      )}

      {/* Exercise tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll}>
        <View style={styles.tabs}>
          {exercises.map((ex, i) => {
            const done = loggedSets.filter((s) => s.exerciseId === ex.exercise_id).length;
            const total = ex.target_sets ?? 3;
            return (
              <Pressable
                key={ex.id}
                onPress={() => setCurrentExercise(i)}
                style={[styles.tab, i === currentExerciseIndex && styles.tabActive]}
              >
                <Text variant="label" color={i === currentExerciseIndex ? colors.accent : colors.textFaint}>
                  {ex.exercise?.name ?? `EX ${i + 1}`}
                </Text>
                <Text variant="label" color={colors.textFaint}>{done}/{total}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* Main content */}
      <ScrollView style={styles.content} contentContainerStyle={styles.contentPad}>
        {currentExercise ? (
          <ExerciseLogger
            exercise={currentExercise}
            sessionId={sessionId ?? ''}
            userId={userId}
            loggedSets={loggedSets.filter((s) => s.exerciseId === currentExercise.exercise_id)}
            lastSessionSets={lastSessionByExercise[currentExercise.exercise_id]?.sets ?? []}
            personalBest={personalBests[currentExercise.exercise_id] ?? null}
            onSetLogged={(set) => {
              logSet(set);
              logSetToDb({
                session_id: sessionId ?? '',
                exercise_id: set.exerciseId,
                set_number: set.setNumber,
                reps: set.reps,
                weight_kg: set.weightKg,
                rpe: null,
              }).catch(console.warn);
              setResting(true);
              setRestSeconds(90);
            }}
          />
        ) : (
          <Card>
            <Text variant="body" color={colors.textMuted}>
              No exercises in this session. Edit your routine on the Workouts screen before starting.
            </Text>
          </Card>
        )}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <Button
          label={finishMutation.isPending ? 'Finishing…' : `Finish workout · ${loggedSets.length} sets`}
          onPress={handleFinish}
          loading={finishMutation.isPending}
          variant="outline"
        />
      </View>
    </SafeAreaView>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function TotalSetsChip({ count }: { count: number }) {
  return (
    <View style={chip.wrap}>
      <Text variant="stat" color={colors.accent} style={chip.num}>{count}</Text>
      <Text variant="label" color={colors.textFaint}>SETS</Text>
    </View>
  );
}

function ExerciseLogger({
  exercise,
  sessionId,
  userId,
  loggedSets,
  lastSessionSets,
  personalBest,
  onSetLogged,
}: {
  exercise: RoutineExercise;
  sessionId: string;
  userId: string;
  loggedSets: { exerciseId: string; setNumber: number; reps: number; weightKg: number }[];
  lastSessionSets: (SessionSet & { started_at?: string })[];
  personalBest: { weightKg: number; reps: number; oneRM: number } | null;
  onSetLogged: (set: { exerciseId: string; setNumber: number; reps: number; weightKg: number }) => void;
}) {
  const [reps, setReps] = useState('10');
  const [weight, setWeight] = useState('');
  const [touched, setTouched] = useState(false);

  const nextSetNum = loggedSets.length + 1;
  const target = exercise.target_sets ?? 3;

  const sessionBest = useMemo(() => {
    let best: { weightKg: number; reps: number; oneRM: number } | null = null;
    for (const s of loggedSets) {
      if (s.reps <= 0) continue;
      const denom = 1.0278 - 0.0278 * s.reps;
      const oneRM = denom > 0 ? s.weightKg / denom : s.weightKg;
      if (!best || oneRM > best.oneRM) best = { weightKg: s.weightKg, reps: s.reps, oneRM };
    }
    return best;
  }, [loggedSets]);

  const displayPB = useMemo(() => {
    if (!sessionBest && !personalBest) return null;
    if (!personalBest) return { ...sessionBest!, isNew: false };
    if (!sessionBest) return { ...personalBest, isNew: false };
    return sessionBest.oneRM > personalBest.oneRM
      ? { ...sessionBest, isNew: true }
      : { ...personalBest, isNew: false };
  }, [sessionBest, personalBest]);

  const lastSetForThisNumber = useMemo(() => {
    if (!lastSessionSets || lastSessionSets.length === 0) return null;
    return (
      lastSessionSets.find((s) => s.set_number === nextSetNum) ??
      lastSessionSets[lastSessionSets.length - 1] ??
      null
    );
  }, [lastSessionSets, nextSetNum]);

  useEffect(() => {
    // Reset "touched" when switching exercise or moving to a new set number
    setTouched(false);
  }, [exercise.exercise_id, nextSetNum]);

  useEffect(() => {
    // Prefill with last session's numbers (still editable). Don't overwrite once user starts typing.
    if (touched) return;
    if (!lastSetForThisNumber) return;

    const nextReps = lastSetForThisNumber.reps ?? 10;
    const nextWeight = lastSetForThisNumber.weight_kg ?? 0;

    setReps(String(nextReps));
    setWeight(nextWeight > 0 ? String(nextWeight) : '');
  }, [lastSetForThisNumber, touched]);

  function handleLog() {
    const r = parseInt(reps, 10);
    const w = parseFloat(weight) || 0;
    if (r <= 0) return;
    onSetLogged({ exerciseId: exercise.exercise_id, setNumber: nextSetNum, reps: r, weightKg: w });
  }

  return (
    <View style={logger.wrap}>
      <Text variant="h2" style={logger.name}>
        {exercise.exercise?.name?.toUpperCase() ?? 'EXERCISE'}
      </Text>
      <View style={logger.pbRow}>
        <Text variant="label" color={colors.textFaint}>
          {exercise.exercise?.muscle_group?.toUpperCase()}
        </Text>
        {displayPB ? (
          <Text variant="label" color={displayPB.isNew ? colors.accent : colors.textMuted}>
            {displayPB.isNew ? ' NEW PB · ' : ' PB · '}
            {displayPB.weightKg}kg×{displayPB.reps}
          </Text>
        ) : (
          <Text variant="label" color={colors.textFaint}> · FIRST TIME</Text>
        )}
      </View>
      {lastSessionSets.length > 0 && (
        <Text variant="label" color={colors.textMuted}>
          Last time: {lastSessionSets.map((s) => `${s.weight_kg ?? 0}kg×${s.reps ?? 0}`).join(' · ')}
        </Text>
      )}

      {loggedSets.length > 0 && (
        <View style={logger.setList}>
          {loggedSets.map((s) => (
            <View key={s.setNumber} style={logger.setRow}>
              <Text variant="label" color={colors.textFaint} style={logger.setNum}>SET {s.setNumber}</Text>
              <Text variant="body" color={colors.text}>
                {s.reps} reps{s.weightKg > 0 ? ` @ ${s.weightKg}kg` : ''}
              </Text>
              <View style={[logger.dot, { backgroundColor: colors.accent }]} />
            </View>
          ))}
        </View>
      )}

      {nextSetNum <= target + 2 && (
        <Card accent style={logger.inputCard}>
          <Text variant="label" color={colors.accent}>SET {nextSetNum}</Text>
          <View style={logger.inputRow}>
            <View style={logger.inputGroup}>
              <Text variant="label" color={colors.textFaint}>REPS</Text>
              <TextInput value={reps} onChangeText={(v) => { setTouched(true); setReps(v); }} keyboardType="number-pad" style={logger.input} selectTextOnFocus />
            </View>
            <View style={logger.inputGroup}>
              <Text variant="label" color={colors.textFaint}>WEIGHT (KG)</Text>
              <TextInput value={weight} onChangeText={(v) => { setTouched(true); setWeight(v); }} keyboardType="decimal-pad" placeholder="BW" placeholderTextColor={colors.textDisabled} style={logger.input} />
            </View>
          </View>
          <Button label="Log set ✓" onPress={handleLog} />
        </Card>
      )}
    </View>
  );
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', paddingHorizontal: space.xl, paddingTop: space.lg, marginBottom: space.md },
  restCard: { marginHorizontal: space.xl, marginBottom: space.md, alignItems: 'center', gap: space.sm },
  restTimer: { fontSize: 64, lineHeight: 60 },
  tabsScroll: { maxHeight: 72, borderBottomWidth: border.hair, borderBottomColor: colors.border },
  tabs: { flexDirection: 'row', paddingHorizontal: space.xl, gap: space.sm, alignItems: 'center', height: 72 },
  tab: { paddingHorizontal: space.md, paddingVertical: space.sm, gap: 2, borderBottomWidth: 2, borderBottomColor: 'transparent', alignItems: 'center' },
  tabActive: { borderBottomColor: colors.accent },
  content: { flex: 1 },
  contentPad: { padding: space.xl, paddingBottom: space.xxxl },
  footer: { padding: space.xl, borderTopWidth: border.hair, borderTopColor: colors.border },
});

const chip = StyleSheet.create({
  wrap: { alignItems: 'center' },
  num: { fontSize: 32, lineHeight: 32 },
});

const logger = StyleSheet.create({
  wrap: { gap: space.lg },
  name: { marginBottom: space.xs },
  pbRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  setList: { gap: space.sm, marginTop: space.md },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.xs },
  setNum: { width: 50 },
  dot: { width: 8, height: 8, borderRadius: 4, marginLeft: 'auto' },
  inputCard: { gap: space.lg },
  inputRow: { flexDirection: 'row', gap: space.md },
  inputGroup: { flex: 1, gap: space.xs },
  input: {
    color: colors.text,
    fontFamily: fonts.mono,
    fontSize: 22,
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    backgroundColor: colors.bg,
    textAlign: 'center',
  },
});
