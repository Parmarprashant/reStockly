// CartRow is one line in the sale: what was chosen and how many.
// Why its own component: the stepper, the remove button and the small bit of
// maths stay in one place, so the sale screen reads like a simple list.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QuantityStepper from './QuantityStepper';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';

export default function CartRow({ item, onIncrease, onDecrease, onRemove }) {
  const lineTotal = Math.round(item.unitPrice * item.quantity * 100) / 100;

  return (
    <View style={styles.row}>
      <View style={styles.textBlock}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.line}>{'₹' + item.unitPrice + ' × ' + item.quantity + ' = ₹' + lineTotal}</Text>
      </View>
      <QuantityStepper quantity={item.quantity} onIncrease={onIncrease} onDecrease={onDecrease} />
      <Pressable onPress={onRemove} style={styles.remove}>
        <Ionicons name="close" size={20} color={colors.critical} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.card, padding: spacing.md, marginBottom: spacing.md, shadowColor: '#0B1F17', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  textBlock: { flex: 1, marginRight: spacing.sm },
  name: { fontSize: fonts.body, fontWeight: weights.semibold, color: colors.text },
  line: { fontSize: fonts.small, color: colors.textMuted, marginTop: spacing.xs },
  remove: { marginLeft: spacing.sm, padding: spacing.xs }
});
