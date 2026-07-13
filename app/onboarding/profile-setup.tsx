import React, { useState } from 'react';
import { View, StyleSheet, Pressable, Modal, Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useMutation } from '@tanstack/react-query';
import { Screen, Text, Kicker, Field, Button, showAlert } from '@/components';
import { useAuth } from '@/auth/AuthProvider';
import { completeOnboarding } from '@/api/profiles';
import { getErrorMessage } from '@/lib/errors';
import { colors, space, fonts, border } from '@/theme';

function formatDob(date: Date): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${y}-${m}-${d}`;
}

function displayDob(date: Date | null): string {
  if (!date) return '';
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

export default function ProfileSetup() {
  const { session, refreshProfile } = useAuth();
  const email = session?.user?.email ?? '';
  const initials = (email[0] ?? 'A').toUpperCase();

  const [name, setName] = useState('');
  const [dobDate, setDobDate] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');

  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() - 10);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!session?.user) throw new Error('No session');
      return completeOnboarding(
        session.user.id,
        {
          display_name: name.trim(),
          date_of_birth: dobDate ? formatDob(dobDate) : '',
          height_cm: Number(height),
          weight_kg: Number(weight),
        },
        session.user.email,
      );
    },
    onSuccess: refreshProfile,
    onError: (e) => showAlert('Could not save', getErrorMessage(e)),
  });

  const valid =
    name.trim().length > 1 &&
    dobDate !== null &&
    Number(height) > 0 &&
    Number(weight) > 0;

  // iOS uses inline/modal, Android uses a dialog
  const isIOS = Platform.OS === 'ios';

  function onDateChange(_: unknown, selected?: Date) {
    if (!isIOS) setShowPicker(false);
    if (selected) setDobDate(selected);
  }

  return (
    <Screen>
      {/* User identity header */}
      <View style={styles.userRow}>
        <View style={styles.avatar}>
          <Text style={styles.avatarLetter}>{initials}</Text>
        </View>
        <View>
          <Text style={styles.signedInLabel}>SIGNED IN AS</Text>
          <Text style={styles.emailText}>{email}</Text>
        </View>
      </View>

      <Kicker>STEP 01 · YOUR PROFILE</Kicker>
      <Text variant="h1" style={styles.title}>
        SET UP{'\n'}YOUR PROFILE
      </Text>
      <Text variant="body" color={colors.textMuted} style={styles.blurb}>
        We use this to personalize your training & targets.
      </Text>

      <Field
        label="NAME"
        value={name}
        onChangeText={setName}
        placeholder="Alex"
        autoCapitalize="words"
      />

      {/* Date of birth — tappable field opens native picker */}
      <View style={styles.dobWrap}>
        <Text style={styles.dobLabel}>DATE OF BIRTH</Text>
        <Pressable style={styles.dobField} onPress={() => setShowPicker(true)}>
          <Text style={dobDate ? styles.dobValue : styles.dobPlaceholder}>
            {dobDate ? displayDob(dobDate) : 'DD/MM/YYYY'}
          </Text>
          <Text style={styles.calIcon}>◈</Text>
        </Pressable>
      </View>

      {/* Android: picker renders as dialog when showPicker=true */}
      {!isIOS && showPicker && (
        <DateTimePicker
          value={dobDate ?? maxDate}
          mode="date"
          display="default"
          maximumDate={maxDate}
          onChange={onDateChange}
        />
      )}

      {/* iOS: picker rendered in a bottom modal sheet */}
      {isIOS && (
        <Modal
          visible={showPicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowPicker(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>DATE OF BIRTH</Text>
                <Pressable onPress={() => setShowPicker(false)} hitSlop={12}>
                  <Text style={styles.modalDone}>DONE</Text>
                </Pressable>
              </View>
              <DateTimePicker
                value={dobDate ?? maxDate}
                mode="date"
                display="spinner"
                maximumDate={maxDate}
                onChange={onDateChange}
                textColor={colors.text}
                themeVariant="dark"
                style={styles.iosPicker}
              />
            </View>
          </View>
        </Modal>
      )}

      <View style={styles.row}>
        <View style={styles.half}>
          <Field
            label="HEIGHT"
            value={height}
            onChangeText={setHeight}
            placeholder="175"
            keyboardType="numeric"
            suffix="CM"
          />
        </View>
        <View style={styles.half}>
          <Field
            label="WEIGHT"
            value={weight}
            onChangeText={setWeight}
            placeholder="72"
            keyboardType="numeric"
            suffix="KG"
          />
        </View>
      </View>

      <Button
        label="ENTER LEVEL UP ▶︎"
        onPress={() => mutation.mutate()}
        disabled={!valid}
        loading={mutation.isPending}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginBottom: space.xl,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontFamily: fonts.heading,
    fontSize: 16,
    color: colors.text,
  },
  signedInLabel: {
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 1.5,
    color: colors.textFaint,
    textTransform: 'uppercase',
  },
  emailText: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: colors.text,
    letterSpacing: 0.3,
  },
  title: { marginBottom: space.md },
  blurb: { marginBottom: space.xl },
  dobWrap: { gap: space.sm, marginBottom: space.lg },
  dobLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1.5,
    color: colors.textFaint,
    textTransform: 'uppercase',
  },
  dobField: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: border.hair,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: space.lg,
    paddingVertical: space.lg,
  },
  dobValue: {
    flex: 1,
    fontFamily: fonts.mono,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.text,
  },
  dobPlaceholder: {
    flex: 1,
    fontFamily: fonts.mono,
    fontSize: 14,
    letterSpacing: 1,
    color: colors.textDisabled,
  },
  calIcon: { fontFamily: fonts.mono, fontSize: 14, color: colors.textFaint },
  row: { flexDirection: 'row', gap: space.lg },
  half: { flex: 1 },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  modalSheet: {
    backgroundColor: colors.bgPure,
    borderTopWidth: 2,
    borderTopColor: colors.accent,
    paddingBottom: space.xxxl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.xl,
    paddingVertical: space.lg,
    borderBottomWidth: border.hair,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 1.5,
    color: colors.textFaint,
  },
  modalDone: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.accent,
  },
  iosPicker: { width: '100%' },
});
