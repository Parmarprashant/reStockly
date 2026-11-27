// StatusBadge is the small coloured pill used for a product's urgency:
// red = critical, amber = soon, green = ok.
// Why: a shopkeeper can read the colour instantly, without reading any words.
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';

// The pill colour for each status, and a sensible default for unknown values.
const STATUS_COLOURS = {
  critical: colors.critical,
  soon: colors.soon,
  ok: colors.ok
};

export default function StatusBadge({ status, label }) {
  const badgeColour = STATUS_COLOURS[status] || colors.textMuted;

  return (
    <View style={[styles.pill, { backgroundColor: badgeColour }]}>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs
  },
  label: { fontSize: fonts.small, fontWeight: weights.semibold, color: colors.white }
});
