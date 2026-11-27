// AnimatedNumber counts from 0 up to the target number in about 600 milliseconds.
// Why: a number that ticks upward draws the eye to the stat card and feels alive.
// Counting needs the plain driver (not the native one) because we read the value
// back on each frame. If "reduce motion" is on, we show the final number at once.
import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import useReduceMotion from '../hooks/useReduceMotion';

export default function AnimatedNumber({ value, style }) {
  const isReduceMotionOn = useReduceMotion();
  const targetNumber = Number(value) || 0;
  const [shownNumber, setShownNumber] = useState(0);
  const counter = useRef(new Animated.Value(0)).current;

  // Count up whenever the target changes.
  useEffect(() => {
    if (isReduceMotionOn) { setShownNumber(targetNumber); return; }
    counter.setValue(0);
    const listenerId = counter.addListener(({ value: currentNumber }) => setShownNumber(Math.round(currentNumber)));
    Animated.timing(counter, { toValue: targetNumber, duration: 600, useNativeDriver: false }).start();
    return () => counter.removeListener(listenerId);
  }, [targetNumber, isReduceMotionOn]);

  return <Animated.Text style={style}>{isReduceMotionOn ? targetNumber : shownNumber}</Animated.Text>;
}
