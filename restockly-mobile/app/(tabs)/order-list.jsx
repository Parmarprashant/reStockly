// The Order List screen: what to order today, grouped by the supplier who delivers
// it, and one tap to send each supplier's order on WhatsApp. Why: a shopkeeper
// orders per supplier (one call, one delivery), so the screen and message match.
import { useEffect, useState } from 'react';
import { Linking, Switch, StyleSheet, Text, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import AppScreen from '../../src/components/AppScreen';
import InfoCard from '../../src/components/InfoCard';
import StatusBadge from '../../src/components/StatusBadge';
import SupplierOrderCard from '../../src/components/SupplierOrderCard';
import OrderItemRow from '../../src/components/OrderItemRow';
import EmptyState from '../../src/components/EmptyState';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';
import { loadSuggestions, loadShopName, countSales } from '../../src/api/reorder';
import { listSuppliers } from '../../src/api/suppliers';
import { listProducts } from '../../src/api/products';
import { buildOrderMessage, buildWhatsAppLink } from '../../src/utils/buildOrderMessage';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { fonts, weights } from '../../src/theme/fonts';
import { strings } from '../../src/strings/en';

// Turn a list of rows into a plain "id -> field" lookup object.
// Guard: a missing or empty list just gives an empty lookup, never a crash.
function makeLookup(rows, idKey, valueKey) { const lookup = {}; (rows || []).forEach((row) => { lookup[row[idKey]] = row[valueKey]; }); return lookup; }

export default function OrderListScreen() {
  const [groups, setGroups] = useState([]); const [noSupplierItems, setNoSupplierItems] = useState([]);
  const isFocused = useIsFocused();
  const [summary, setSummary] = useState({ critical: 0, soon: 0, ok: 0 }); const [quantities, setQuantities] = useState({});
  const [includeOk, setIncludeOk] = useState(false); const [hasSales, setHasSales] = useState(true);
  const [shopName, setShopName] = useState(''); const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false); const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');

  // Fetch everything at once, then join each supplier's phone and each product's
  // unit onto the suggestions, and start every quantity at the suggested number.
  async function loadData(isPull) {
    if (isPull) { setIsRefreshing(true); } else { setIsLoading(true); }
    setErrorMessage(''); setNotice('');
    try {
      const [reply, suppliers, products, shop, salesCount] = await Promise.all([
        loadSuggestions(includeOk), listSuppliers(''), listProducts(''), loadShopName(), countSales()
      ]);
      const phoneById = makeLookup(suppliers, 'id', 'phone');
      const unitById = makeLookup(products, 'id', 'unit');
      const withUnit = (item) => ({ ...item, unit: unitById[item.productId] || '' });
      // Guard: if the server ever forgets "suppliers", fall back to an empty list
      // instead of crashing the screen with "cannot read map of undefined".
      const withPhone = (reply.suppliers || []).map((group) => ({ ...group, phone: phoneById[group.supplierId] || '', items: (group.items || []).map(withUnit) }));
      // Guard: if "noSupplierItems" is missing, use an empty list.
      const noSupplier = (reply.noSupplierItems || []).map(withUnit);
      const seeded = {};
      // Seed each supplier group's items with their suggested quantity.
      // Guard: a group with no "items" is simply skipped, never a crash.
      withPhone.forEach((group) => (group.items || []).forEach((item) => { seeded[item.productId] = item.suggestedQty; }));
      // The no-supplier entries are single items (not groups), so seed them directly.
      noSupplier.forEach((item) => { seeded[item.productId] = item.suggestedQty; });
      // Guard: if "summary" is missing, fall back to all-zero counts so the badges still show.
      setShopName(shop); setHasSales(salesCount > 0); setSummary(reply.summary || { critical: 0, soon: 0, ok: 0 });
      setGroups(withPhone); setNoSupplierItems(noSupplier); setQuantities(seeded);
    } catch (error) { setErrorMessage(error.message); }
    setIsLoading(false); setIsRefreshing(false);
  }
  // Load when the screen opens, when the "show fine items" switch flips, and when
  // we come back from Receive Stock, so the items just received leave the list.
  useEffect(() => { if (isFocused) { loadData(false); } }, [includeOk, isFocused]);

  // Change one item's order quantity, but never below zero.
  function changeQuantity(productId, step) {
    setQuantities({ ...quantities, [productId]: Math.max(0, (quantities[productId] || 0) + step) });
  }

  // Build this supplier's order text and open WhatsApp, ready to send.
  async function sendOnWhatsApp(group) {
    setNotice('');
    const items = group.items.map((item) => ({ name: item.name, quantity: quantities[item.productId], unit: item.unit })).filter((item) => item.quantity > 0);
    try { await Linking.openURL(buildWhatsAppLink(group.phone, buildOrderMessage(shopName, items))); } catch (error) { setNotice(strings.orderList.whatsAppFailed); }
  }

  if (isLoading) return <LoadingView message={strings.common.loading} />;
  if (errorMessage !== '') return <ErrorView message={errorMessage} onRetry={() => loadData(false)} />;

  return (
    <AppScreen gradientTitle={strings.orderList.title} gradientSubtitle={strings.orderList.subtitle} onRefresh={() => loadData(true)} isRefreshing={isRefreshing}>
      {notice !== '' ? <InfoCard><Text style={styles.notice}>{notice}</Text></InfoCard> : null}
      <InfoCard>
        <Text style={styles.summaryLabel}>{strings.orderList.summaryLabel}</Text>
        <View style={styles.summaryRow}>
          <StatusBadge status="critical" label={summary.critical + ' ' + strings.orderList.critical} />
          <View style={styles.badgeGap} />
          <StatusBadge status="soon" label={summary.soon + ' ' + strings.orderList.soon} />
        </View>
      </InfoCard>
      <View style={styles.switchRow}><Text style={styles.switchLabel}>{strings.orderList.showOk}</Text><Switch value={includeOk} onValueChange={setIncludeOk} /></View>
      {groups.length === 0 && noSupplierItems.length === 0 ? <EmptyState iconName="checkmark-circle-outline" title={strings.orderList.emptyTitle} message={hasSales ? strings.orderList.emptyMessage : strings.orderList.emptyNoSales} /> : null}
      {groups.map((group) => <SupplierOrderCard key={group.supplierId} group={group} quantities={quantities} onChangeQuantity={changeQuantity} onSend={() => sendOnWhatsApp(group)} />)}
      {noSupplierItems.length > 0 ? (
        <InfoCard><Text style={styles.supplierName}>{strings.orderList.noSupplierTitle}</Text>
          {noSupplierItems.map((item) => <OrderItemRow key={item.productId} item={item} quantity={item.suggestedQty} />)}
          <Text style={styles.hint}>{strings.orderList.noSupplierHint}</Text></InfoCard>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({ notice: { fontSize: fonts.small, color: colors.critical }, summaryLabel: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text, marginBottom: spacing.md }, summaryRow: { flexDirection: 'row', alignItems: 'center' }, badgeGap: { width: spacing.md }, switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.lg }, switchLabel: { fontSize: fonts.body, color: colors.text }, supplierName: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text }, hint: { fontSize: fonts.small, color: colors.textMuted, marginTop: spacing.md } });

