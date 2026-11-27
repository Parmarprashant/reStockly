// ListRow is one line in a list: a small icon, a title, a quiet subtitle, an
// optional note or warning badge on the right, and a chevron.
// Why one row for both lists: suppliers and products then look and behave the
// same, and a brand new list needs no new styling.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import PressableScale from './PressableScale';
import StatusBadge from './StatusBadge';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';

export default function ListRow({ iconName, title, subtitle, rightText, badgeLabel, onPress }) {
  // A soft tap vibration. If the phone cannot vibrate, we simply continue.
  async function handlePress() {
    try {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) { /* vibration is optional, so a failure here is safe */ }
    if (onPress) {
      onPress();
    }
  }

  return (
    <PressableScale onPress={handlePress} style={styles.row}>
      <View style={styles.iconCircle}>
        <Ionicons name={iconName || 'pricetag-outline'} size={22} color={colors.primary} />
      </View>
      <View style={styles.textBlock}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        {badgeLabel ? <View style={styles.badgeSpacing}><StatusBadge status="critical" label={badgeLabel} /></View> : null}
      </View>
      {rightText ? <Text style={styles.rightText}>{rightText}</Text> : null}
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 76, backgroundColor: colors.card, borderRadius: radius.card, padding: spacing.lg, marginBottom: spacing.md, shadowColor: '#0B1F17', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  iconCircle: { width: 46, height: 46, borderRadius: radius.pill, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' },
  textBlock: { flex: 1, marginLeft: spacing.lg },
  title: { fontSize: fonts.body, fontWeight: weights.semibold, color: colors.text },
  subtitle: { fontSize: fonts.small, color: colors.textMuted, marginTop: spacing.xs },
  badgeSpacing: { marginTop: spacing.sm },
  rightText: { fontSize: fonts.small, fontWeight: weights.semibold, color: colors.textMuted, marginRight: spacing.sm }
});
