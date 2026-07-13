import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { colors, fonts } from '@/theme';

/** 1B – Warm/interstitial loading. Shown between screen transitions. */
export function LoadingScreen() {
  const insets = useSafeAreaInsets();

  const outerRot = useRef(new Animated.Value(0)).current;
  const midRot = useRef(new Animated.Value(0)).current;
  const innerRot = useRef(new Animated.Value(0)).current;
  const dot1 = useRef(new Animated.Value(0.2)).current;
  const dot2 = useRef(new Animated.Value(0.2)).current;
  const dot3 = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(outerRot, { toValue: 1, duration: 6000, easing: Easing.linear, useNativeDriver: true })
    ).start();

    Animated.loop(
      Animated.timing(midRot, { toValue: 1, duration: 3400, easing: Easing.linear, useNativeDriver: true })
    ).start();

    Animated.loop(
      Animated.timing(innerRot, { toValue: 1, duration: 2000, easing: Easing.linear, useNativeDriver: true })
    ).start();

    const makeDotLoop = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0.2, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );

    makeDotLoop(dot1, 0).start();
    makeDotLoop(dot2, 200).start();
    makeDotLoop(dot3, 400).start();
  }, []);

  const outerRotate = outerRot.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '405deg'] });
  const midRotate = midRot.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '-315deg'] });
  const innerRotate = innerRot.interpolate({ inputRange: [0, 1], outputRange: ['45deg', '405deg'] });

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.center}>
        {/* Nested rotating diamonds */}
        <View style={styles.diamondWrap}>
          <Animated.View style={[styles.outerRing, { transform: [{ rotate: outerRotate }] }]} />
          <Animated.View style={[styles.midRing, { transform: [{ rotate: midRotate }] }]} />
          <Animated.View style={[styles.innerDot, { transform: [{ rotate: innerRotate }] }]} />
        </View>

        <View style={styles.labelWrap}>
          <Text style={styles.name}>Level Up</Text>
          <View style={styles.dotsRow}>
            <Text style={styles.kicker}>LOADING</Text>
            <Animated.Text style={[styles.dot, { opacity: dot1 }]}>.</Animated.Text>
            <Animated.Text style={[styles.dot, { opacity: dot2 }]}>.</Animated.Text>
            <Animated.Text style={[styles.dot, { opacity: dot3 }]}>.</Animated.Text>
          </View>
        </View>
      </View>

      <Text style={styles.footer}>// GEARING UP YOUR NEXT SESSION</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    flexDirection: 'column',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 34,
    paddingHorizontal: 26,
  },
  diamondWrap: {
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderWidth: 2,
    borderColor: '#2C2C2C',
  },
  midRing: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderWidth: 2,
    borderColor: '#FF2D6B',
  },
  innerDot: {
    width: 40,
    height: 40,
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 15,
    elevation: 12,
  },
  labelWrap: {
    alignItems: 'center',
    gap: 12,
  },
  name: {
    fontFamily: fonts.display,
    fontSize: 34,
    letterSpacing: -1,
    textTransform: 'uppercase',
    color: '#F4F4F4',
    lineHeight: 34,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kicker: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 2,
    color: '#7C7C7C',
    textTransform: 'uppercase',
  },
  dot: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: '#7C7C7C',
  },
  footer: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 1,
    color: '#7C7C7C',
    textAlign: 'center',
    textTransform: 'uppercase',
    paddingBottom: 30,
  },
});
