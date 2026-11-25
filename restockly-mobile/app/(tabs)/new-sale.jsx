// The Quick Sale screen: tap products, watch the total grow, save in one tap.
// Why: a busy counter needs the whole sale done in seconds, with nothing typed.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AppScreen from '../../src/components/AppScreen';
import SearchBox from '../../src/components/SearchBox';
import ListRow from '../../src/components/ListRow';
import CartRow from '../../src/components/CartRow';
import BottomBar from '../../src/components/BottomBar';
import EmptyState from '../../src/components/EmptyState';
import InfoCard from '../../src/components/InfoCard';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';
import FadeInView from '../../src/components/FadeInView';
import SuccessTick from '../../src/components/SuccessTick';
import { listProducts } from '../../src/api/products';
import { saveSale } from '../../src/api/sales';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { fonts, weights } from '../../src/theme/fonts';
import { strings } from '../../src/strings/en';

export default function NewSaleScreen() {
  const [products, setProducts] = useState([]); const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(true); const [errorMessage, setErrorMessage] = useState('');
  const [cart, setCart] = useState([]); const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState(''); const [saveError, setSaveError] = useState('');
  const [warningLines, setWarningLines] = useState([]); const [saveTick, setSaveTick] = useState(0);

  // Fetch this shop's products, so the shopkeeper can tap one to sell it.
  async function loadProducts() {
    setIsLoading(true); setErrorMessage('');
    try { setProducts(await listProducts(searchText.trim())); } catch (error) { setErrorMessage(error.message); }
    setIsLoading(false);
  }
  // Load the list once, when the screen first opens.
  useEffect(() => { loadProducts(); }, []);

  // Add a product to the sale, or raise its quantity by one if it is already in.
  function addProduct(product) {
    const inCart = cart.some((item) => item.productId === product.id);
    setCart(inCart ? cart.map((item) => item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item) : cart.concat({ productId: product.id, name: product.name, unitPrice: product.sellPrice, quantity: 1 }));
  }
  // Change one line's quantity, but never below one.
  function changeQuantity(productId, step) {
    setCart(cart.map((item) => item.productId === productId ? { ...item, quantity: Math.max(1, item.quantity + step) } : item));
  }
  // Take one line out of the sale.
  function removeItem(productId) { setCart(cart.filter((item) => item.productId !== productId)); }

  // Send the sale to the backend, which prices it and takes the stock off.
  async function handleSave() {
    setSaveError(''); setIsSaving(true);
    try {
      const reply = await saveSale(cart.map((item) => ({ productId: item.productId, quantity: item.quantity })));
      setNotice(strings.sale.saved + ' · ₹' + reply.sale.totalAmount);
      setWarningLines(reply.stockWarnings || []);
      setCart([]); setSaveTick(saveTick + 1);
    } catch (error) { setSaveError(error.message); }
    setIsSaving(false);
  }

  if (isLoading) return <LoadingView message={strings.common.loading} />;
  if (errorMessage !== '') return <ErrorView message={errorMessage} onRetry={loadProducts} />;

  // The running total, added up on the phone just so the shopkeeper sees it.
  const cartTotal = Math.round(cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) * 100) / 100;

  return (
    <AppScreen gradientTitle={strings.sale.title} gradientSubtitle={strings.sale.subtitle} bottomBar={<BottomBar total={cartTotal} onSave={handleSave} isSaving={isSaving} isDisabled={cart.length === 0} hint={cart.length === 0 ? strings.sale.emptyHint : ''} />}>
      {notice !== '' ? <InfoCard><View style={styles.noticeRow}><SuccessTick key={saveTick} /><Text style={styles.notice}>{notice}</Text></View>{warningLines.map((line, index) => <Text key={index} style={styles.warning}>{line}</Text>)}</InfoCard> : null}
      {saveError !== '' ? <InfoCard><Text style={styles.errorText}>{saveError}</Text></InfoCard> : null}
      <SearchBox value={searchText} onChangeText={setSearchText} onSubmit={loadProducts} placeholder={strings.sale.searchPlaceholder} />
      {products.length === 0 ? (
        <EmptyState iconName="cube-outline" title={strings.sale.emptyProductsTitle} message={strings.sale.emptyProductsMessage} />
      ) : (
        <FadeInView>
          {products.map((product) => (
            <ListRow key={product.id} iconName="pricetag-outline" title={product.name} subtitle={product.currentStock + ' ' + product.unit} rightText={'₹' + product.sellPrice} onPress={() => addProduct(product)} />
          ))}
        </FadeInView>
      )}
      {cart.length > 0 ? <Text style={styles.sectionTitle}>{strings.sale.cartTitle}</Text> : null}
      {cart.map((item) => (
        <CartRow key={item.productId} item={item} onIncrease={() => changeQuantity(item.productId, 1)} onDecrease={() => changeQuantity(item.productId, -1)} onRemove={() => removeItem(item.productId)} />
      ))}
    </AppScreen>
  );
}

const styles = StyleSheet.create({ noticeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, sectionTitle: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text, marginTop: spacing.md, marginBottom: spacing.sm }, notice: { fontSize: fonts.body, fontWeight: weights.semibold, color: colors.ok }, warning: { fontSize: fonts.small, color: colors.soon, marginTop: spacing.xs }, errorText: { fontSize: fonts.small, fontWeight: weights.medium, color: colors.critical } });

