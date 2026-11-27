// HomeTile is one big tap target on the home screen: an icon, a title and a
// short line underneath.
// Why: large tiles are easy to hit with one hand while the shop is busy.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';

export default function HomeTile({ iconName, title, subtitle, badgeCount, onPress }) {
  // A soft tap vibration. If the phone cannot vibrate, we simply continue.
  async function handlePress() {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      // Vibration is optional, so a failure here is safe to ignore.
    }
    if (onPress) {
      onPress();
    }
  }

  return (
    <Pressable onPress={handlePress} style={styles.tile}>
      <View style={styles.iconCircle}>
        <Ionicons name={iconName} size={30} color={colors.primary} />
      </View>
      <View style={styles.textBlock}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      {badgeCount > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badgeCount}</Text>
        </View>
      ) : null}
      <Ionicons name="chevron-forward" size={24} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { flexDirection: 'row', alignItems: 'center', minHeight: 96, backgroundColor: colors.card, borderRadius: radius.tile, padding: spacing.lg, marginBottom: spacing.lg, shadowColor: '#0B1F17', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
  iconCircle: { width: 56, height: 56, borderRadius: radius.pill, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  textBlock: { flex: 1, marginLeft: spacing.lg },
  title: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text },
  subtitle: { fontSize: fonts.small, color: colors.textMuted, marginTop: spacing.xs },
  badge: { minWidth: 24, height: 24, borderRadius: radius.pill, backgroundColor: colors.critical, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xs, marginRight: spacing.sm },
  badgeText: { fontSize: fonts.small, fontWeight: weights.bold, color: colors.white }
});
