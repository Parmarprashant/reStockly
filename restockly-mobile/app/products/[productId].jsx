// The add / edit product form: ONE screen for both jobs, since adding and editing ask the same things.
import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import AppScreen from '../../src/components/AppScreen';
import AppInput from '../../src/components/AppInput';
import BigButton from '../../src/components/BigButton';
import InfoCard from '../../src/components/InfoCard';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';
import SupplierPicker from '../../src/components/SupplierPicker';
import { getProduct, removeProduct, saveProduct } from '../../src/api/products';
import { listSuppliers } from '../../src/api/suppliers';
import { takeLastScan } from '../../src/scan/lastScan';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { fonts, weights } from '../../src/theme/fonts';
import { strings } from '../../src/strings/en';

export default function ProductFormScreen() {
  const router = useRouter();
  const productId = useLocalSearchParams().productId;
  const isNew = productId === 'new';
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [supplierOptions, setSupplierOptions] = useState([]); const [supplierId, setSupplierId] = useState('');
  const [name, setName] = useState(''); const [category, setCategory] = useState('');
  const [unit, setUnit] = useState('piece'); const [costPrice, setCostPrice] = useState('0');
  const [sellPrice, setSellPrice] = useState('0'); const [currentStock, setCurrentStock] = useState('0');
  const [packSize, setPackSize] = useState('1'); const [shelfLifeDays, setShelfLifeDays] = useState('0');
  const [barcode, setBarcode] = useState('');
  // Load the shop's suppliers (for the picker) and, when editing, the product.
  async function loadScreen() {
    setIsLoading(true);
    setLoadError('');
    try {
      const suppliers = await listSuppliers('');
      setSupplierOptions([{ value: '', label: strings.product.noSupplier }].concat(suppliers.map((item) => ({ value: item.id, label: item.name }))));
      if (!isNew) {
        const product = await getProduct(productId);
        setName(product.name); setCategory(product.category); setUnit(product.unit); setSupplierId(product.supplierId || '');
        setCostPrice(String(product.costPrice)); setSellPrice(String(product.sellPrice)); setCurrentStock(String(product.currentStock));
        setPackSize(String(product.packSize)); setShelfLifeDays(String(product.shelfLifeDays));
        // Guard: products saved before barcodes existed send no barcode, so use '' then.
        setBarcode(product.barcode || '');
      }
    } catch (error) { setLoadError(error.message); }
    setIsLoading(false);
  }
  // Load everything once, when the screen first opens.
  useEffect(() => { loadScreen(); }, []);
  // When we come back from the camera, the scanned code is waiting in the tiny
  // note-pad, so fill it in. Why a focus effect: it runs every time the form
  // becomes visible again, not only on the first open.
  useFocusEffect(useCallback(() => {
    const scannedCode = takeLastScan();
    // Guard: an empty note means the shopkeeper simply came back, so change nothing.
    if (scannedCode !== '') { setBarcode(scannedCode); }
  }, []));
  // Save the product: add a new one, or update the one being edited.
  async function handleSave() {
    if (name.trim() === '') { setFormError(strings.product.missingName); return; }
    const numbers = [costPrice, sellPrice, currentStock, packSize, shelfLifeDays].map((text) => Number(text) || 0);
    if (numbers.some((value) => value < 0)) { setFormError(strings.product.badNumber); return; }
    if (numbers[3] < 1) { setFormError(strings.product.badPackSize); return; }
    setFormError(''); setIsSaving(true);
    try {
      const fields = { name: name.trim(), category: category.trim(), unit: unit.trim(), costPrice: numbers[0], sellPrice: numbers[1], currentStock: numbers[2], packSize: numbers[3], shelfLifeDays: numbers[4], supplierId: supplierId || null, barcode: barcode.trim() };
      await saveProduct(productId, fields);
      router.back();
    } catch (error) { setFormError(error.message); }
    setIsSaving(false);
  }

  // Ask "Are you sure?" first, then hide the product from the list.
  function handleDelete() {
    const runDelete = async () => {
      try { await removeProduct(productId); router.back(); } catch (error) { setFormError(error.message); }
    };
    Alert.alert(strings.common.areYouSure, strings.product.deleteWarning, [
      { text: strings.common.cancel, style: 'cancel' },
      { text: strings.common.delete, style: 'destructive', onPress: runDelete }
    ]);
  }

  if (isLoading) return <LoadingView message={strings.common.loading} />;
  if (loadError !== '') return <ErrorView message={loadError} onRetry={loadScreen} />;

  return (
    <AppScreen showBack gradientTitle={isNew ? strings.product.addTitle : strings.product.editTitle}>
      <InfoCard>
        <AppInput label={strings.product.nameLabel} value={name} onChangeText={setName} placeholder={strings.product.namePlaceholder} />
        <AppInput label={strings.product.barcodeLabel} value={barcode} onChangeText={setBarcode} placeholder={strings.product.barcodePlaceholder} keyboardType="number-pad" />
        <BigButton label={strings.product.scanBarcode} variant="secondary" iconName="barcode-outline" onPress={() => router.push('/scan-barcode')} />
        <AppInput label={strings.product.categoryLabel} value={category} onChangeText={setCategory} placeholder={strings.product.categoryPlaceholder} />
        <AppInput label={strings.product.unitLabel} value={unit} onChangeText={setUnit} placeholder={strings.product.unitPlaceholder} />
        <AppInput label={strings.product.costPriceLabel} value={costPrice} onChangeText={setCostPrice} keyboardType="number-pad" />
        <AppInput label={strings.product.sellPriceLabel} value={sellPrice} onChangeText={setSellPrice} keyboardType="number-pad" />
        <AppInput label={strings.product.stockLabel} value={currentStock} onChangeText={setCurrentStock} keyboardType="number-pad" />
        <AppInput label={strings.product.packSizeLabel} value={packSize} onChangeText={setPackSize} keyboardType="number-pad" />
        <AppInput label={strings.product.shelfLifeLabel} value={shelfLifeDays} onChangeText={setShelfLifeDays} keyboardType="number-pad" />
        <SupplierPicker options={supplierOptions} selectedId={supplierId} onSelect={setSupplierId} />
        {formError !== '' ? <Text style={styles.formError}>{formError}</Text> : null}
        <BigButton label={strings.common.save} onPress={handleSave} isLoading={isSaving} />
        {isNew ? null : <BigButton label={strings.common.delete} variant="danger" iconName="trash-outline" onPress={handleDelete} />}
      </InfoCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({ formError: { fontSize: fonts.small, fontWeight: weights.medium, color: colors.critical, marginBottom: spacing.md } });
