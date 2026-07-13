import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, Button, Kicker, showAlert, AlertHost } from '@/components';
import { fetchExercises, createExercise, deleteExercise } from '@/api/routines';
import { colors, space, border, fonts } from '@/theme';
import type { Exercise } from '@/lib/database.types';

const CATEGORIES = ['all', 'push', 'pull', 'legs', 'core', 'cardio', 'other'];

export default function Exercises() {
  const router = useRouter();
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [showCreate, setShowCreate] = useState(false);

  const { data: exercises = [], isLoading } = useQuery({
    queryKey: ['exercises'],
    queryFn: fetchExercises,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteExercise,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['exercises'] }),
    onError: (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  function confirmDelete(ex: Exercise) {
    showAlert(
      `Delete "${ex.name}"?`,
      'Routines using this exercise will lose it.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteMutation.mutate(ex.id) },
      ],
    );
  }

  const filtered = exercises.filter((e) => {
    const matchSearch = !search || e.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === 'all' || e.category === category;
    return matchSearch && matchCat;
  });

  // Group by category for display
  const grouped = CATEGORIES.slice(1).reduce<Record<string, Exercise[]>>((acc, cat) => {
    const items = filtered.filter((e) => e.category === cat);
    if (items.length) acc[cat] = items;
    return acc;
  }, {});
  const uncategorised = filtered.filter((e) => !e.category || !CATEGORIES.includes(e.category));
  if (uncategorised.length) grouped['other'] = [...(grouped['other'] ?? []), ...uncategorised];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.back}>← BACK</Text>
        </Pressable>
        <Pressable onPress={() => setShowCreate(true)} style={styles.addBtn} hitSlop={8}>
          <Text style={styles.addLabel}>+ NEW</Text>
        </Pressable>
      </View>

      <View style={styles.titleRow}>
        <Kicker>LIBRARY</Kicker>
        <Text style={styles.title}>EXERCISES</Text>
        <Text style={styles.count}>{exercises.length} total</Text>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="SEARCH"
          placeholderTextColor={colors.textDisabled}
          style={styles.searchInput}
          autoCapitalize="none"
        />
      </View>

      {/* Category filter */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterScroll}
        contentContainerStyle={styles.filterRow}
      >
        {CATEGORIES.map((c) => (
          <Pressable
            key={c}
            onPress={() => setCategory(c)}
            style={[styles.filterChip, category === c && styles.filterChipActive]}
          >
            <Text style={[styles.filterLabel, category === c && styles.filterLabelActive]}>
              {c.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* List */}
      {isLoading ? (
        <ActivityIndicator color={colors.accent} style={styles.loader} />
      ) : filtered.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            {search ? `No exercises matching "${search}"` : 'No exercises yet. Tap + NEW to add one.'}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {category === 'all'
            ? Object.entries(grouped).map(([cat, items]) => (
                <View key={cat} style={styles.section}>
                  <Text style={styles.sectionLabel}>{cat.toUpperCase()}</Text>
                  {items.map((ex) => (
                    <ExerciseRow key={ex.id} exercise={ex} onDelete={() => confirmDelete(ex)} />
                  ))}
                </View>
              ))
            : filtered.map((ex) => (
                <ExerciseRow key={ex.id} exercise={ex} onDelete={() => confirmDelete(ex)} />
              ))}
        </ScrollView>
      )}

      <CreateExerciseModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => {
          qc.invalidateQueries({ queryKey: ['exercises'] });
          setShowCreate(false);
        }}
      />
    </SafeAreaView>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────

function ExerciseRow({ exercise: ex, onDelete }: { exercise: Exercise; onDelete: () => void }) {
  return (
    <View style={row.wrap}>
      <View style={row.info}>
        <Text style={row.name}>{ex.name}</Text>
        <View style={row.tags}>
          {ex.muscle_group && (
            <Text style={row.tag}>{ex.muscle_group.toUpperCase()}</Text>
          )}
          {ex.is_calisthenics && (
            <Text style={[row.tag, row.tagCali]}>CALI</Text>
          )}
        </View>
      </View>
      <Pressable onPress={onDelete} hitSlop={12} style={row.del}>
        <Text style={row.delLabel}>✕</Text>
      </Pressable>
    </View>
  );
}

// ─── Create Modal ─────────────────────────────────────────────────────────────

function CreateExerciseModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('push');
  const [muscle, setMuscle] = useState('');
  const [isCali, setIsCali] = useState(false);

  const mutation = useMutation({
    mutationFn: () => createExercise(name, category, muscle, isCali),
    onSuccess: () => {
      setName(''); setMuscle(''); setIsCali(false);
      onCreated();
    },
    onError: (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  React.useEffect(() => {
    if (!visible) { setName(''); setMuscle(''); setIsCali(false); }
  }, [visible]);

  const CATS = ['push', 'pull', 'legs', 'core', 'cardio', 'other'];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={crt.safe} edges={['top']}>
        <View style={crt.topBar}>
          <Text style={crt.title}>NEW EXERCISE</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Text style={crt.cancel}>CANCEL</Text>
          </Pressable>
        </View>

        <ScrollView style={crt.scroll} contentContainerStyle={crt.scrollContent}>
          <Text style={crt.label}>NAME</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Bulgarian Split Squat"
            placeholderTextColor={colors.textDisabled}
            style={crt.input}
            autoFocus
          />

          <Text style={crt.label}>CATEGORY</Text>
          <View style={crt.chipRow}>
            {CATS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={[crt.chip, category === c && crt.chipActive]}
              >
                <Text style={[crt.chipLabel, category === c && crt.chipLabelActive]}>
                  {c.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={crt.label}>MUSCLE GROUP</Text>
          <TextInput
            value={muscle}
            onChangeText={setMuscle}
            placeholder="e.g. quads, chest, back"
            placeholderTextColor={colors.textDisabled}
            style={crt.input}
            autoCapitalize="none"
          />

          <Pressable onPress={() => setIsCali((v) => !v)} style={crt.toggle}>
            <View style={[crt.checkbox, isCali && crt.checkboxActive]}>
              {isCali && <Text style={crt.checkMark}>✓</Text>}
            </View>
            <View>
              <Text style={crt.toggleTitle}>CALISTHENICS / BODYWEIGHT</Text>
              <Text style={crt.toggleSub}>No equipment needed</Text>
            </View>
          </Pressable>

          <Button
            label={mutation.isPending ? 'Creating…' : 'Create exercise'}
            onPress={() => mutation.mutate()}
            disabled={!name.trim()}
            loading={mutation.isPending}
          />
        </ScrollView>
        <AlertHost active={visible} />
      </SafeAreaView>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.md,
  },
  back: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.textFaint },
  addBtn: {
    paddingVertical: space.xs,
    paddingHorizontal: space.md,
    borderWidth: border.hair,
    borderColor: colors.accent,
  },
  addLabel: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.accent },
  titleRow: { paddingHorizontal: space.xl, marginBottom: space.lg },
  title: { fontFamily: fonts.display, fontSize: 34, color: colors.text, letterSpacing: -1, lineHeight: 36 },
  count: { fontFamily: fonts.mono, fontSize: 10, color: colors.textFaint, letterSpacing: 1, marginTop: space.xs },
  searchWrap: { paddingHorizontal: space.xl, marginBottom: space.md },
  searchInput: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 1,
    color: colors.text,
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  filterScroll: { maxHeight: 44, marginBottom: space.lg },
  filterRow: { paddingHorizontal: space.xl, gap: space.sm, alignItems: 'center' },
  filterChip: {
    paddingVertical: space.xs,
    paddingHorizontal: space.md,
    borderWidth: border.hair,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  filterLabel: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1, color: colors.textFaint, textTransform: 'uppercase' },
  filterLabelActive: { color: colors.accentText },
  loader: { marginTop: space.xxxl },
  empty: { flex: 1, alignItems: 'center', paddingTop: space.xxxl, paddingHorizontal: space.xl },
  emptyText: { fontFamily: fonts.body, fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  list: { flex: 1 },
  listContent: { paddingHorizontal: space.xl, paddingBottom: space.xxxl, gap: space.sm },
  section: { gap: space.sm, marginBottom: space.lg },
  sectionLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 2,
    color: colors.textFaint,
    marginBottom: space.xs,
    textTransform: 'uppercase',
  },
});

const row = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  info: { flex: 1, gap: space.xs },
  name: { fontFamily: fonts.heading, fontSize: 15, color: colors.text },
  tags: { flexDirection: 'row', gap: space.sm },
  tag: { fontFamily: fonts.mono, fontSize: 9, letterSpacing: 1, color: colors.textFaint, textTransform: 'uppercase' },
  tagCali: { color: colors.accent },
  del: { padding: space.xs },
  delLabel: { fontFamily: fonts.mono, fontSize: 12, color: colors.textFaint },
});

const crt = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
    borderBottomWidth: border.hair,
    borderBottomColor: colors.borderStrong,
  },
  title: { fontFamily: fonts.display, fontSize: 20, color: colors.text, letterSpacing: -0.5 },
  cancel: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.textFaint },
  scroll: { flex: 1 },
  scrollContent: { padding: space.xl, gap: space.md, paddingBottom: space.xxxl },
  label: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1.5,
    color: colors.textFaint,
    textTransform: 'uppercase',
    marginBottom: space.sm,
    marginTop: space.md,
  },
  input: {
    fontFamily: fonts.body,
    fontSize: 15,
    color: colors.text,
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    marginBottom: space.sm,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.sm },
  chip: { paddingVertical: space.sm, paddingHorizontal: space.lg, borderWidth: border.hair, borderColor: colors.border },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipLabel: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1, color: colors.textFaint, textTransform: 'uppercase' },
  chipLabelActive: { color: colors.accentText },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  checkbox: { width: 24, height: 24, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  checkboxActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkMark: { color: colors.accentText, fontSize: 14, fontWeight: 'bold' },
  toggleTitle: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.textFaint, textTransform: 'uppercase' },
  toggleSub: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, marginTop: 2 },
});
