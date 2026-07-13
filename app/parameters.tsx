import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Modal,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Text, Button, Kicker, showAlert, AlertHost } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import {
  fetchAllParameters,
  fetchUserParameters,
  addUserParameter,
  removeUserParameter,
  createCustomParameter,
} from '@/api/parameters';
import { colors, space, border, fonts } from '@/theme';
import type { Parameter } from '@/lib/database.types';

const PARAM_ICONS: Record<string, string> = {
  sleep: '☽',
  soreness: '◑',
  mood: '✦',
  stress: '△',
  hydration: '◎',
  bodyweight: '•',
  caffeine: '◈',
  energy: '◉',
  default: '◇',
};

function paramIcon(name: string): string {
  const key = name.toLowerCase();
  for (const [k, v] of Object.entries(PARAM_ICONS)) {
    if (key.includes(k)) return v;
  }
  return PARAM_ICONS.default;
}

function paramScale(p: Parameter): string {
  if (p.input_type === 'scale') return `SCALE 1–10${p.unit ? ' ' + p.unit.toUpperCase() : ''}`;
  if (p.input_type === 'boolean') return 'YES / NO';
  return p.unit ? `0–∞ ${p.unit.toUpperCase()}` : 'NUMERIC';
}

export default function Parameters() {
  const { session } = useAuth();
  const router = useRouter();
  const userId = session?.user?.id ?? '';
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);

  const { data: allParams = [], isLoading: loadingAll } = useQuery({
    queryKey: ['parameters'],
    queryFn: fetchAllParameters,
  });

  const { data: userParams = [], isLoading: loadingUser } = useQuery({
    queryKey: ['user_parameters', userId],
    queryFn: () => fetchUserParameters(userId),
    enabled: !!userId,
  });

  const addMutation = useMutation({
    mutationFn: (paramId: string) => addUserParameter(userId, paramId, userParams.length),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['user_parameters'] }),
    onError: (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  const removeMutation = useMutation({
    mutationFn: (paramId: string) => removeUserParameter(userId, paramId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['user_parameters'] }),
    onError: (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  const userParamIds = new Set(userParams.map((up) => up.parameter_id));
  const isLoading = loadingAll || loadingUser;

  function toggleParam(param: Parameter) {
    if (userParamIds.has(param.id)) {
      removeMutation.mutate(param.id);
    } else {
      addMutation.mutate(param.id);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Back nav */}
        <Pressable onPress={() => router.back()} style={styles.backRow} hitSlop={12}>
          <Text style={styles.backText}>← BACK</Text>
        </Pressable>

        {/* Title */}
        <Kicker>TRACK WHAT AFFECTS YOUR TRAINING</Kicker>
        <Text style={styles.title}>PARAMETERS</Text>

        {/* Active params summary */}
        {userParams.length > 0 && (
          <View style={styles.activeSection}>
            <Text style={styles.sectionLabel}>// TRACKING NOW · {userParams.length}</Text>
            {userParams.map((up) => (
              <View key={up.parameter_id} style={styles.activeRow}>
                <Text style={styles.activeIcon}>{paramIcon(up.parameter?.name ?? '')}</Text>
                <Text style={styles.activeName}>{up.parameter?.name?.toUpperCase()}</Text>
                <Pressable
                  onPress={() => removeMutation.mutate(up.parameter_id)}
                  style={styles.removeBtn}
                  hitSlop={8}
                >
                  <Text style={styles.removeLabel}>REMOVE</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {/* Library header */}
        <View style={styles.libraryHeader}>
          <Text style={styles.sectionLabel}>// LIBRARY</Text>
          <Pressable onPress={() => setCreating(true)} hitSlop={8}>
            <Text style={styles.customBtn}>+ CUSTOM</Text>
          </Pressable>
        </View>

        {/* Parameter rows */}
        {isLoading ? (
          <ActivityIndicator color={colors.accent} style={styles.loader} />
        ) : (
          allParams.map((param) => {
            const active = userParamIds.has(param.id);
            return (
              <View key={param.id} style={[styles.paramRow, active && styles.paramRowActive]}>
                <Text style={styles.paramIcon}>{paramIcon(param.name)}</Text>
                <View style={styles.paramInfo}>
                  <Text style={styles.paramName}>{param.name.toUpperCase()}</Text>
                  <Text style={styles.paramScale}>{paramScale(param)}</Text>
                </View>
                <Pressable
                  onPress={() => toggleParam(param)}
                  style={[styles.addBtn, active && styles.addBtnActive]}
                >
                  <Text style={[styles.addBtnLabel, active && styles.addBtnLabelActive]}>
                    {active ? '✓ ON' : '+ ADD'}
                  </Text>
                </Pressable>
              </View>
            );
          })
        )}

        <View style={styles.bottomPad} />
      </ScrollView>

      <CreateParamModal
        visible={creating}
        onClose={() => setCreating(false)}
        onCreated={async (param) => {
          await qc.invalidateQueries({ queryKey: ['parameters'] });
          addMutation.mutate(param.id);
          setCreating(false);
        }}
      />
    </SafeAreaView>
  );
}

// ─── Create Modal ─────────────────────────────────────────────────────────────

function CreateParamModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: (p: Parameter) => void;
}) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('');
  const [type, setType] = useState<'number' | 'scale' | 'boolean'>('number');

  const mutation = useMutation({
    mutationFn: () => createCustomParameter(name.trim(), unit.trim(), type === 'boolean' ? 'number' : type),
    onSuccess: (p) => onCreated(p),
    onError: (e) => showAlert('Error', e instanceof Error ? e.message : 'Try again'),
  });

  React.useEffect(() => {
    if (!visible) { setName(''); setUnit(''); setType('number'); }
  }, [visible]);

  const TYPES: { key: 'number' | 'scale' | 'boolean'; label: string; sub: string }[] = [
    { key: 'number', label: 'NUMBER', sub: 'e.g. 7.5 hrs' },
    { key: 'scale', label: 'SCALE', sub: '1–10 tap grid' },
    { key: 'boolean', label: 'YES / NO', sub: 'binary toggle' },
  ];

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={crt.safe} edges={['top']}>
        <View style={crt.topBar}>
          <Text style={crt.title}>CUSTOM PARAMETER</Text>
          <Pressable onPress={onClose} hitSlop={8}>
            <Text style={crt.cancel}>CANCEL</Text>
          </Pressable>
        </View>

        <ScrollView style={crt.scroll} contentContainerStyle={crt.content}>
          <Text style={crt.label}>NAME</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Pre-Workout Caffeine"
            placeholderTextColor={colors.textDisabled}
            style={crt.input}
            autoFocus
          />

          <Text style={crt.label}>UNIT (optional)</Text>
          <TextInput
            value={unit}
            onChangeText={setUnit}
            placeholder="e.g. mg, hrs, kg"
            placeholderTextColor={colors.textDisabled}
            style={crt.input}
            autoCapitalize="none"
          />

          <Text style={crt.label}>INPUT TYPE</Text>
          {TYPES.map((t) => (
            <Pressable
              key={t.key}
              onPress={() => setType(t.key)}
              style={[crt.typeRow, type === t.key && crt.typeRowActive]}
            >
              <View style={[crt.radio, type === t.key && crt.radioActive]}>
                {type === t.key && <View style={crt.radioDot} />}
              </View>
              <View>
                <Text style={[crt.typeLabel, type === t.key && crt.typeLabelActive]}>{t.label}</Text>
                <Text style={crt.typeSub}>{t.sub}</Text>
              </View>
            </Pressable>
          ))}

          <View style={crt.btnWrap}>
            <Button
              label={mutation.isPending ? 'Creating…' : 'Create parameter'}
              onPress={() => mutation.mutate()}
              disabled={!name.trim()}
              loading={mutation.isPending}
            />
          </View>
        </ScrollView>
        <AlertHost active={visible} />
      </SafeAreaView>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: { paddingHorizontal: space.xl, paddingBottom: space.xxxl },
  backRow: { paddingTop: space.lg, marginBottom: space.xl },
  backText: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.textFaint },
  title: {
    fontFamily: fonts.display,
    fontSize: 40,
    color: colors.text,
    letterSpacing: -1.5,
    lineHeight: 42,
    marginBottom: space.xl,
  },
  activeSection: {
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    marginBottom: space.xl,
  },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderBottomWidth: border.hair,
    borderBottomColor: colors.border,
  },
  activeIcon: { fontFamily: fonts.mono, fontSize: 16, color: colors.accent, width: 24, textAlign: 'center' },
  activeName: { fontFamily: fonts.heading, fontSize: 14, color: colors.text, flex: 1, letterSpacing: 0.5 },
  removeBtn: { paddingVertical: space.xs, paddingHorizontal: space.sm, borderWidth: border.hair, borderColor: colors.danger },
  removeLabel: { fontFamily: fonts.mono, fontSize: 9, letterSpacing: 1, color: colors.danger },
  libraryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: space.md,
  },
  sectionLabel: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 1.5,
    color: colors.accent,
    textTransform: 'uppercase',
  },
  customBtn: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.accent },
  paramRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.lg,
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    marginBottom: space.sm,
  },
  paramRowActive: { borderColor: colors.accent },
  paramIcon: { fontFamily: fonts.mono, fontSize: 18, color: colors.textFaint, width: 28, textAlign: 'center' },
  paramInfo: { flex: 1, gap: 3 },
  paramName: { fontFamily: fonts.heading, fontSize: 15, color: colors.text, letterSpacing: 0.3 },
  paramScale: { fontFamily: fonts.mono, fontSize: 9, letterSpacing: 1, color: colors.textFaint, textTransform: 'uppercase' },
  addBtn: {
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderWidth: border.hair,
    borderColor: colors.accent,
  },
  addBtnActive: { backgroundColor: colors.accent },
  addBtnLabel: { fontFamily: fonts.mono, fontSize: 10, letterSpacing: 1, color: colors.accent },
  addBtnLabelActive: { color: colors.accentText },
  loader: { marginTop: space.xxxl },
  bottomPad: { height: space.xxxl },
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
  content: { padding: space.xl, gap: space.sm, paddingBottom: space.xxxl },
  label: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1.5,
    color: colors.textFaint,
    textTransform: 'uppercase',
    marginTop: space.md,
    marginBottom: space.sm,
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
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    padding: space.lg,
    borderWidth: border.hair,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  typeRowActive: { borderColor: colors.accent },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.accent },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent },
  typeLabel: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1, color: colors.textFaint },
  typeLabelActive: { color: colors.accent },
  typeSub: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  btnWrap: { marginTop: space.xl },
});
