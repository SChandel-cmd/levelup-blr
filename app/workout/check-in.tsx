import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Pressable, ActivityIndicator, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, showAlert } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { fetchUserParameters, saveCheckinEntries } from '@/api/parameters';
import { useWorkoutStore } from '@/stores/workout';
import { colors, space, border, fonts } from '@/theme';
import type { UserParameter } from '@/lib/database.types';

export default function CheckIn() {
  const { session } = useAuth();
  const router = useRouter();
  const userId = session?.user?.id ?? '';
  const { routineName, exercises, setCheckinValues } = useWorkoutStore();

  const { data: userParams = [], isLoading } = useQuery({
    queryKey: ['user_parameters', userId],
    queryFn: () => fetchUserParameters(userId),
    enabled: !!userId,
  });

  const [values, setValues] = useState<Record<string, number>>({});
  const paramsKey = userParams.map((p) => p.parameter_id).join('|');

  useEffect(() => {
    const defaults: Record<string, number> = {};
    userParams.forEach((up) => {
      defaults[up.parameter_id] = up.parameter?.input_type === 'scale' ? 5 : 0;
    });
    setValues((prev) => {
      const prevKeys = Object.keys(prev);
      const nextKeys = Object.keys(defaults);
      if (prevKeys.length === nextKeys.length) {
        let same = true;
        for (const k of nextKeys) {
          if (prev[k] !== defaults[k]) {
            same = false;
            break;
          }
        }
        if (same) return prev;
      }
      return defaults;
    });
  }, [paramsKey]);

  const mutation = useMutation({
    mutationFn: async () => {
      const entries = Object.entries(values).map(([parameter_id, value]) => ({ parameter_id, value }));
      await saveCheckinEntries(userId, null, entries);
      setCheckinValues(entries);
    },
    onSuccess: () => router.push('/workout/active'),
    onError: (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  const handleSkip = () => {
    if (exercises.length === 0) {
      showAlert(
        'No exercises',
        'Add exercises to your routine on the Workouts screen before starting.',
      );
      return;
    }
    setCheckinValues([]);
    router.push('/workout/active');
  };

  function handleBegin() {
    if (exercises.length === 0) {
      showAlert(
        'No exercises',
        'Add exercises to your routine on the Workouts screen before starting.',
      );
      return;
    }
    if (userParams.length > 0) {
      mutation.mutate();
    } else {
      handleSkip();
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={8}>
          <Text style={styles.skip}>× SKIP</Text>
        </Pressable>
        <Text style={styles.topKicker}>// PRE-WORKOUT CHECK-IN</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading ? (
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        ) : userParams.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>NO PARAMETERS SET</Text>
            <Text style={styles.emptyBody}>
              Add trackable inputs in Parameters to check in before sessions.
            </Text>
          </View>
        ) : (
          userParams.map((up) => (
            <ParamCard
              key={up.parameter_id}
              userParam={up}
              value={values[up.parameter_id] ?? (up.parameter?.input_type === 'scale' ? 5 : 0)}
              onChange={(v) => setValues((prev) => ({ ...prev, [up.parameter_id]: v }))}
            />
          ))
        )}
      </ScrollView>

      {/* Begin workout button */}
      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [styles.beginBtn, pressed && styles.beginBtnPressed]}
          onPress={handleBegin}
          disabled={mutation.isPending}
        >
          <Text style={styles.beginLabel}>
            {mutation.isPending ? 'STARTING…' : 'BEGIN WORKOUT ▶︎'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

// ─── Parameter card ────────────────────────────────────────────────────────────

function ParamCard({
  userParam,
  value,
  onChange,
}: {
  userParam: UserParameter;
  value: number;
  onChange: (v: number) => void;
}) {
  const param = userParam.parameter;
  if (!param) return null;

  const PARAM_ICONS: Record<string, string> = {
    sleep: '☽', soreness: '◑', mood: '✦', stress: '△',
    hydration: '◎', bodyweight: '•', caffeine: '◈', energy: '◉',
  };
  const icon = Object.entries(PARAM_ICONS).find(([k]) =>
    param.name.toLowerCase().includes(k),
  )?.[1] ?? '◇';

  return (
    <View style={card.wrap}>
      <View style={card.header}>
        <Text style={card.icon}>{icon}</Text>
        <Text style={card.name}>{param.name.toUpperCase()}</Text>
      </View>

      {param.input_type === 'scale' || param.input_type === 'number' ? (
        <StepperInput
          value={value}
          onChange={onChange}
          unit={param.unit}
          step={param.unit === 'hrs' ? 0.5 : 1}
          isScale={param.input_type === 'scale'}
        />
      ) : (
        <BoolInput value={value} onChange={onChange} />
      )}
    </View>
  );
}

function StepperInput({
  value,
  onChange,
  unit,
  step,
  isScale,
}: {
  value: number;
  onChange: (v: number) => void;
  unit?: string | null;
  step: number;
  isScale: boolean;
}) {
  const display = isScale
    ? String(Math.round(value))
    : unit === 'hrs'
      ? value.toFixed(1) + ' HRS'
      : String(value) + (unit ? ' ' + unit.toUpperCase() : '');

  return (
    <View style={stepper.row}>
      <Pressable
        style={stepper.btn}
        onPress={() => onChange(Math.max(0, value - step))}
      >
        <Text style={stepper.btnLabel}>−</Text>
      </Pressable>
      <View style={stepper.valueWrap}>
        <Text style={stepper.value}>{display}</Text>
      </View>
      <Pressable
        style={stepper.btn}
        onPress={() => onChange(isScale ? Math.min(10, value + step) : value + step)}
      >
        <Text style={stepper.btnLabel}>+</Text>
      </Pressable>
    </View>
  );
}

function BoolInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const isNo = value === 0;
  const isYes = value === 1;
  return (
    <View style={bool.row}>
      <Pressable
        style={[bool.btn, isNo && bool.btnNo]}
        onPress={() => onChange(0)}
      >
        <Text style={[bool.label, isNo && bool.labelNo]}>NO</Text>
      </Pressable>
      <Pressable
        style={[bool.btn, isYes && bool.btnYes]}
        onPress={() => onChange(1)}
      >
        <Text style={[bool.label, isYes && bool.labelYes]}>YES</Text>
      </Pressable>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
  },
  skip: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.textFaint },
  topKicker: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.5, color: colors.accent },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: space.xl, gap: space.md, paddingBottom: space.xxxl },
  loader: { marginTop: space.xxxl },
  emptyWrap: { marginTop: space.xxxl, alignItems: 'center', gap: space.md },
  emptyTitle: { fontFamily: fonts.mono, fontSize: 13, letterSpacing: 1.5, color: colors.textFaint },
  emptyBody: { fontFamily: fonts.body, fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  footer: { paddingHorizontal: space.xl, paddingVertical: space.lg, borderTopWidth: border.hair, borderTopColor: colors.border },
  beginBtn: {
    backgroundColor: colors.accent,
    paddingVertical: space.lg + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  beginBtnPressed: { opacity: 0.9 },
  beginLabel: {
    fontFamily: fonts.display,
    fontSize: 16,
    color: colors.accentText,
    letterSpacing: 1,
  },
});

const card = StyleSheet.create({
  wrap: {
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    padding: space.lg,
    gap: space.lg,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  icon: { fontFamily: fonts.mono, fontSize: 16, color: colors.accent, width: 24, textAlign: 'center' },
  name: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: 1.5, color: colors.text },
});

const stepper = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
  },
  btn: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: border.hair,
    borderRightColor: colors.borderStrong,
  },
  btnLabel: { fontFamily: fonts.mono, fontSize: 22, color: colors.textFaint },
  valueWrap: { flex: 1, alignItems: 'center' },
  value: { fontFamily: fonts.mono, fontSize: 20, color: colors.text, letterSpacing: 1 },
});

const bool = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.md },
  btn: {
    flex: 1,
    paddingVertical: space.md,
    alignItems: 'center',
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
  },
  btnNo: { borderColor: colors.danger },
  btnYes: { borderColor: colors.accent },
  label: { fontFamily: fonts.mono, fontSize: 13, letterSpacing: 1.5, color: colors.textFaint },
  labelNo: { color: colors.danger },
  labelYes: { color: colors.accent },
});
