// FadeInView fades its children in and slides them up 16 pixels when they first
// appear. Why: a gentle rise makes a list feel friendly instead of popping in.
// Give it a "delay" (in milliseconds) to make several items appear one after
// another. If the phone has "reduce motion" on, the content just appears at once.
import { useEffect, useRef } from 'react';
import { Animated } from 'react-native';
import useReduceMotion from '../hooks/useReduceMotion';

export default function FadeInView({ children, delay, style }) {
  const isReduceMotionOn = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;

  // Play the short fade-and-rise once. We use the native driver so the phone's
  // graphics chip does the work and the screen never stutters.
  useEffect(() => {
    if (isReduceMotionOn) { progress.setValue(1); return; }
    Animated.timing(progress, { toValue: 1, duration: 400, delay: delay || 0, useNativeDriver: true }).start();
  }, [isReduceMotionOn]);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });

  return (
    <Animated.View style={[style, { opacity: progress, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}
