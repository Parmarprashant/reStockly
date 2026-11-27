// ActionCard is one tile in the home screen's 2-column grid.
// Why a grid: two columns of colourful cards feel more alive than a long list,
// and each card is still big enough to hit with one finger in a busy shop.
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import PressableScale from './PressableScale';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';

// Each tile has its own accent. "tone" picks the icon circle colour and the
// faint wash behind it, so the grid is colourful but still calm.
const TONES = {
  green:   { icon: colors.primary, wash: '#E6F2ED' },
  saffron: { icon: colors.accent,  wash: '#FFF1E0' },
  red:     { icon: colors.critical, wash: '#FDECEA' },
  amber:   { icon: colors.soon,     wash: '#FDF0D6' }
};

export default function ActionCard({ iconName, title, subtitle, badgeCount, tone, onPress }) {
  const toneStyle = TONES[tone] || TONES.green;

  // A soft tap vibration, then the caller decides where to go.
  async function handlePress() {
    try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch (error) { /* optional */ }
    if (onPress) onPress();
  }

  return (
    <PressableScale onPress={handlePress} style={styles.tile}>
      <View style={[styles.iconCircle, { backgroundColor: toneStyle.wash }]}>
        <Ionicons name={iconName} size={28} color={toneStyle.icon} />
      </View>
      {badgeCount > 0 ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badgeCount}</Text>
        </View>
      ) : null}
      <Text style={styles.title} numberOfLines={1}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle} numberOfLines={2}>{subtitle}</Text> : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  tile: { backgroundColor: colors.card, borderRadius: radius.card, padding: spacing.md, aspectRatio: 1, justifyContent: 'flex-end', shadowColor: '#0B1F17', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  iconCircle: { position: 'absolute', top: spacing.md, left: spacing.md, width: 52, height: 52, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text, marginTop: spacing.sm },
  subtitle: { fontSize: fonts.small, color: colors.textMuted, marginTop: 2 },
  badge: { position: 'absolute', top: spacing.md, right: spacing.md, minWidth: 22, height: 22, borderRadius: radius.pill, backgroundColor: colors.critical, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { fontSize: 12, fontWeight: weights.bold, color: colors.white }
});
