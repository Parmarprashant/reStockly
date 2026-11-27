// OrderItemRow is one product inside a supplier card: its name, how urgent it
// is, what is on the shelf, the quantity we plan to order, and why.
// Why a row of its own: the same layout repeats for every item, so the screen
// stays short and every item reads the same way.
import { StyleSheet, Text, View } from 'react-native';
import StatusBadge from './StatusBadge';
import QuantityStepper from './QuantityStepper';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';
import { strings } from '../strings/en';

// The plain-word label on the pill for each urgency.
const URGENCY_LABEL = { critical: strings.orderList.critical, soon: strings.orderList.soon, ok: strings.orderList.ok };

export default function OrderItemRow({ item, quantity, onIncrease, onDecrease }) {
  const canEdit = Boolean(onIncrease);
  // A low-confidence item gets a gentle note, so a rough guess never looks exact.
  const lowConfidenceNote = item.confidence === 'low' ? strings.orderList.lowConfidence : '';
  const stockLine = strings.orderList.stockOnShelf + ': ' + item.currentStock + (item.unit ? ' ' + item.unit : '');

  return (
    <View style={styles.row}>
      <View style={styles.topLine}>
        <Text style={styles.name}>{item.name}</Text>
        <StatusBadge status={item.urgency} label={URGENCY_LABEL[item.urgency] || item.urgency} />
      </View>
      <Text style={styles.stock}>{stockLine}</Text>
      <View style={styles.stepperLine}>
        <Text style={styles.orderLabel}>{strings.orderList.orderQty}</Text>
        {canEdit ? (
          <QuantityStepper quantity={quantity} onIncrease={onIncrease} onDecrease={onDecrease} />
        ) : (
          <Text style={styles.readOnlyQty}>{quantity}</Text>
        )}
      </View>
      {item.reason ? <Text style={styles.reason}>{item.reason}</Text> : null}
      {lowConfidenceNote !== '' ? <Text style={styles.confidence}>{lowConfidenceNote}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md, marginTop: spacing.md },
  topLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { flex: 1, fontSize: fonts.body, fontWeight: weights.semibold, color: colors.text, marginRight: spacing.sm },
  stock: { fontSize: fonts.small, color: colors.textMuted, marginTop: spacing.xs },
  stepperLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  orderLabel: { fontSize: fonts.small, fontWeight: weights.semibold, color: colors.textMuted },
  readOnlyQty: { fontSize: fonts.body, fontWeight: weights.bold, color: colors.text },
  reason: { fontSize: fonts.small, color: colors.textMuted, marginTop: spacing.sm },
  confidence: { fontSize: fonts.small, fontStyle: 'italic', color: colors.soon, marginTop: spacing.xs }
});
