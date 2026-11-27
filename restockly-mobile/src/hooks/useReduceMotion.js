// useReduceMotion answers one question: has this phone turned on the
// accessibility setting "reduce motion"? Why we ask first: some people feel sick
// from sliding and zooming, so when the setting is on we skip our animations and
// simply show the finished result.
import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export default function useReduceMotion() {
  const [isReduceMotionOn, setIsReduceMotionOn] = useState(false);

  // Ask once on mount, then keep listening in case the setting is changed later.
  useEffect(() => {
    let isStillMounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((isOn) => {
      if (isStillMounted) { setIsReduceMotionOn(isOn); }
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setIsReduceMotionOn);
    return () => { isStillMounted = false; subscription.remove(); };
  }, []);

  return isReduceMotionOn;
}
