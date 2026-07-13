import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Modal,
  ScrollView,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Screen, Text, Kicker, Card, Button, showAlert, AlertHost } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { fetchRoutines, fetchExercises, createRoutine, updateRoutine, deleteRoutine, fetchPersonalRecords, type RoutineWithExercises, type ExerciseConfig } from '@/api/routines';
import { useWorkoutStore } from '@/stores/workout';
import { colors, space, border, radius, fonts } from '@/theme';
import type { Exercise, RoutineExercise } from '@/lib/database.types';

export default function Workouts() {
  const { session } = useAuth();
  const router = useRouter();
  const qc = useQueryClient();
  const userId = session?.user?.id ?? '';
  const prepareWorkout = useWorkoutStore((s) => s.prepareWorkout);
  const activeSessionId = useWorkoutStore((s) => s.sessionId);
  const isWorkoutActive = activeSessionId !== null;

  const { data: routines = [], isLoading } = useQuery({
    queryKey: ['routines', userId],
    queryFn: () => fetchRoutines(userId),
    enabled: !!userId,
  });

  const { data: prs = [] } = useQuery({
    queryKey: ['prs', userId],
    queryFn: () => fetchPersonalRecords(userId),
    enabled: !!userId,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteRoutine,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['routines'] }),
  });

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<RoutineWithExercises | null>(null);

  function handleStart(routineId: string, routineName: string, exercises: RoutineExercise[]) {
    if (isWorkoutActive) {
      showAlert('Workout in progress', 'Finish your current workout before starting another.');
      return;
    }
    prepareWorkout(routineId, routineName, exercises);
    router.push('/workout/check-in');
  }

  function handleEdit(routine: RoutineWithExercises) {
    if (isWorkoutActive) {
      showAlert('Workout in progress', 'Finish your current workout before editing routines.');
      return;
    }
    setEditing(routine);
  }

  function confirmDelete(id: string, name: string) {
    showAlert(`Delete "${name}"?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(id) },
    ]);
  }

  return (
    <Screen>
      <View style={styles.navRow}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>← BACK</Text>
        </Pressable>
        <Pressable onPress={() => setCreating(true)} style={styles.addBtn} hitSlop={8}>
          <Text variant="label" color={colors.accent}>+ NEW</Text>
        </Pressable>
      </View>
      <View style={styles.titleRow}>
        <Kicker>Train</Kicker>
        <Text variant="h1">WORKOUTS</Text>
      </View>

      {/* PRs strip */}
      {prs.length > 0 && (
        <View style={styles.section}>
          <Text variant="label" color={colors.textFaint} style={styles.sectionLabel}>
            PERSONAL RECORDS
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.prRow}>
              {prs.slice(0, 8).map((pr) => (
                <View key={pr.id} style={styles.prChip}>
                  <Text variant="label" color={colors.textFaint} style={styles.prExName}>
                    {pr.exercise?.name ?? ''}
                  </Text>
                  <Text variant="stat" color={colors.accent} style={styles.prVal}>
                    {pr.value}
                    <Text variant="label" color={colors.textFaint}> {pr.unit}</Text>
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      )}

      {/* Routine list */}
      {isLoading ? (
        <ActivityIndicator color={colors.accent} style={styles.loader} />
      ) : routines.length === 0 ? (
        <Card style={styles.empty}>
          <Text variant="h2" style={styles.emptyTitle}>NO ROUTINES YET</Text>
          <Text variant="body" color={colors.textMuted}>
            Tap + NEW to build your first routine.
          </Text>
        </Card>
      ) : (
        routines.map((r) => (
          <Card key={r.id} style={styles.routineCard}>
            <View style={styles.routineHeader}>
              <Text variant="h2">{r.name}</Text>
              <View style={styles.routineActions}>
                <Pressable onPress={() => handleEdit(r)} hitSlop={8}>
                  <Text variant="label" color={isWorkoutActive ? colors.textDisabled : colors.accent}>
                    EDIT
                  </Text>
                </Pressable>
                <Pressable onPress={() => confirmDelete(r.id, r.name)} hitSlop={8}>
                  <Text variant="label" color={colors.textFaint}>✕</Text>
                </Pressable>
              </View>
            </View>
            <Text variant="body" color={colors.textMuted} style={styles.exCount}>
              {r.exercises.length} exercise{r.exercises.length !== 1 ? 's' : ''}
              {r.exercises.length > 0 &&
                ' · ' + r.exercises.map((e) => e.exercise?.name ?? '').filter(Boolean).join(', ')}
            </Text>
            <Button
              label="Begin check-in"
              onPress={() => handleStart(r.id, r.name, r.exercises)}
            />
          </Card>
        ))
      )}

      <RoutineModal
        visible={creating}
        userId={userId}
        onClose={() => setCreating(false)}
        onSaved={() => {
          qc.invalidateQueries({ queryKey: ['routines'] });
          setCreating(false);
        }}
      />

      <RoutineModal
        visible={!!editing}
        userId={userId}
        routine={editing ?? undefined}
        onClose={() => setEditing(null)}
        onSaved={() => {
          qc.invalidateQueries({ queryKey: ['routines'] });
          setEditing(null);
        }}
      />
    </Screen>
  );
}

// ─── Routine Modal (create / edit) ────────────────────────────────────────────
// Picks from the exercise library only. To add new exercises go to the Exercises page.

function RoutineModal({
  visible,
  userId,
  routine,
  onClose,
  onSaved,
}: {
  visible: boolean;
  userId: string;
  routine?: RoutineWithExercises;
  onClose: () => void;
  onSaved: () => void;
}) {
  const router = useRouter();
  const isEditing = !!routine;
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<ExerciseConfig[]>([]);
  const [search, setSearch] = useState('');

  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ['exercises'],
    queryFn: fetchExercises,
    enabled: visible,
  });

  const mutation = useMutation({
    mutationFn: () =>
      isEditing
        ? updateRoutine(routine!.id, name.trim(), selected)
        : createRoutine(userId, name.trim(), selected),
    onSuccess: onSaved,
    onError: (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  React.useEffect(() => {
    if (!visible) {
      setName('');
      setSelected([]);
      setSearch('');
      return;
    }
    if (routine) {
      setName(routine.name);
      setSelected(
        routine.exercises.map((re) => ({
          id: re.exercise_id,
          sets: re.target_sets ?? 3,
          reps: re.target_reps ?? 10,
        })),
      );
    }
  }, [visible, routine]);

  function toggle(ex: Exercise) {
    setSelected((prev) => {
      const exists = prev.find((s) => s.id === ex.id);
      if (exists) return prev.filter((s) => s.id !== ex.id);
      return [...prev, { id: ex.id, sets: 3, reps: 10 }];
    });
  }

  function updateConfig(id: string, key: 'sets' | 'reps', val: number) {
    setSelected((prev) => prev.map((s) => (s.id === id ? { ...s, [key]: val } : s)));
  }

  const selectedIds = selected.map((s) => s.id);
  const filtered = exercises.filter(
    (e) => !search || e.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={modal.container}>
        {/* Top bar */}
        <View style={modal.topBar}>
          <Text variant="h2">{isEditing ? 'EDIT ROUTINE' : 'NEW ROUTINE'}</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Text variant="label" color={colors.textFaint}>CANCEL</Text>
          </Pressable>
        </View>

        {/* Routine name */}
        <Text variant="label" color={colors.textFaint} style={modal.label}>ROUTINE NAME</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Push Day A"
          placeholderTextColor={colors.textDisabled}
          style={modal.nameInput}
        />

        {/* Selected exercises with sets/reps config.
            Bounded + independently scrollable so a long list never squeezes
            the exercise picker below it off-screen. */}
        {selected.length > 0 && (
          <View style={modal.selectedSection}>
            <Text variant="label" color={colors.textFaint} style={modal.label}>
              CONFIGURED ({selected.length})
            </Text>
            <ScrollView
              style={modal.selectedList}
              contentContainerStyle={modal.selectedListContent}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {selected.map((cfg) => {
                const ex = exercises.find((e) => e.id === cfg.id);
                if (!ex) return null;
                return (
                  <View key={cfg.id} style={modal.configRow}>
                    <Text style={modal.configName} numberOfLines={1}>{ex.name}</Text>
                    <View style={modal.configInputs}>
                      <View style={modal.configField}>
                        <Text style={modal.configFieldLabel}>SETS</Text>
                        <TextInput
                          value={String(cfg.sets)}
                          onChangeText={(v) => updateConfig(cfg.id, 'sets', parseInt(v) || 1)}
                          keyboardType="number-pad"
                          style={modal.configInput}
                          selectTextOnFocus
                        />
                      </View>
                      <View style={modal.configField}>
                        <Text style={modal.configFieldLabel}>REPS</Text>
                        <TextInput
                          value={String(cfg.reps)}
                          onChangeText={(v) => updateConfig(cfg.id, 'reps', parseInt(v) || 1)}
                          keyboardType="number-pad"
                          style={modal.configInput}
                          selectTextOnFocus
                        />
                      </View>
                      <Pressable onPress={() => toggle(ex)} hitSlop={8} style={modal.removeBtn}>
                        <Text style={modal.removeBtnLabel}>✕</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Exercise picker */}
        <View style={modal.pickerHeader}>
          <Text variant="label" color={colors.textFaint}>PICK EXERCISES</Text>
          <Pressable
            hitSlop={8}
            onPress={() => {
              onClose();
              router.push('/exercises');
            }}
          >
            <Text variant="label" color={colors.accent}>MANAGE LIBRARY →</Text>
          </Pressable>
        </View>

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="SEARCH"
          placeholderTextColor={colors.textDisabled}
          style={modal.searchInput}
          autoCapitalize="none"
        />

        {isLoading ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: space.xl }} />
        ) : (
          <ScrollView style={modal.list} contentContainerStyle={modal.listContent}>
            {filtered.map((ex) => {
              const isSelected = selectedIds.includes(ex.id);
              return (
                <Pressable
                  key={ex.id}
                  onPress={() => toggle(ex)}
                  style={[modal.exRow, isSelected && modal.exRowSelected]}
                >
                  <View style={modal.exInfo}>
                    <Text variant="h3">{ex.name}</Text>
                    <Text variant="label" color={colors.textFaint}>
                      {[ex.category, ex.muscle_group].filter(Boolean).map((s) => s!.toUpperCase()).join(' · ')}
                      {ex.is_calisthenics ? ' · CALI' : ''}
                    </Text>
                  </View>
                  <View style={[modal.check, isSelected && modal.checkActive]}>
                    {isSelected && <Text style={modal.checkMark}>✓</Text>}
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <View style={modal.footer}>
          <Button
            label={
              isEditing
                ? `Save changes (${selected.length} exercises)`
                : `Create routine (${selected.length} exercises)`
            }
            onPress={() => mutation.mutate()}
            disabled={!name.trim() || selected.length === 0}
            loading={mutation.isPending}
          />
        </View>
        <AlertHost active={visible} />
      </View>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  navRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.lg },
  back: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.textFaint },
  titleRow: { marginBottom: space.xl },
  addBtn: { paddingVertical: space.sm, paddingHorizontal: space.md, borderWidth: border.hair, borderColor: colors.accent },
  section: { marginBottom: space.xl },
  sectionLabel: { marginBottom: space.md },
  prRow: { flexDirection: 'row', gap: space.md },
  prChip: { backgroundColor: colors.surface, borderWidth: border.hair, borderColor: colors.border, padding: space.md, minWidth: 90 },
  prExName: { marginBottom: space.xs },
  prVal: { fontSize: 20 },
  loader: { marginTop: space.xxxl },
  empty: { alignItems: 'center', gap: space.md },
  emptyTitle: { marginBottom: space.sm },
  routineCard: { gap: space.md, marginBottom: space.lg },
  routineHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  routineActions: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  exCount: { marginBottom: space.sm },
});

const modal = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: space.xl },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.xl, paddingTop: space.xl },
  label: { marginBottom: space.sm },
  nameInput: {
    fontFamily: fonts.body, fontSize: 15, color: colors.text,
    borderWidth: border.hair, borderColor: colors.borderStrong, backgroundColor: colors.surface,
    paddingHorizontal: space.lg, paddingVertical: space.md, marginBottom: space.xl,
  },
  selectedSection: { marginBottom: space.lg, flexShrink: 1 },
  selectedList: { maxHeight: 200 },
  selectedListContent: { gap: space.sm, paddingBottom: 2 },
  configRow: {
    borderWidth: border.hair, borderColor: colors.accent, backgroundColor: colors.surface,
    padding: space.md, gap: space.sm,
  },
  configName: { fontFamily: fonts.heading, fontSize: 14, color: colors.text },
  configInputs: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  configField: { flex: 1, gap: 2 },
  configFieldLabel: { fontFamily: fonts.mono, fontSize: 9, letterSpacing: 1, color: colors.textFaint, textTransform: 'uppercase' },
  configInput: {
    fontFamily: fonts.mono, fontSize: 18, color: colors.accent,
    borderWidth: border.hair, borderColor: colors.borderStrong, backgroundColor: colors.bg,
    paddingHorizontal: space.sm, paddingVertical: space.xs, textAlign: 'center',
  },
  removeBtn: { padding: space.xs },
  removeBtnLabel: { fontFamily: fonts.mono, fontSize: 14, color: colors.textFaint },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.sm },
  searchInput: {
    fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.text,
    borderWidth: border.hair, borderColor: colors.borderStrong, backgroundColor: colors.surface,
    paddingHorizontal: space.lg, paddingVertical: space.sm, marginBottom: space.md,
  },
  list: { flex: 1 },
  listContent: { gap: space.sm, paddingBottom: space.xl },
  exRow: {
    flexDirection: 'row', alignItems: 'center', gap: space.lg,
    padding: space.md, borderWidth: border.hair, borderColor: colors.border, backgroundColor: colors.surface,
  },
  exRowSelected: { borderColor: colors.accent },
  exInfo: { flex: 1, gap: space.xs },
  check: { width: 24, height: 24, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkMark: { color: colors.accentText, fontSize: 13, fontWeight: 'bold' },
  footer: { paddingTop: space.lg },
});
