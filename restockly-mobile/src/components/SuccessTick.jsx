// SuccessTick is a small green circle with a white tick that pops in when a save
// works. Why: a quick "done!" the shopkeeper can see from across the counter,
// with no reading needed. With "reduce motion" on, it simply appears full size.
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useReduceMotion from '../hooks/useReduceMotion';
import { colors } from '../theme/colors';
import { radius } from '../theme/spacing';

export default function SuccessTick() {
  const isReduceMotionOn = useReduceMotion();
  const scale = useRef(new Animated.Value(0)).current;

  // Scale the circle in with a spring so it lands with a friendly bounce.
  useEffect(() => {
    if (isReduceMotionOn) { scale.setValue(1); return; }
    Animated.spring(scale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();
  }, [isReduceMotionOn]);

  return (
    <Animated.View style={[styles.circle, { transform: [{ scale }] }]}>
      <Ionicons name="checkmark" size={22} color={colors.white} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  circle: { width: 34, height: 34, borderRadius: radius.pill, backgroundColor: colors.ok, alignItems: 'center', justifyContent: 'center' }
});
