import React, { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { colors, space, border, radius, fonts } from '@/theme';

/**
 * Neon-brutalist replacement for React Native's `Alert.alert`.
 *
 * The native alert renders an OS-default dialog (light, rounded, system font)
 * that clashes with the app's dark neon theme. `showAlert` has the same imperative
 * signature as `Alert.alert`, so it can be called from anywhere — including
 * mutation `onError` callbacks — while rendering a dialog that matches the design.
 *
 * ── Android nested-modal handling ────────────────────────────────────────────
 * On Android every <Modal> is a separate native window. A root-level alert modal
 * renders *behind* an already-open sheet <Modal>, so alerts fired from inside a
 * sheet (e.g. a create form's onError) would be invisible. To fix this, hosts
 * register on a stack and `showAlert` routes to the topmost one. Mount an extra
 * <AlertHost active={visible} /> *inside* any <Modal> that can raise an alert, so
 * the dialog renders as a descendant of that open modal and stacks on top.
 */

export type AlertButtonStyle = 'default' | 'cancel' | 'destructive';

export type AlertButton = {
  text: string;
  onPress?: () => void;
  style?: AlertButtonStyle;
};

type AlertConfig = {
  title: string;
  message?: string;
  buttons?: AlertButton[];
};

type ShowFn = (cfg: AlertConfig) => void;

// Stack of active hosts. The last entry is the topmost (innermost open modal).
const hostStack: ShowFn[] = [];

/** Drop-in replacement for `Alert.alert(title, message?, buttons?)`. */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  const top = hostStack[hostStack.length - 1];
  if (top) {
    top({ title, message, buttons });
  } else if (__DEV__) {
    console.warn('showAlert called with no active <AlertHost />:', title);
  }
}

/**
 * Renders themed alerts routed to it. Mount one near the root (always active) and
 * one inside each <Modal> that can raise an alert, passing `active={modalVisible}`.
 */
export function AlertHost({ active = true }: { active?: boolean }) {
  const [config, setConfig] = useState<AlertConfig | null>(null);

  useEffect(() => {
    if (!active) return;
    const fn: ShowFn = (cfg) => setConfig(cfg);
    hostStack.push(fn);
    return () => {
      const i = hostStack.indexOf(fn);
      if (i >= 0) hostStack.splice(i, 1);
      setConfig(null);
    };
  }, [active]);

  const dismiss = useCallback(() => setConfig(null), []);

  const buttons: AlertButton[] =
    config?.buttons && config.buttons.length > 0
      ? config.buttons
      : [{ text: 'OK', style: 'default' }];

  const handlePress = useCallback(
    (btn: AlertButton) => {
      dismiss();
      btn.onPress?.();
    },
    [dismiss],
  );

  // Two buttons read cleanest side-by-side (cancel ‹ action); anything else stacks.
  const isRow = buttons.length === 2;

  return (
    <Modal
      visible={config !== null}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={dismiss}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.accentBar} />

          <View style={styles.body}>
            <Text style={styles.title}>{config?.title}</Text>
            {!!config?.message && <Text style={styles.message}>{config.message}</Text>}
          </View>

          <View style={[styles.actions, isRow ? styles.actionsRow : styles.actionsCol]}>
            {buttons.map((btn, i) => {
              const variant = btn.style ?? 'default';
              return (
                <Pressable
                  key={`${btn.text}-${i}`}
                  onPress={() => handlePress(btn)}
                  style={({ pressed }) => [
                    styles.btn,
                    isRow && styles.btnFlex,
                    variant === 'default' && styles.btnDefault,
                    variant === 'destructive' && styles.btnDestructive,
                    variant === 'cancel' && styles.btnCancel,
                    pressed && styles.btnPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.btnLabel,
                      variant === 'default' && styles.btnLabelDefault,
                      variant === 'destructive' && styles.btnLabelDestructive,
                      variant === 'cancel' && styles.btnLabelCancel,
                    ]}
                  >
                    {btn.text.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.surfaceRaised,
    borderWidth: border.thick,
    borderColor: colors.borderStrong,
    borderRadius: radius.sm,
  },
  accentBar: {
    height: 4,
    backgroundColor: colors.accent,
  },
  body: {
    padding: space.xl,
    gap: space.sm,
  },
  title: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 26,
    color: colors.text,
    letterSpacing: -0.5,
  },
  message: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
  },
  actions: {
    padding: space.lg,
    paddingTop: 0,
    gap: space.sm,
  },
  actionsRow: {
    flexDirection: 'row',
  },
  actionsCol: {
    flexDirection: 'column',
  },
  btn: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.lg,
    borderWidth: border.thick,
    borderRadius: radius.sm,
  },
  btnFlex: { flex: 1 },
  btnDefault: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  btnDestructive: {
    backgroundColor: 'transparent',
    borderColor: colors.danger,
  },
  btnCancel: {
    backgroundColor: 'transparent',
    borderColor: colors.borderStrong,
  },
  btnPressed: { opacity: 0.85 },
  btnLabel: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  btnLabelDefault: { color: colors.accentText },
  btnLabelDestructive: { color: colors.danger },
  btnLabelCancel: { color: colors.textMuted },
});
