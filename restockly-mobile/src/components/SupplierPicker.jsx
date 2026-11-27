// SupplierPicker lets the shopkeeper say who stocks this item, using the same
// round chips as the rest of the app plus a "No supplier" choice.
// Why its own component: the product form stays short, and the "you have no
// suppliers yet" hint (with its button) lives in exactly one place.
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import ChipPicker from './ChipPicker';
import BigButton from './BigButton';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { fonts } from '../theme/fonts';
import { strings } from '../strings/en';

export default function SupplierPicker({ options, selectedId, onSelect }) {
  const router = useRouter();

  // When the only choice is "No supplier", there is nothing to link yet.
  if (options.length <= 1) {
    return (
      <View style={styles.wrapper}>
        <Text style={styles.hint}>{strings.product.noSuppliers}</Text>
        <BigButton label={strings.supplier.addTitle} variant="secondary" iconName="add" onPress={() => router.push('/suppliers/new')} />
      </View>
    );
  }

  return (
    <ChipPicker label={strings.product.supplierLabel} options={options} selectedValues={[selectedId]} onToggle={onSelect} />
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  hint: { fontSize: fonts.small, color: colors.textMuted, marginBottom: spacing.md }
});
