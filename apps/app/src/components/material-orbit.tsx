import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, Text, View } from 'react-native';
import { C, UI_FONT } from '@/theme/tokens';

/** Single circular exchange orbit visual with clear spacing and reduced-motion support. */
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
  const lift = float.interpolate({ inputRange: [0, 1], outputRange: [0, -5] });

  return (
    <View
      accessible
      accessibilityLabel="Diagram illustrating factory scrap moving to a verified buyer"
      style={{
        width: '100%',
        maxWidth: 380,
        aspectRatio: 1,
        alignSelf: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: '72%',
          height: '72%',
          left: '14%',
          top: '14%',
          borderRadius: 999,
          backgroundColor: C.cream,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: '54%',
          height: '54%',
          left: '23%',
          top: '23%',
          borderRadius: 999,
          backgroundColor: C.creamWarm,
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: '62%',
          height: '62%',
          left: '19%',
          top: '19%',
          borderRadius: 999,
          borderWidth: 12,
          borderColor: '#E1D9CC',
          borderTopColor: C.accent,
          borderRightColor: '#7BE3A0',
          transform: [{ rotate }],
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          width: '36%',
          height: '36%',
          borderRadius: 999,
          alignSelf: 'center',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.line,
          shadowColor: C.ink,
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.1,
          shadowRadius: 16,
          elevation: 6,
          transform: [{ translateY: lift }, { scale: press }],
        }}
      >
        <View
          style={{
            width: '68%',
            height: '68%',
            borderRadius: 999,
            borderWidth: 8,
            borderColor: C.accentPale,
            borderTopColor: C.accent,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: C.creamSoft,
          }}
        >
          <View
            style={{
              width: '54%',
              height: '54%',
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
          top: 12,
          left: 6,
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.lineStrong,
          shadowColor: C.ink,
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 2,
        }}
      >
        <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.ink }}>
          Factory scrap
        </Text>
      </View>

      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: 6,
          bottom: 58,
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 999,
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.lineStrong,
          shadowColor: C.ink,
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 2,
        }}
      >
        <Text style={{ fontFamily: UI_FONT, fontSize: 12, fontWeight: '700', color: C.ink }}>
          Verified pickup
        </Text>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Replay material motion"
        onPress={replay}
        style={({ pressed }) => ({
          position: 'absolute',
          bottom: 4,
          alignSelf: 'center',
          minHeight: 42,
          paddingHorizontal: 18,
          justifyContent: 'center',
          borderRadius: 999,
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.lineStrong,
          opacity: pressed ? 0.72 : 1,
        })}
      >
        <Text
          style={{
            fontFamily: UI_FONT,
            fontSize: 11,
            fontWeight: '700',
            color: C.ink,
            letterSpacing: 0.7,
          }}
        >
          REPLAY MOTION
        </Text>
      </Pressable>
    </View>
  );
}
