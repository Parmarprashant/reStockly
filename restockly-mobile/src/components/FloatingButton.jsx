// FloatingButton is the round green "+" button that floats over a list.
// Why: it stays in the same corner while the list scrolls, so adding an item is
// always one easy thumb-reach away.
import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';

export default function FloatingButton({ iconName, onPress }) {
  // A short vibration confirms the tap. If the phone cannot vibrate, we go on.
  async function handlePress() {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) { /* vibration is optional, so a failure here is safe */ }
    if (onPress) {
      onPress();
    }
  }

  return (
    <Pressable onPress={handlePress} style={styles.button}>
      <Ionicons name={iconName || 'add'} size={32} color={colors.white} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.lg,
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0B1F17',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6
  }
});
