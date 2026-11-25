// The Sales Analytics screen: how much sold on each of the last few days, drawn
// with plain Views only (no chart library, so it stays light and works in Expo Go).
// Why bars and not a line: a row of bars is easy to read at a glance, even in
// bright sunlight, and a shopkeeper can compare one day against another instantly.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AppScreen from '../src/components/AppScreen';
import InfoCard from '../src/components/InfoCard';
import ChipPicker from '../src/components/ChipPicker';
import ListRow from '../src/components/ListRow';
import EmptyState from '../src/components/EmptyState';
import LoadingView from '../src/components/LoadingView';
import ErrorView from '../src/components/ErrorView';
import FadeInView from '../src/components/FadeInView';
import { loadSalesSummary } from '../src/reports/salesSummary';
import { colors } from '../src/theme/colors';
import { radius, spacing } from '../src/theme/spacing';
import { fonts, weights } from '../src/theme/fonts';
import { strings } from '../src/strings/en';

// The three ranges the shopkeeper can pick from.
const RANGE_OPTIONS = [
  { value: '7', label: strings.analytics.range7 },
  { value: '14', label: strings.analytics.range14 },
  { value: '30', label: strings.analytics.range30 }
];

// A short "₹1240" style text, matching how prices are shown elsewhere in the app.
function rupees(amount) {
  return '₹' + Math.round(amount);
}

export default function AnalyticsScreen() {
  const [rangeDays, setRangeDays] = useState(7);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Read the day-by-day numbers for the chosen range.
  async function loadSummary() {
    setIsLoading(true); setErrorMessage('');
    try { setSummary(await loadSalesSummary(rangeDays)); } catch (error) { setErrorMessage(error.message); }
    setIsLoading(false);
  }
  // Re-read whenever the shopkeeper switches the range.
  useEffect(() => { loadSummary(); }, [rangeDays]);

  if (isLoading) return <LoadingView message={strings.common.loading} />;
  if (errorMessage !== '') return <ErrorView message={errorMessage} onRetry={loadSummary} />;

  const dayRows = summary.dayRows;
  // Guard: at least 1 keeps the bars from dividing by zero on a quiet week.
  const busiestDay = Math.max(1, ...dayRows.map((row) => row.items));
  // With 30 thin bars there is no room for a number on every one, so we label
  // only every few days.
  const labelEvery = Math.max(1, Math.ceil(dayRows.length / 7));
  const showBarNumbers = dayRows.length <= 14;

  return (
    <AppScreen showBack gradientTitle={strings.analytics.title} gradientSubtitle={strings.analytics.subtitle}>
      <ChipPicker label={strings.analytics.rangeLabel} options={RANGE_OPTIONS} selectedValues={[String(rangeDays)]} onToggle={(value) => setRangeDays(Number(value))} />

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{rupees(summary.totalValue)}</Text>
          <Text style={styles.statLabel}>{strings.analytics.salesValue}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{summary.totalItems}</Text>
          <Text style={styles.statLabel}>{strings.analytics.itemsSold}</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{summary.bestDay ? summary.bestDay.label : '-'}</Text>
          <Text style={styles.statLabel}>{strings.analytics.bestDay}</Text>
        </View>
      </View>
      <Text style={styles.note}>{strings.analytics.valueNote}</Text>

      {summary.totalItems === 0 ? (
        <EmptyState iconName="bar-chart-outline" title={strings.analytics.emptyTitle} message={strings.analytics.emptyMessage} />
      ) : (
        <>
          <InfoCard>
            <Text style={styles.cardTitle}>{strings.analytics.chartTitle}</Text>
            <View style={styles.chartRow}>
              {dayRows.map((row, index) => (
                <View key={row.date} style={styles.barColumn}>
                  {showBarNumbers ? <Text style={styles.barValue}>{row.items > 0 ? row.items : ''}</Text> : null}
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { height: Math.round((row.items / busiestDay) * 100) + '%' }]} />
                  </View>
                  <Text style={styles.barLabel}>{index % labelEvery === 0 ? row.label : ''}</Text>
                </View>
              ))}
            </View>
          </InfoCard>

          {summary.topProducts.length > 0 ? (
            <FadeInView>
              <Text style={styles.sectionTitle}>{strings.analytics.topProductsTitle}</Text>
              {summary.topProducts.map((product) => (
                <ListRow key={product.name} iconName="pricetag-outline" title={product.name} subtitle={strings.analytics.soldCount.replace('{count}', String(product.quantity))} />
              ))}
            </FadeInView>
          ) : null}
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  statCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.card, paddingVertical: spacing.lg, paddingHorizontal: spacing.sm, alignItems: 'center', shadowColor: '#0B1F17', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 3 },
  statValue: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.primary, textAlign: 'center' },
  statLabel: { fontSize: fonts.small, color: colors.textMuted, marginTop: 2, textAlign: 'center' },
  note: { fontSize: fonts.small, color: colors.textMuted, marginBottom: spacing.lg },
  cardTitle: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text, marginBottom: spacing.lg },
  chartRow: { flexDirection: 'row', alignItems: 'flex-end' },
  barColumn: { flex: 1, alignItems: 'center' },
  barValue: { fontSize: 11, fontWeight: weights.semibold, color: colors.textMuted, marginBottom: spacing.xs },
  barTrack: { width: '68%', height: 150, backgroundColor: colors.background, borderRadius: radius.pill, justifyContent: 'flex-end', overflow: 'hidden' },
  barFill: { width: '100%', backgroundColor: colors.primary, borderRadius: radius.pill },
  barLabel: { fontSize: 10, color: colors.textMuted, marginTop: spacing.xs, height: 14 },
  sectionTitle: { fontSize: fonts.heading, fontWeight: weights.bold, color: colors.text, marginTop: spacing.sm, marginBottom: spacing.md }
});

