// PressableScale makes anything you can tap feel alive: it shrinks to 0.97 of
// its size while your finger is down, then springs back when you let go. Wrap a
// button, a tile or a list row in it. If the phone has "reduce motion" on, the
// size stays the same so the app never feels jumpy.
import { useRef } from 'react';
import { Animated, Pressable } from 'react-native';
import useReduceMotion from '../hooks/useReduceMotion';

export default function PressableScale({ onPress, style, children, isDisabled }) {
  const isReduceMotionOn = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  // Shrink a little while the finger is down.
  function handlePressIn() {
    if (isReduceMotionOn) { return; }
    Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 40, bounciness: 0 }).start();
  }

  // Spring back to the normal size when the finger lifts.
  function handlePressOut() {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 8 }).start();
  }

  return (
    <Pressable onPress={onPress} onPressIn={handlePressIn} onPressOut={handlePressOut} disabled={isDisabled}>
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}
