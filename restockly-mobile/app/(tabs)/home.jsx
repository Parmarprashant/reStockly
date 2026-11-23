// The home screen: a warm hello, a quick look at today's stock health, and a
// colourful grid of the things a shopkeeper does here.
// Why animations: the tiles fade up one after another and the stock bars grow, so
// the first glance feels alive without hiding anything behind a spinner.
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AppScreen from '../../src/components/AppScreen';
import ActionCard from '../../src/components/ActionCard';
import BigButton from '../../src/components/BigButton';
import LoadingView from '../../src/components/LoadingView';
import ErrorView from '../../src/components/ErrorView';
import FadeInView from '../../src/components/FadeInView';
import { callApi } from '../../src/api/client';
import { loadSuggestions } from '../../src/api/reorder';
import { prepareNotifications, refreshOrderReminder } from '../../src/notifications/reminders';
import { clearTokens, readAccessToken } from '../../src/storage/token';
import { colors } from '../../src/theme/colors';
import { radius, spacing } from '../../src/theme/spacing';
import { fonts, weights } from '../../src/theme/fonts';
import { strings } from '../../src/strings/en';

export default function HomeScreen() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true), [errorMessage, setErrorMessage] = useState('');
  const [shopName, setShopName] = useState(''), [ownerName, setOwnerName] = useState('');
  const [counts, setCounts] = useState({ critical: 0, soon: 0, ok: 0 });
  const bars = useRef({ critical: new Animated.Value(0), soon: new Animated.Value(0), ok: new Animated.Value(0) }).current;

  // Read the shop name and who is logged in.
  async function loadShop() {
    setIsLoading(true); setErrorMessage('');
    try {
      const token = await readAccessToken();
      const me = await callApi('/api/auth/me', { token });
      const store = await callApi('/api/stores/my', { token });
      setOwnerName(me.user.name); setShopName(store.store.name); setIsLoading(false);
    } catch (error) { setErrorMessage(error.message); setIsLoading(false); }
  }

  // Ask the order list how many items are critical, soon and fine, then keep the
  // phone reminder in step: a daily nudge only while something needs ordering.
  async function loadCounts() {
    try {
      const r = await loadSuggestions(true);
      // Guard: if "summary" is missing, use all-zero counts instead of crashing.
      const next = r.summary || { critical: 0, soon: 0, ok: 0 };
      setCounts({ critical: next.critical, soon: next.soon, ok: next.ok });
      await updateReminder(next.critical + next.soon);
    } catch (e) { /* optional */ }
  }

  // Ask permission (once) and set today's reminder. Notifications are a bonus,
  // so any failure here is ignored and never blocks the screen.
  async function updateReminder(itemCount) {
    try {
      const allowed = await prepareNotifications();
      // Guard: only touch the reminder when we are actually allowed to notify.
      if (allowed) { await refreshOrderReminder(itemCount); }
    } catch (e) { /* optional */ }
  }

  useEffect(() => { loadShop(); loadCounts(); }, []);
  // Grow the three stock bars to their share of today's items.
  useEffect(() => {
    if (isLoading) return;
    const total = Math.max(1, counts.critical + counts.soon + counts.ok);
    ['critical', 'soon', 'ok'].forEach((key) => Animated.timing(bars[key], { toValue: counts[key] / total, duration: 500, useNativeDriver: false }).start());
  }, [isLoading, counts]);

  async function handleLogout() { await clearTokens(); router.replace('/login'); }

  if (isLoading) return <LoadingView message={strings.common.loading} />;
  if (errorMessage !== '') return <ErrorView message={errorMessage} onRetry={loadShop} />;

  const statRows = [
    { key: 'critical', label: strings.home.critical, color: colors.critical, value: counts.critical },
    { key: 'soon', label: strings.home.soon, color: colors.soon, value: counts.soon },
    { key: 'ok', label: strings.home.ok, color: colors.ok, value: counts.ok }
  ];
  return (
    <AppScreen gradientTitle={ownerName ? strings.home.greeting + ', ' + ownerName : strings.home.greeting} gradientSubtitle={shopName} headerRight={
      <Pressable onPress={() => router.push('/profile')} style={styles.avatar}><Ionicons name="person-outline" size={26} color={colors.white} /></Pressable>
    }>
      <View style={styles.statsCard}>
        <Text style={styles.statsTitle}>{strings.home.statsTitle}</Text>
        {statRows.map((row) => (
          <View key={row.key} style={styles.statRow}>
            <Text style={styles.statLabel}>{row.label}</Text>
            <View style={styles.barTrack}>
              <Animated.View style={[styles.barFill, { backgroundColor: row.color, width: bars[row.key].interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]} />
            </View>
            <Text style={styles.statValue}>{row.value}</Text>
          </View>
        ))}
      </View>
      <View style={styles.grid}>
        <View style={styles.col}>
          <FadeInView delay={0}><ActionCard iconName="cart-outline" title={strings.home.orderListTitle} subtitle={strings.home.orderListSubtitle} badgeCount={counts.critical} tone="red" onPress={() => router.push('/order-list')} /></FadeInView>
          <FadeInView delay={160}><ActionCard iconName="download-outline" title={strings.home.receiveStockTitle} subtitle={strings.home.receiveStockSubtitle} tone="green" onPress={() => router.push('/receive-stock')} /></FadeInView>
          <FadeInView delay={320}><ActionCard iconName="people-outline" title={strings.home.suppliersTitle} subtitle={strings.home.suppliersSubtitle} tone="amber" onPress={() => router.push('/suppliers')} /></FadeInView>
        </View>
        <View style={styles.col}>
          <FadeInView delay={80}><ActionCard iconName="add-circle-outline" title={strings.home.newSaleTitle} subtitle={strings.home.newSaleSubtitle} tone="saffron" onPress={() => router.push('/new-sale')} /></FadeInView>
          <FadeInView delay={240}><ActionCard iconName="cube-outline" title={strings.home.productsTitle} subtitle={strings.home.productsSubtitle} tone="green" onPress={() => router.push('/products')} /></FadeInView>
        </View>
      </View>
      <BigButton label={strings.home.logout} variant="secondary" iconName="log-out-outline" onPress={handleLogout} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 48, height: 48, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  statsCard: { backgroundColor: colors.card, borderRadius: radius.card, padding: spacing.lg, marginBottom: spacing.lg, shadowColor: '#0B1F17', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  statsTitle: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text, marginBottom: spacing.md },
  statRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm }, statLabel: { fontSize: fonts.small, color: colors.textMuted, width: 78 },
  barTrack: { flex: 1, height: 10, backgroundColor: colors.background, borderRadius: radius.pill, overflow: 'hidden', marginHorizontal: spacing.sm }, barFill: { height: '100%', borderRadius: radius.pill },
  statValue: { fontSize: fonts.small, fontWeight: weights.bold, color: colors.text, width: 24, textAlign: 'right' },
  grid: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg }, col: { flex: 1, gap: spacing.md }
});

