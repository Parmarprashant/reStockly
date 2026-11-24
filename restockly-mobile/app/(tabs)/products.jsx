// The product list: every item this shop sells, with its stock and price.
// Why: seeing stock at a glance is what turns a list into a reorder decision.
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import AppScreen from '../../src/components/AppScreen';
import SearchBox from '../../src/components/SearchBox';
import ListRow from '../../src/components/ListRow';
import EmptyState from '../../src/components/EmptyState';
import FloatingButton from '../../src/components/FloatingButton';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';
import FadeInView from '../../src/components/FadeInView';
import { listProducts } from '../../src/api/products';
import { strings } from '../../src/strings/en';

export default function ProductListScreen() {
  const router = useRouter();
  const [products, setProducts] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Fetch this shop's products. "isPull" is true after a pull-down refresh, so
  // we show the small spinner instead of the full-screen one.
  async function loadProducts(isPull) {
    if (isPull) { setIsRefreshing(true); } else { setIsLoading(true); }
    setErrorMessage('');
    try {
      setProducts(await listProducts(searchText.trim()));
    } catch (error) { setErrorMessage(error.message); }
    setIsRefreshing(false);
    setIsLoading(false);
  }

  // Load the list once, when the screen first opens.
  useEffect(() => { loadProducts(false); }, []);

  // The quiet line under each name: how many are left, and in what unit.
  function describeStock(product) {
    return product.currentStock + ' ' + product.unit;
  }

  if (isLoading) return <LoadingView message={strings.common.loading} />;
  if (errorMessage !== '') return <ErrorView message={errorMessage} onRetry={() => loadProducts(false)} />;

  return (
    <AppScreen
      gradientTitle={strings.product.listTitle}
      floatingAction={products.length > 0 ? <FloatingButton onPress={() => router.push('/products/new')} /> : null}
      onRefresh={() => loadProducts(true)}
      isRefreshing={isRefreshing}
    >
      <SearchBox value={searchText} onChangeText={setSearchText} onSubmit={() => loadProducts(false)} placeholder={strings.product.searchPlaceholder} />
      {products.length === 0 ? (
        <EmptyState
          iconName="cube-outline"
          title={searchText.trim() === '' ? strings.product.emptyTitle : strings.product.noResults}
          message={strings.product.emptyMessage}
          actionLabel={strings.product.addTitle}
          onAction={() => router.push('/products/new')}
        />
      ) : (
        <FadeInView>
          {products.map((product) => (
            <ListRow
              key={product.id}
              iconName="pricetag-outline"
              title={product.name}
              subtitle={describeStock(product)}
              rightText={'₹' + product.sellPrice}
              badgeLabel={product.currentStock === 0 ? strings.product.outOfStock : null}
              onPress={() => router.push('/products/' + product.id)}
            />
          ))}
        </FadeInView>
      )}
    </AppScreen>
  );
}

