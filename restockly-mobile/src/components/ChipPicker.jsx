// ChipPicker shows a small row of round buttons that can be switched on and off.
// Why: tapping a day is much faster than typing it, and the same component can
// pick any short list of choices later (for example a product's unit).
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';

export default function ChipPicker({ label, hint, options, selectedValues, onToggle }) {
  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.chipRow}>
        {options.map((option) => {
          const isChosen = selectedValues.includes(option.value);
          return (
            <Pressable
              key={option.value}
              onPress={() => onToggle(option.value)}
              style={[styles.chip, isChosen ? styles.chipChosen : null]}
            >
              <Text style={[styles.chipText, isChosen ? styles.chipTextChosen : null]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  label: { fontSize: fonts.small, fontWeight: weights.semibold, color: colors.textMuted, marginBottom: spacing.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { minWidth: 48, alignItems: 'center', borderRadius: radius.pill, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.card, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, marginRight: spacing.sm, marginBottom: spacing.sm },
  chipChosen: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: fonts.small, fontWeight: weights.semibold, color: colors.textMuted },
  chipTextChosen: { color: colors.white },
  hint: { fontSize: fonts.small, color: colors.textMuted, marginTop: spacing.xs }
});
