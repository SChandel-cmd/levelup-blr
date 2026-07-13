import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { colors, fonts } from '@/theme';

type LogLine = { text: string; done: boolean };

const LOG_LINES: LogLine[] = [
  { text: '> mounting profile………', done: true },
  { text: '> syncing 142 workouts…', done: true },
  { text: '> rebuilding avatar……', done: false },
];

/** 1A – Cold-boot splash. Shown while fonts & auth session are loading. */
export function SplashLoader({ pct = 0 }: { pct?: number }) {
  const insets = useSafeAreaInsets();

  // Float animation for the logo container
  const floatAnim = useRef(new Animated.Value(0)).current;
  // Glow pulse for the wordmark
  const glowAnim = useRef(new Animated.Value(0)).current;
  // Outer diamond rotation (CCW)
  const outerRotAnim = useRef(new Animated.Value(0)).current;
  // Inner diamond rotation (CW)
  const innerRotAnim = useRef(new Animated.Value(0)).current;
  // Scanline position
  const scanAnim = useRef(new Animated.Value(0)).current;
  // Shimmer on progress bar
  const shimmerAnim = useRef(new Animated.Value(0)).current;
  // Cursor blink
  const blinkAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.timing(outerRotAnim, { toValue: 1, duration: 4400, easing: Easing.linear, useNativeDriver: true })
    ).start();

    Animated.loop(
      Animated.timing(innerRotAnim, { toValue: 1, duration: 2600, easing: Easing.linear, useNativeDriver: true })
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, { toValue: 1, duration: 3600, easing: Easing.linear, useNativeDriver: true }),
        Animated.delay(0),
      ])
    ).start();

    Animated.loop(
      Animated.timing(shimmerAnim, { toValue: 1, duration: 1400, easing: Easing.linear, useNativeDriver: true })
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(blinkAnim, { toValue: 0, duration: 0, useNativeDriver: true }),
        Animated.delay(500),
        Animated.timing(blinkAnim, { toValue: 1, duration: 0, useNativeDriver: true }),
        Animated.delay(500),
      ])
    ).start();
  }, []);

  const outerRotate = outerRotAnim.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '-315deg'] });
  const innerRotate = innerRotAnim.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '405deg'] });
  const floatY = floatAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -7] });
  const scanY = scanAnim.interpolate({ inputRange: [0, 1], outputRange: [-60, 800] });
  const shimmerX = shimmerAnim.interpolate({ inputRange: [0, 1], outputRange: [-120, 320] });

  const pctStr = String(Math.round(pct)).padStart(3, '0');
  const barWidth = `${pct}%` as `${number}%`;

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Scanline */}
      <Animated.View
        pointerEvents="none"
        style={[styles.scanline, { transform: [{ translateY: scanY }] }]}
      />

      <View style={styles.topBar}>
        <Text style={styles.mono}>// LEVEL_UP.SYS</Text>
        <Text style={[styles.mono, { color: colors.accent }]}>v2.4.0</Text>
      </View>

      {/* Logo area */}
      <View style={styles.center}>
        <Animated.View style={[styles.logoWrap, { transform: [{ translateY: floatY }] }]}>
          {/* Outer rotating border */}
          <Animated.View style={[styles.outerDiamond, { transform: [{ rotate: outerRotate }] }]} />
          {/* Inner solid diamond */}
          <Animated.View style={[styles.innerDiamond, { transform: [{ rotate: innerRotate }] }]} />
        </Animated.View>

        <Animated.Text
          style={[
            styles.wordmark,
            { opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }) },
          ]}
        >
          {'Level\nUp'}
        </Animated.Text>
      </View>

      {/* Boot log */}
      <View style={styles.bootLog}>
        {LOG_LINES.map((line, i) => (
          <View key={i} style={styles.logRow}>
            <Text style={styles.mono}>{line.text} </Text>
            {line.done ? (
              <Text style={[styles.mono, { color: colors.accent }]}>OK</Text>
            ) : (
              <Animated.View style={[styles.cursor, { opacity: blinkAnim }]} />
            )}
          </View>
        ))}
      </View>

      {/* Progress bar */}
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: barWidth }]}>
          <Animated.View style={[styles.shimmer, { transform: [{ translateX: shimmerX }] }]} />
        </View>
      </View>

      <View style={styles.barLabels}>
        <Text style={styles.mono}>INITIALIZING</Text>
        <Text style={[styles.mono, { color: colors.accent }]}>{pctStr}%</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: 26,
    flexDirection: 'column',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  logoWrap: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerDiamond: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderWidth: 2,
    borderColor: '#2C2C2C',
  },
  innerDiamond: {
    width: 32,
    height: 32,
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 10,
  },
  wordmark: {
    fontFamily: fonts.display,
    fontSize: 62,
    lineHeight: 52,
    letterSpacing: -2.5,
    textTransform: 'uppercase',
    textAlign: 'center',
    color: colors.accent,
  },
  bootLog: {
    marginBottom: 18,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    lineHeight: 22,
    marginBottom: 2,
  },
  mono: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: '#7C7C7C',
    letterSpacing: 0.5,
    lineHeight: 22,
  },
  cursor: {
    width: 8,
    height: 12,
    backgroundColor: colors.accent,
  },
  barTrack: {
    height: 8,
    backgroundColor: '#1C1C1C',
    borderWidth: 1,
    borderColor: '#2C2C2C',
    overflow: 'hidden',
    marginBottom: 9,
  },
  barFill: {
    height: '100%',
    backgroundColor: colors.accent,
    overflow: 'hidden',
  },
  shimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 40,
    backgroundColor: 'rgba(255,255,255,0.55)',
  },
  barLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  scanline: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'rgba(214,255,0,0.04)',
  },
});
