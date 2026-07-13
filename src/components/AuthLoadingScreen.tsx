import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { colors, fonts } from '@/theme';

type Props = {
  email?: string;
};

const SEGS = 8;

/** 1C – Google auth in-progress. Shown while awaiting the OAuth handoff. */
export function AuthLoadingScreen({ email = '' }: Props) {
  const insets = useSafeAreaInsets();

  // Pulsing ring on the avatar
  const ringScale = useRef(new Animated.Value(1)).current;
  const ringOpacity = useRef(new Animated.Value(0.45)).current;

  // Cursor blink in the bottom bar
  const blink = useRef(new Animated.Value(1)).current;

  // Segmented scanner bar — 8 segments, each staggered
  const segAnims = useRef(Array.from({ length: SEGS }, () => new Animated.Value(0.14))).current;

  useEffect(() => {
    // Ring pulse
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(ringScale, { toValue: 1.25, duration: 700, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(ringOpacity, { toValue: 0, duration: 700, easing: Easing.out(Easing.ease), useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(ringScale, { toValue: 1, duration: 0, useNativeDriver: true }),
          Animated.timing(ringOpacity, { toValue: 0.45, duration: 0, useNativeDriver: true }),
        ]),
        Animated.delay(1100),
      ])
    ).start();

    // Cursor blink
    Animated.loop(
      Animated.sequence([
        Animated.timing(blink, { toValue: 0, duration: 0, useNativeDriver: true }),
        Animated.delay(550),
        Animated.timing(blink, { toValue: 1, duration: 0, useNativeDriver: true }),
        Animated.delay(550),
      ])
    ).start();

    // KITT scanner: each segment pulses with a delay
    segAnims.forEach((anim, i) => {
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 120),
          Animated.timing(anim, { toValue: 1, duration: 360, easing: Easing.out(Easing.ease), useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.14, duration: 570, easing: Easing.in(Easing.ease), useNativeDriver: true }),
          Animated.delay(Math.max(0, 1500 - 120 * SEGS - 930)),
        ])
      ).start();
    });
  }, []);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.inner}>
        <Text style={styles.secureLabel}>// SECURE SIGN-IN</Text>

        <View style={styles.center}>
          {/* Avatar with pulsing ring */}
          <View style={styles.avatarWrap}>
            <Animated.View
              style={[
                styles.ringPulse,
                { transform: [{ scale: ringScale }], opacity: ringOpacity },
              ]}
            />
            <View style={styles.avatar}>
              <Text style={styles.avatarInitial}>
                {email ? email[0].toUpperCase() : 'A'}
              </Text>
            </View>

            {/* Google badge */}
            <View style={styles.googleBadge}>
              <GoogleG />
            </View>
          </View>

          {/* Name + email */}
          <View style={styles.textWrap}>
            <Text style={styles.authTitle}>Authenticating</Text>
            {email ? <Text style={styles.emailText}>{email}</Text> : null}
          </View>

          {/* KITT scanner bar */}
          <View style={styles.scanner}>
            {segAnims.map((anim, i) => (
              <Animated.View key={i} style={[styles.seg, { opacity: anim }]} />
            ))}
          </View>
        </View>

        {/* Hold warning */}
        <View style={styles.warningBox}>
          <Animated.View style={[styles.warningDot, { opacity: blink }]} />
          <Text style={styles.warningText}>
            VERIFYING GOOGLE ACCOUNT · DON'T CLOSE THE APP
          </Text>
        </View>
      </View>
    </View>
  );
}

function GoogleG() {
  // Minimal "G" in brand colours — no external SVG assets
  return (
    <View style={gStyles.wrap}>
      <View style={[gStyles.arc, { backgroundColor: '#FFC107', borderRadius: 0 }]} />
      <Text style={gStyles.letter}>G</Text>
    </View>
  );
}

const gStyles = StyleSheet.create({
  wrap: {
    width: 34,
    height: 34,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arc: {},
  letter: {
    fontFamily: fonts.display,
    fontSize: 18,
    color: '#4285F4',
    lineHeight: 20,
  },
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 26,
    paddingBottom: 30,
  },
  secureLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1,
    color: '#7C7C7C',
    textTransform: 'uppercase',
    marginTop: 8,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 22,
  },
  avatarWrap: {
    width: 88,
    height: 88,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringPulse: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  avatar: {
    width: 88,
    height: 88,
    backgroundColor: '#1C1C1C',
    borderWidth: 2,
    borderColor: '#2C2C2C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontFamily: fonts.display,
    fontSize: 38,
    color: colors.accent,
    lineHeight: 44,
  },
  googleBadge: {
    position: 'absolute',
    right: -8,
    bottom: -8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 7,
    elevation: 8,
  },
  textWrap: {
    alignItems: 'center',
    gap: 6,
  },
  authTitle: {
    fontFamily: fonts.display,
    fontSize: 22,
    letterSpacing: -0.5,
    textTransform: 'uppercase',
    color: '#F4F4F4',
  },
  emailText: {
    fontFamily: fonts.mono,
    fontSize: 13,
    color: '#7C7C7C',
  },
  scanner: {
    flexDirection: 'row',
    gap: 5,
    width: '100%',
    maxWidth: 230,
  },
  seg: {
    flex: 1,
    height: 6,
    backgroundColor: colors.accent,
  },
  warningBox: {
    borderWidth: 2,
    borderColor: '#2C2C2C',
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  warningDot: {
    width: 8,
    height: 8,
    backgroundColor: colors.accent,
    transform: [{ rotate: '45deg' }],
  },
  warningText: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1,
    color: '#7C7C7C',
    textTransform: 'uppercase',
    flex: 1,
  },
});
