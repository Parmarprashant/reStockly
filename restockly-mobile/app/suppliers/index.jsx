// The supplier list: every person this shop buys its stock from.
// Why: a reorder only helps if the shopkeeper knows who to call, so this list
// is the little phone book the rest of the app leans on.
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import AppScreen from '../../src/components/AppScreen';
import ListRow from '../../src/components/ListRow';
import EmptyState from '../../src/components/EmptyState';
import FloatingButton from '../../src/components/FloatingButton';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';
import FadeInView from '../../src/components/FadeInView';
import { listSuppliers } from '../../src/api/suppliers';
import { strings } from '../../src/strings/en';

export default function SupplierListScreen() {
  const router = useRouter();
  const [suppliers, setSuppliers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Fetch this shop's suppliers. "isPull" is true when the shopkeeper pulled the
  // list down, so we show the small spinner instead of the full-screen one.
  async function loadSuppliers(isPull) {
    if (isPull) { setIsRefreshing(true); } else { setIsLoading(true); }
    setErrorMessage('');
    try {
      setSuppliers(await listSuppliers(''));
    } catch (error) {
      setErrorMessage(error.message);
    }
    setIsRefreshing(false);
    setIsLoading(false);
  }

  // Load the list once, when the screen first opens.
  useEffect(() => { loadSuppliers(false); }, []);

  // Build the one quiet line that sits under each supplier name.
  function describeSupplier(supplier) {
    const phoneText = supplier.phone || strings.supplier.noPhone;
    return phoneText + ' · ' + supplier.leadTimeDays + ' ' + strings.supplier.leadTimeInline;
  }

  if (isLoading) return <LoadingView message={strings.common.loading} />;
  if (errorMessage !== '') return <ErrorView message={errorMessage} onRetry={() => loadSuppliers(false)} />;

  return (
    <AppScreen
      showBack
      edges={['top', 'left', 'right', 'bottom']}
      gradientTitle={strings.supplier.listTitle}
      floatingAction={suppliers.length > 0 ? <FloatingButton onPress={() => router.push('/suppliers/new')} /> : null}
      onRefresh={() => loadSuppliers(true)}
      isRefreshing={isRefreshing}
    >
      {suppliers.length === 0 ? (
        <EmptyState
          iconName="people-outline"
          title={strings.supplier.emptyTitle}
          message={strings.supplier.emptyMessage}
          actionLabel={strings.supplier.addTitle}
          onAction={() => router.push('/suppliers/new')}
        />
      ) : (
        <FadeInView>
          {suppliers.map((supplier) => (
            <ListRow
              key={supplier.id}
              iconName="storefront-outline"
              title={supplier.name}
              subtitle={describeSupplier(supplier)}
              onPress={() => router.push('/suppliers/' + supplier.id)}
            />
          ))}
        </FadeInView>
      )}
    </AppScreen>
  );
}

