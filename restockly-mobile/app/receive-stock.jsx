// The Receive Stock screen: tap what arrived, set the count and an optional cost
// price, then save. Why like New Sale: the shopkeeper knows the "tap a product" flow.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AppScreen from '../src/components/AppScreen';
import SearchBox from '../src/components/SearchBox';
import ListRow from '../src/components/ListRow';
import DeliveryRow from '../src/components/DeliveryRow';
import BottomBar from '../src/components/BottomBar';
import ChipPicker from '../src/components/ChipPicker';
import InfoCard from '../src/components/InfoCard';
import EmptyState from '../src/components/EmptyState';
import LoadingView from '../src/components/LoadingView';
import ErrorView from '../src/components/ErrorView';
import FadeInView from '../src/components/FadeInView';
import SuccessTick from '../src/components/SuccessTick';
import { listProducts } from '../src/api/products';
import { listSuppliers } from '../src/api/suppliers';
import { saveStockReceipt } from '../src/api/stockReceipts';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { fonts, weights } from '../src/theme/fonts';
import { strings } from '../src/strings/en';

export default function ReceiveStockScreen() {
  const router = useRouter(); const params = useLocalSearchParams(); const [products, setProducts] = useState([]); const [suppliers, setSuppliers] = useState([]);
  const [searchText, setSearchText] = useState(''); const [isLoading, setIsLoading] = useState(true); const [errorMessage, setErrorMessage] = useState(''); const [items, setItems] = useState([]);
  const [supplierId, setSupplierId] = useState(''); const [isSaving, setIsSaving] = useState(false); const [notice, setNotice] = useState(''); const [saveError, setSaveError] = useState(''); const [saveTick, setSaveTick] = useState(0);

  // Fetch this shop's products, so the shopkeeper can tap what arrived.
  async function loadProducts() {
    setIsLoading(true); setErrorMessage(''); try { setProducts(await listProducts(searchText.trim())); } catch (error) { setErrorMessage(error.message); } setIsLoading(false);
  }
  // Fetch the saved suppliers for the optional chips; a failure is quietly ignored.
  async function loadSuppliers() { try { setSuppliers(await listSuppliers('')); } catch (error) { /* chips are optional */ } }
  // Fill the delivery from the Order List shortcut. Why a JSON string: router
  // params are text, so the product list is packed into one string and parsed below.
  function readShortcut() {
    setSupplierId(params.supplierId || ''); try { const picked = JSON.parse(params.items || '[]'); setItems(picked.map((line) => ({ productId: line.productId, name: line.name, quantity: line.quantity, costPrice: '' }))); } catch (error) { /* a broken shortcut starts empty */ }
  }
  // Load the products, the suppliers and any shortcut, once when the screen opens.
  useEffect(() => { loadProducts(); loadSuppliers(); readShortcut(); }, []);

  // Add a product, or raise it by one if it is already in the delivery.
  function addProduct(product) {
    const inList = items.some((line) => line.productId === product.id);
    setItems(inList ? items.map((line) => line.productId === product.id ? { ...line, quantity: line.quantity + 1 } : line) : items.concat({ productId: product.id, name: product.name, quantity: 1, costPrice: '' }));
  }
  // Change one line's quantity, but never below one.
  function changeQuantity(productId, step) { setItems(items.map((line) => line.productId === productId ? { ...line, quantity: Math.max(1, line.quantity + step) } : line)); }
  // Keep the cost price typed on one line, exactly as the shopkeeper typed it.
  function changeCostPrice(productId, text) { setItems(items.map((line) => line.productId === productId ? { ...line, costPrice: text } : line)); }
  // Take one line out of the delivery.
  function removeItem(productId) { setItems(items.filter((line) => line.productId !== productId)); }

  // Send the delivery to the backend, which adds the stock and saves the receipt.
  async function handleSave() {
    setSaveError(''); setNotice(''); setIsSaving(true);
    try {
      const lines = items.map((line) => ({ productId: line.productId, quantity: line.quantity, costPrice: line.costPrice === '' ? undefined : Number(line.costPrice) }));
      const reply = await saveStockReceipt(supplierId, lines); setItems([]); setSaveTick(saveTick + 1);
      // From the Order List we step straight back so those items leave the
      // suggestions; otherwise we stay put and show a friendly note instead.
      if (params.from === 'orderList') { router.back(); } else { setNotice(strings.stockReceipt.saved + ' · ' + reply.stockReceipt.items.length + ' ' + strings.stockReceipt.itemsCount); }
    } catch (error) { setSaveError(error.message); }
    setIsSaving(false);
  }

  if (isLoading) return <LoadingView message={strings.common.loading} />;
  if (errorMessage !== '') return <ErrorView message={errorMessage} onRetry={loadProducts} />;

  const supplierOptions = [{ value: '', label: strings.stockReceipt.noSupplier }].concat(suppliers.map((item) => ({ value: item.id, label: item.name })));
  const totalQty = items.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <AppScreen showBack edges={['top', 'left', 'right', 'bottom']} gradientTitle={strings.stockReceipt.title} gradientSubtitle={strings.stockReceipt.subtitle} bottomBar={<BottomBar label={strings.stockReceipt.save} totalLabel={strings.stockReceipt.deliveryTitle} valueText={String(totalQty)} onSave={handleSave} isSaving={isSaving} isDisabled={items.length === 0} hint={items.length === 0 ? strings.stockReceipt.emptyHint : ''} />}>
      {notice !== '' ? <InfoCard><View style={styles.noticeRow}><SuccessTick key={saveTick} /><Text style={styles.notice}>{notice}</Text></View></InfoCard> : null}
      {saveError !== '' ? <InfoCard><Text style={styles.errorText}>{saveError}</Text></InfoCard> : null}
      {suppliers.length > 0 ? <ChipPicker label={strings.stockReceipt.supplierLabel} options={supplierOptions} selectedValues={[supplierId]} onToggle={(value) => setSupplierId(supplierId === value ? '' : value)} /> : null}
      <SearchBox value={searchText} onChangeText={setSearchText} onSubmit={loadProducts} placeholder={strings.stockReceipt.searchPlaceholder} />
      {products.length === 0 ? (
        <EmptyState iconName="cube-outline" title={strings.stockReceipt.emptyProductsTitle} message={strings.stockReceipt.emptyProductsMessage} />
      ) : (
        <FadeInView>
          {products.map((product) => (
            <ListRow key={product.id} iconName="pricetag-outline" title={product.name} subtitle={product.currentStock + ' ' + product.unit} rightText={'₹' + product.costPrice} onPress={() => addProduct(product)} />
          ))}
        </FadeInView>
      )}
      {items.length > 0 ? <Text style={styles.sectionTitle}>{strings.stockReceipt.deliveryTitle}</Text> : null}
      {items.map((line) => (
        <DeliveryRow key={line.productId} item={line} onChangeCostPrice={(text) => changeCostPrice(line.productId, text)} onIncrease={() => changeQuantity(line.productId, 1)} onDecrease={() => changeQuantity(line.productId, -1)} onRemove={() => removeItem(line.productId)} />
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({ noticeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, sectionTitle: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text, marginTop: spacing.md, marginBottom: spacing.sm }, notice: { fontSize: fonts.body, fontWeight: weights.semibold, color: colors.ok }, errorText: { fontSize: fonts.small, fontWeight: weights.medium, color: colors.critical } });

