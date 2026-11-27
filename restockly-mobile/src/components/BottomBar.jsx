// BottomBar is the bar that sticks to the bottom of the sale screen.
// Why it stays put: the total and the big "Save sale" button must always be one
// thumb-reach away, however long the bill grows.
import { StyleSheet, Text, View } from 'react-native';
import BigButton from './BigButton';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';
import { strings } from '../strings/en';

// The labels can be changed by the caller, so the same bar works on the sale
// screen ("Total / Save sale") and the receive screen ("Delivery / Save delivery").
export default function BottomBar({ total, onSave, isSaving, isDisabled, hint, label, totalLabel, valueText }) {
  return (
    <View style={styles.bar}>
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>{totalLabel || strings.sale.total}</Text>
        <Text style={styles.totalValue}>{valueText || '₹' + total}</Text>
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <BigButton label={label || strings.sale.save} iconName="checkmark-circle-outline" onPress={onSave} isLoading={isSaving} isDisabled={isDisabled} />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalLabel: { fontSize: fonts.body, fontWeight: weights.semibold, color: colors.textMuted },
  totalValue: { fontSize: fonts.title, fontWeight: weights.bold, color: colors.text },
  hint: { fontSize: fonts.small, color: colors.textMuted }
});
