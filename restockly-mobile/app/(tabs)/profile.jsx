// The Profile screen: your shop at the top, three live numbers, your language and
// one clear way out. The numbers reuse lists the app already loads, so nothing new
// is added to the backend. Every value has a fallback, so it can never crash.
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import AppScreen from '../../src/components/AppScreen';
import InfoCard from '../../src/components/InfoCard';
import BigButton from '../../src/components/BigButton';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';
import FadeInView from '../../src/components/FadeInView';
import AnimatedNumber from '../../src/components/AnimatedNumber';
import ListRow from '../../src/components/ListRow';
import { getMe } from '../../src/api/auth';
import { callApi } from '../../src/api/client';
import { listProducts } from '../../src/api/products';
import { listSuppliers } from '../../src/api/suppliers';
import { countSalesBetween } from '../../src/api/sales';
import { readAccessToken, clearTokens } from '../../src/storage/token';
import { colors } from '../../src/theme/colors';
import { radius, spacing } from '../../src/theme/spacing';
import { fonts, weights } from '../../src/theme/fonts';
import { strings } from '../../src/strings/en';

// The first letter of the shop name, for the round avatar.
function firstLetterOfShop(shopName) { const clean = String(shopName || '').trim(); return clean === '' ? '?' : clean[0].toUpperCase(); }
// A friendly phone mask: 98765 43210.
function prettyPhone(phoneNumber) { const digits = String(phoneNumber || '').replace(/\D/g, ''); return digits.length === 10 ? digits.slice(0, 5) + ' ' + digits.slice(5) : (phoneNumber || ''); }

export default function ProfileScreen() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true), [errorMessage, setErrorMessage] = useState('');
  const [user, setUser] = useState(null), [shop, setShop] = useState(null), [stats, setStats] = useState({ products: 0, suppliers: 0, salesThisMonth: 0 });
  const appVersion = Constants.expoConfig ? Constants.expoConfig.version : '';

  // Read the signed-in person, the shop and three headline numbers.
  async function loadProfile() {
    setIsLoading(true); setErrorMessage('');
    try {
      const signedInUser = await getMe();
      const token = await readAccessToken();
      const storeReply = await callApi('/api/stores/my', { token: token });
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
      const thisMonthSales = await countSalesBetween(monthStart, new Date().toISOString().slice(0, 10));
      const [products, suppliers] = await Promise.all([listProducts(), listSuppliers()]);
      setUser(signedInUser || null); setShop((storeReply && storeReply.store) || null);
      setStats({ products: products.length, suppliers: suppliers.length, salesThisMonth: thisMonthSales });
    } catch (error) { setErrorMessage(error.message); }
    setIsLoading(false);
  }

  useEffect(() => { loadProfile(); }, []);

  // Ask before logging out, so a slow tap never signs the shopkeeper out.
  function handleLogout() {
    Alert.alert(strings.profile.logoutConfirmTitle, strings.profile.logoutConfirmMessage, [
      { text: strings.common.cancel, style: 'cancel' },
      { text: strings.profile.logoutConfirmYes, style: 'destructive', onPress: async () => { await clearTokens(); router.replace('/login'); } }
    ]);
  }

  if (isLoading) return <LoadingView message={strings.common.loading} />;
  if (errorMessage !== '') return <ErrorView message={errorMessage} onRetry={loadProfile} />;

  const shopName = (shop && shop.name) || strings.profile.shopFallback;
  const statCards = [
    { key: 'products', iconName: 'cube-outline', label: strings.profile.statProducts, value: stats.products },
    { key: 'suppliers', iconName: 'people-outline', label: strings.profile.statSuppliers, value: stats.suppliers },
    { key: 'sales', iconName: 'cart-outline', label: strings.profile.statSalesThisMonth, value: stats.salesThisMonth }
  ];

  return (
    <AppScreen gradientTitle={strings.profile.title} gradientSubtitle={strings.profile.subtitle}>
      <LinearGradient colors={[colors.greenSoft, colors.card]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.headerCard}>
        <View style={styles.avatarCircle}><Text style={styles.avatarLetter}>{firstLetterOfShop(shopName)}</Text></View>
        <Text style={styles.shopName}>{shopName}</Text>
        <Text style={styles.cityName}>{(shop && shop.city) || ''}</Text>
        <View style={styles.phoneRow}><Ionicons name="call-outline" size={16} color={colors.primary} /><Text style={styles.phoneText}>{prettyPhone(user && user.phone) || strings.profile.noPhone}</Text></View>
      </LinearGradient>
      <View style={styles.statsRow}>
        {statCards.map((card, index) => (
          <FadeInView key={card.key} delay={index * 80} style={styles.statCard}>
            <View style={styles.statIcon}><Ionicons name={card.iconName} size={20} color={colors.primary} /></View>
            <AnimatedNumber value={card.value} style={styles.statNumber} />
            <Text style={styles.statLabel}>{card.label}</Text>
          </FadeInView>
        ))}
      </View>
      <InfoCard>
        <View style={styles.languageRow}>
          <View style={styles.languageIcon}><Ionicons name="language-outline" size={20} color={colors.primary} /></View>
          <View style={styles.languageText}>
            <Text style={styles.languageLabel}>{strings.profile.languageLabel}</Text>
            <Text style={styles.languageValue}>{strings.profile.languageEnglish}</Text>
            <Text style={styles.languageNote}>{strings.profile.languageComingSoon}</Text>
          </View>
        </View>
      </InfoCard>
      <Text style={styles.sectionTitle}>{strings.profile.toolsTitle}</Text>
      <FadeInView delay={160}>
        <ListRow iconName="bar-chart-outline" title={strings.profile.analyticsTitle} subtitle={strings.profile.analyticsSubtitle} onPress={() => router.push('/analytics')} />
        <ListRow iconName="document-text-outline" title={strings.profile.reportTitle} subtitle={strings.profile.reportSubtitle} onPress={() => router.push('/sales-report')} />
      </FadeInView>
      <BigButton label={strings.profile.logout} variant="danger" iconName="log-out-outline" onPress={handleLogout} />
      <Text style={styles.version}>{strings.profile.versionPrefix} {appVersion}</Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  headerCard: { alignItems: 'center', borderRadius: radius.card, paddingVertical: spacing.xl, marginBottom: spacing.lg },
  avatarCircle: { width: 88, height: 88, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  avatarLetter: { fontSize: 36, fontWeight: weights.bold, color: colors.white },
  shopName: { fontSize: fonts.title, fontWeight: weights.bold, color: colors.text, marginTop: spacing.md, textAlign: 'center' }, cityName: { fontSize: fonts.body, color: colors.textMuted, marginTop: 2 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm }, phoneText: { fontSize: fonts.body, fontWeight: weights.medium, color: colors.text },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg }, statCard: { flex: 1, alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.card, paddingVertical: spacing.lg, shadowColor: '#0B1F17', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  statIcon: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm }, statNumber: { fontSize: fonts.title, fontWeight: weights.bold, color: colors.primary }, statLabel: { fontSize: fonts.small, color: colors.textMuted, marginTop: 2, textAlign: 'center' },
  languageRow: { flexDirection: 'row', alignItems: 'center' }, languageIcon: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.greenSoft, alignItems: 'center', justifyContent: 'center' }, languageText: { flex: 1, marginLeft: spacing.lg },
  languageLabel: { fontSize: fonts.small, fontWeight: weights.semibold, color: colors.textMuted }, languageValue: { fontSize: fonts.body, fontWeight: weights.semibold, color: colors.text }, languageNote: { fontSize: fonts.small, color: colors.textMuted, marginTop: 2 },
  sectionTitle: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text, marginBottom: spacing.md },
  version: { fontSize: fonts.small, color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl }
});

