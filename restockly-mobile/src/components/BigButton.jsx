// BigButton is the only button in the app. It is always at least 56 pixels tall
// so a shopkeeper in a hurry can tap it with one hand.
// Why one button: every screen then gets the same size, colours and tap feedback.
import { ActivityIndicator, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import PressableScale from './PressableScale';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';

// The text colour for each variant. The box colour lives in the styles below.
const TEXT_COLOURS = { primary: colors.white, secondary: colors.primary, danger: colors.white };

export default function BigButton({ label, onPress, variant, iconName, isLoading, isDisabled, style }) {
  const variantName = variant || 'primary';
  const isBlocked = Boolean(isLoading) || Boolean(isDisabled);

  // A short vibration confirms the tap. If the phone cannot vibrate, we go on.
  async function handlePress() {
    if (isBlocked) {
      return;
    }
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } catch (error) { /* vibration is optional, so a failure is safe to ignore */ }
    if (onPress) {
      onPress();
    }
  }

  return (
    <PressableScale
      onPress={handlePress}
      isDisabled={isBlocked}
      style={[styles.button, styles[variantName], isBlocked ? styles.blocked : null, style]}
    >
      {isLoading ? (
        <ActivityIndicator color={TEXT_COLOURS[variantName]} />
      ) : (
        <>
          {iconName ? (
            <Ionicons name={iconName} size={22} color={TEXT_COLOURS[variantName]} style={styles.icon} />
          ) : null}
          <Text style={[styles.label, { color: TEXT_COLOURS[variantName] }]}>{label}</Text>
        </>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 56, borderRadius: radius.button, borderWidth: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg, marginTop: spacing.md },
  primary: { backgroundColor: colors.primary, borderColor: colors.primary },
  secondary: { backgroundColor: colors.card, borderColor: colors.primary },
  danger: { backgroundColor: colors.critical, borderColor: colors.critical },
  blocked: { opacity: 0.6 },
  label: { fontSize: fonts.body, fontWeight: weights.semibold },
  icon: { marginRight: spacing.sm }
});
