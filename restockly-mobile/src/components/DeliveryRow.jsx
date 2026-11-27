// DeliveryRow is one line in a delivery: the product name, a big "− 2 +"
// stepper, a small cost price box, and a remove button.
// Why its own component: every line repeats the same three controls, so the
// screen reads like a simple list and every row looks the same.
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import QuantityStepper from './QuantityStepper';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';
import { strings } from '../strings/en';

export default function DeliveryRow({ item, onChangeCostPrice, onIncrease, onDecrease, onRemove }) {
  return (
    <View style={styles.row}>
      <View style={styles.topLine}>
        <Text style={styles.name}>{item.name}</Text>
        <Pressable onPress={onRemove} style={styles.remove}>
          <Ionicons name="close" size={20} color={colors.critical} />
        </Pressable>
      </View>
      <View style={styles.bottomLine}>
        <QuantityStepper quantity={item.quantity} onIncrease={onIncrease} onDecrease={onDecrease} />
        <View style={styles.costBox}>
          <Text style={styles.costLabel}>{strings.stockReceipt.costLabel}</Text>
          <TextInput
            style={styles.costInput}
            value={item.costPrice}
            onChangeText={onChangeCostPrice}
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            keyboardType="numeric"
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { backgroundColor: colors.card, borderRadius: radius.card, padding: spacing.md, marginBottom: spacing.md, shadowColor: '#0B1F17', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  topLine: { flexDirection: 'row', alignItems: 'center' },
  name: { flex: 1, fontSize: fonts.body, fontWeight: weights.semibold, color: colors.text },
  remove: { padding: spacing.xs },
  bottomLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm },
  costBox: { flexDirection: 'row', alignItems: 'center' },
  costLabel: { fontSize: fonts.small, fontWeight: weights.semibold, color: colors.textMuted, marginRight: spacing.sm },
  costInput: { width: 84, minHeight: 44, borderRadius: radius.input, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: spacing.md, fontSize: fonts.body, color: colors.text, textAlign: 'right' }
});
