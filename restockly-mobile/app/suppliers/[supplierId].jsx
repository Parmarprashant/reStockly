// The add / edit supplier form: ONE screen for both jobs, since adding and
// editing ask for exactly the same five things.
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AppScreen from '../../src/components/AppScreen';
import AppInput from '../../src/components/AppInput';
import BigButton from '../../src/components/BigButton';
import ChipPicker from '../../src/components/ChipPicker';
import InfoCard from '../../src/components/InfoCard';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';
import { getSupplier, removeSupplier, saveSupplier } from '../../src/api/suppliers';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { fonts, weights } from '../../src/theme/fonts';
import { strings } from '../../src/strings/en';

export default function SupplierFormScreen() {
  const router = useRouter();
  const supplierId = useLocalSearchParams().supplierId;
  const isNew = supplierId === 'new';
  const [isLoading, setIsLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [leadTimeDays, setLeadTimeDays] = useState('1');
  const [minOrderValue, setMinOrderValue] = useState('0');
  const [deliveryDays, setDeliveryDays] = useState([]);

  // When editing, fill the boxes with the supplier we saved earlier.
  async function loadSupplier() {
    setIsLoading(true);
    setLoadError('');
    try {
      const supplier = await getSupplier(supplierId);
      setName(supplier.name);
      setPhone(supplier.phone);
      setLeadTimeDays(String(supplier.leadTimeDays));
      setMinOrderValue(String(supplier.minOrderValue));
      setDeliveryDays(supplier.deliveryDays);
    } catch (error) { setLoadError(error.message); }
    setIsLoading(false);
  }
  // Load the existing supplier once, but only when we are editing.
  useEffect(() => { if (!isNew) { loadSupplier(); } }, []);
  // Switch one delivery day on, or off when it was already switched on.
  function toggleDeliveryDay(dayCode) {
    const rest = deliveryDays.filter((code) => code !== dayCode);
    setDeliveryDays(deliveryDays.includes(dayCode) ? rest : deliveryDays.concat(dayCode));
  }
  // Save the supplier: add a new one, or update the one being edited.
  // An empty number box counts as zero, which means "none".
  async function handleSave() {
    if (name.trim() === '') { setFormError(strings.supplier.missingName); return; }
    setFormError('');
    setIsSaving(true);
    try {
      const fields = { name: name.trim(), phone: phone.trim(), leadTimeDays: Number(leadTimeDays) || 0, minOrderValue: Number(minOrderValue) || 0, deliveryDays: deliveryDays };
      await saveSupplier(supplierId, fields);
      router.back();
    } catch (error) { setFormError(error.message); }
    setIsSaving(false);
  }
  // Ask "Are you sure?" first, then remove the supplier. The backend refuses
  // while products still use this supplier, and we show its reason in the form.
  function handleDelete() {
    const runDelete = async () => {
      setFormError('');
      try { await removeSupplier(supplierId); router.back(); } catch (error) { setFormError(error.message); }
    };
    Alert.alert(strings.common.areYouSure, strings.supplier.deleteWarning, [
      { text: strings.common.cancel, style: 'cancel' },
      { text: strings.common.delete, style: 'destructive', onPress: runDelete }
    ]);
  }

  if (isLoading) return <LoadingView message={strings.common.loading} />;
  if (loadError !== '') return <ErrorView message={loadError} onRetry={loadSupplier} />;

  return (
    <AppScreen showBack gradientTitle={isNew ? strings.supplier.addTitle : strings.supplier.editTitle}>
      <InfoCard>
        <AppInput label={strings.supplier.nameLabel} value={name} onChangeText={setName} placeholder={strings.supplier.namePlaceholder} />
        <AppInput label={strings.supplier.phoneLabel} value={phone} onChangeText={setPhone} placeholder={strings.supplier.phonePlaceholder} keyboardType="phone-pad" maxLength={10} />
        <AppInput label={strings.supplier.leadTimeLabel} value={leadTimeDays} onChangeText={setLeadTimeDays} keyboardType="number-pad" />
        <AppInput label={strings.supplier.minOrderLabel} value={minOrderValue} onChangeText={setMinOrderValue} keyboardType="number-pad" />
        <ChipPicker label={strings.supplier.deliveryDaysLabel} hint={strings.supplier.deliveryDaysHint} options={strings.weekDays} selectedValues={deliveryDays} onToggle={toggleDeliveryDay} />
        {formError !== '' ? <Text style={styles.formError}>{formError}</Text> : null}
        <BigButton label={strings.common.save} onPress={handleSave} isLoading={isSaving} />
        {isNew ? null : <BigButton label={strings.common.delete} variant="danger" iconName="trash-outline" onPress={handleDelete} />}
      </InfoCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({ formError: { fontSize: fonts.small, fontWeight: weights.medium, color: colors.critical, marginBottom: spacing.md } });
