// SupplierOrderCard is one supplier's block on the Order List: who they are,
// every item we plan to order from them, the one-tap WhatsApp button, and a
// shortcut that opens Receive Stock for this supplier. Why its own component:
// the card repeats for every supplier, so the screen stays short and every card
// looks and behaves the same.
import { StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import InfoCard from './InfoCard';
import BigButton from './BigButton';
import OrderItemRow from './OrderItemRow';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';
import { strings } from '../strings/en';

export default function SupplierOrderCard({ group, quantities, onChangeQuantity, onSend }) {
  const router = useRouter();

  // Hand this supplier's items to the Receive Stock screen, already filled in.
  // Why one JSON string: router params are plain text in the address, so the
  // suggested list is packed into a single string and read back there. "from"
  // tells that screen to come back here and reload after the delivery is saved.
  function markReceived() {
    const lines = group.items.map((item) => ({ productId: item.productId, name: item.name, quantity: quantities[item.productId] })).filter((line) => line.quantity > 0);
    router.push({ pathname: '/receive-stock', params: { supplierId: group.supplierId, items: JSON.stringify(lines), from: 'orderList' } });
  }

  return (
    <InfoCard>
      <Text style={styles.name}>{group.supplierName}</Text>
      <Text style={styles.phone}>{group.phone || strings.orderList.noPhone}</Text>
      {group.items.map((item) => (
        <OrderItemRow key={item.productId} item={item} quantity={quantities[item.productId]} onIncrease={() => onChangeQuantity(item.productId, 1)} onDecrease={() => onChangeQuantity(item.productId, -1)} />
      ))}
      <BigButton label={strings.orderList.sendWhatsApp} iconName="logo-whatsapp" onPress={onSend} />
      <BigButton label={strings.orderList.markReceived} variant="secondary" iconName="download-outline" onPress={markReceived} />
    </InfoCard>
  );
}

const styles = StyleSheet.create({ name: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text }, phone: { fontSize: fonts.small, color: colors.textMuted, marginTop: spacing.xs } });
