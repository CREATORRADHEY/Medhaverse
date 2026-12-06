import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, Text, View } from 'react-native';
import { C } from '@/theme/tokens';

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
      accessibilityLabel="Circular diagram illustrating industrial surplus moving to next use"
      style={{
        width: '100%',
        maxWidth: 420,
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
          backgroundColor: C.stone,
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: '62%',
          height: '62%',
          left: '19%',
          top: '19%',
          borderRadius: 999,
          backgroundColor: '#E9E3DC',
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
          borderWidth: 16,
          borderColor: '#DCD8D1',
          borderTopColor: C.orange,
          borderRightColor: '#D98A74',
          transform: [{ rotate }],
        }}
      />
      <Animated.View
        pointerEvents="none"
        style={{
          width: '44%',
          height: '44%',
          borderRadius: 999,
          alignSelf: 'center',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#F9F7F4',
          borderWidth: 1,
          borderColor: '#D7CEC4',
          shadowColor: '#4B2E24',
          shadowOffset: { width: 8, height: 14 },
          shadowOpacity: 0.18,
          shadowRadius: 18,
          elevation: 10,
          transform: [{ translateY: lift }, { scale: press }],
        }}
      >
        <View
          style={{
            width: '72%',
            height: '72%',
            borderRadius: 999,
            borderWidth: 12,
            borderColor: '#C27C64',
            borderTopColor: '#E8B6A6',
            borderRightColor: C.orange,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#F0E7DE',
          }}
        >
          <View
            style={{
              width: '62%',
              height: '62%',
              borderRadius: 999,
              backgroundColor: '#B77860',
              borderWidth: 1,
              borderColor: '#A55A42',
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
          paddingHorizontal: 13,
          paddingVertical: 8,
          borderRadius: 20,
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.line,
          shadowColor: C.ink,
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 2,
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
          paddingHorizontal: 13,
          paddingVertical: 8,
          borderRadius: 20,
          backgroundColor: C.white,
          borderWidth: 1,
          borderColor: C.line,
          shadowColor: C.ink,
          shadowOpacity: 0.06,
          shadowRadius: 8,
          elevation: 2,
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
          borderRadius: 22,
          backgroundColor: C.soft,
          borderWidth: 1,
          borderColor: C.line,
          opacity: pressed ? 0.72 : 1,
        })}
      >
        <Text style={{ fontSize: 13, fontWeight: '700', color: C.ink }}>Replay motion</Text>
      </Pressable>
    </View>
  );
}
