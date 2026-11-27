// QuantityStepper is the big "− 2 +" control on every cart line.
// Why big buttons: while the counter is busy, a thumb must find "plus" without
// looking, and the number in the middle says how many are in the bill.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { colors } from '../theme/colors';
import { radius, spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';

export default function QuantityStepper({ quantity, onIncrease, onDecrease }) {
  // A soft tap vibration. If the phone cannot vibrate, we simply continue.
  async function tap(handler) {
    try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch (error) { /* vibration is optional, so a failure here is safe */ }
    if (handler) { handler(); }
  }

  return (
    <View style={styles.wrapper}>
      <Pressable onPress={() => tap(onDecrease)} style={styles.button}>
        <Ionicons name="remove" size={22} color={colors.primary} />
      </Pressable>
      <Text style={styles.count}>{quantity}</Text>
      <Pressable onPress={() => tap(onIncrease)} style={styles.button}>
        <Ionicons name="add" size={22} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flexDirection: 'row', alignItems: 'center' },
  button: { width: 40, height: 40, borderRadius: radius.pill, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  count: { minWidth: 34, textAlign: 'center', fontSize: fonts.body, fontWeight: weights.bold, color: colors.text }
});
