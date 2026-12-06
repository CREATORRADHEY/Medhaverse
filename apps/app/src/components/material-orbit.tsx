import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, Text, View } from 'react-native';
import { C } from '@/theme/tokens';

/** Inline tactile pill capsule matching the centered hero typography motif. */
export function HeroCapsule() {
  const useNativeDriver = Platform.OS !== 'web';
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (!active || enabled) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1, duration: 2400, useNativeDriver }),
          Animated.timing(pulse, { toValue: 0, duration: 2400, useNativeDriver }),
        ])
      );
      loop.start();
    });
    return () => {
      active = false;
      loop?.stop();
    };
  }, [pulse, useNativeDriver]);

  const translateY = pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -3] });

  return (
    <Animated.View
      accessible={false}
      style={{
        width: 112,
        height: 58,
        borderRadius: 999,
        backgroundColor: '#252B26',
        borderWidth: 2,
        borderColor: C.creamWarm,
        paddingHorizontal: 8,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        transform: [{ translateY }],
        shadowColor: C.ink,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.14,
        shadowRadius: 14,
        elevation: 6,
      }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 999,
          backgroundColor: C.cream,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: 18,
            height: 18,
            borderRadius: 999,
            borderWidth: 4,
            borderColor: C.accent,
          }}
        />
      </View>
      <View style={{ paddingRight: 6, alignItems: 'flex-end', gap: 2 }}>
        <View style={{ width: 28, height: 6, borderRadius: 99, backgroundColor: C.accentBright }} />
        <View style={{ width: 18, height: 6, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.45)' }} />
      </View>
    </Animated.View>
  );
}

/** Single circular material orbit visual with reduced-motion support and non-overlapping labels. */
export function MaterialOrbit() {
  const useNativeDriver = Platform.OS !== 'web';
  const [turn] = useState(() => new Animated.Value(0));
  const [float] = useState(() => new Animated.Value(0));
  const [press] = useState(() => new Animated.Value(1));
  const reduced = useRef(false);
  const ambient = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (!active) return;
      reduced.current = enabled;
      if (enabled) return;
      ambient.current = Animated.parallel([
        Animated.loop(Animated.timing(turn, { toValue: 1, duration: 22000, useNativeDriver })),
        Animated.loop(
          Animated.sequence([
            Animated.timing(float, { toValue: 1, duration: 2600, useNativeDriver }),
            Animated.timing(float, { toValue: 0, duration: 2600, useNativeDriver }),
          ])
        ),
      ]);
      ambient.current.start();
    });
    return () => {
      active = false;
      ambient.current?.stop();
    };
  }, [turn, float, useNativeDriver]);

  const replay = useCallback(() => {
    if (reduced.current) return;
    press.stopAnimation();
    press.setValue(0.93);
    Animated.spring(press, {
      toValue: 1,
      stiffness: 200,
      damping: 14,
      mass: 0.75,
      useNativeDriver,
    }).start();
  }, [press, useNativeDriver]);

  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const lift = float.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });

  return (
    <View
      accessible
      accessibilityLabel="Circular diagram illustrating industrial surplus moving to verified handoff"
      style={{
        width: '100%',
        maxWidth: 390,
        aspectRatio: 1,
        alignSelf: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: '80%',
          height: '80%',
          left: '10%',
          top: '10%',
          borderRadius: 999,
          backgroundColor: C.cream,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: '60%',
          height: '60%',
          left: '20%',
          top: '20%',
          borderRadius: 999,
          backgroundColor: C.creamWarm,
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: '68%',
          height: '68%',
          left: '16%',
          top: '16%',
          borderRadius: 999,
          borderWidth: 14,
          borderColor: '#E1D9CC',
          borderTopColor: C.accent,
          borderRightColor: '#7BE3A0',
          transform: [{ rotate }],
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          width: '42%',
          height: '42%',
          borderRadius: 999,
          alignSelf: 'center',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.line,
          shadowColor: C.ink,
          shadowOffset: { width: 0, height: 12 },
          shadowOpacity: 0.12,
          shadowRadius: 18,
          elevation: 8,
          transform: [{ translateY: lift }, { scale: press }],
        }}
      >
        <View
          style={{
            width: '72%',
            height: '72%',
            borderRadius: 999,
            borderWidth: 10,
            borderColor: C.accentPale,
            borderTopColor: C.accent,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: C.creamSoft,
          }}
        >
          <View
            style={{
              width: '58%',
              height: '58%',
              borderRadius: 999,
              backgroundColor: C.ink,
            }}
          />
        </View>
      </Animated.View>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 8,
          left: 4,
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.line,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '700', color: C.ink }}>Industrial surplus</Text>
      </View>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: 4,
          bottom: 58,
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.line,
        }}
      >
        <Text style={{ fontSize: 12, fontWeight: '700', color: C.ink }}>Verified handoff</Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Replay material motion"
        onPress={replay}
        style={({ pressed }) => ({
          position: 'absolute',
          bottom: 4,
          alignSelf: 'center',
          minHeight: 44,
          paddingHorizontal: 18,
          justifyContent: 'center',
          borderRadius: 999,
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.lineStrong,
          opacity: pressed ? 0.72 : 1,
        })}
      >
        <Text style={{ fontSize: 12, fontWeight: '700', color: C.ink, letterSpacing: 0.6 }}>
          REPLAY MOTION
        </Text>
      </Pressable>
    </View>
  );
}
