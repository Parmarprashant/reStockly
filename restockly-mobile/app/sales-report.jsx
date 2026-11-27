// The Sales Report screen: turns the last few days of sales into a tidy PDF and
// hands it to the share sheet, so the shopkeeper can send it on WhatsApp or save it.
// Why a PDF: it opens on any phone, prints on paper, and can be shown to a bank
// or an accountant without installing anything.
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import AppScreen from '../src/components/AppScreen';
import InfoCard from '../src/components/InfoCard';
import BigButton from '../src/components/BigButton';
import ChipPicker from '../src/components/ChipPicker';
import SuccessTick from '../src/components/SuccessTick';
import { callApi } from '../src/api/client';
import { readAccessToken } from '../src/storage/token';
import { loadSalesSummary } from '../src/reports/salesSummary';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { fonts, weights } from '../src/theme/fonts';
import { strings } from '../src/strings/en';

const RANGE_OPTIONS = [
  { value: '7', label: strings.report.range7 },
  { value: '14', label: strings.report.range14 },
  { value: '30', label: strings.report.range30 }
];

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2026-11-12" becomes "12 Nov 2026", for the report heading.
function prettyDate(isoDate) {
  const day = new Date(String(isoDate) + 'T00:00:00Z');
  return day.getUTCDate() + ' ' + MONTH_NAMES[day.getUTCMonth()] + ' ' + day.getUTCFullYear();
}

// Guard: a shop name typed with "&" or "<" must not break the report's HTML.
function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
// A short "₹1240" style text, matching how prices are shown elsewhere in the app.
function rupees(amount) {
  return '₹' + Math.round(amount);
}
// Build the whole printable page as one HTML text.
// Why a plain table: it is the one shape every report reader already understands.
function buildReportHtml(summary, shopName) {
  const dayRows = summary.dayRows
    .map((row) => '<tr><td>' + prettyDate(row.date) + '</td><td class="num">' + row.items + '</td><td class="num">' + rupees(row.value) + '</td></tr>')
    .join('');
  const productRows = summary.topProducts
    .map((product) => '<tr><td>' + escapeHtml(product.name) + '</td><td class="num">' + product.quantity + '</td></tr>')
    .join('');

  return '<!DOCTYPE html><html><head><meta charset="utf-8" />' +
    '<style>' +
    'body { font-family: Helvetica, Arial, sans-serif; color: #12241C; padding: 24px; }' +
    'h1 { color: #0B6E4F; font-size: 24px; margin: 0 0 4px 0; }' +
    'p.range { color: #5A6B62; margin: 0 0 20px 0; font-size: 14px; }' +
    'h2 { font-size: 16px; margin: 24px 0 8px 0; }' +
    'table { width: 100%; border-collapse: collapse; font-size: 13px; }' +
    'th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #E2E6E0; }' +
    'th { background: #E3F1EA; color: #07523B; }' +
    'td.num, th.num { text-align: right; }' +
    '.totals { margin-top: 12px; font-size: 14px; }' +
    '.totals span { font-weight: bold; color: #0B6E4F; }' +
    '</style></head><body>' +
    '<h1>' + escapeHtml(shopName) + '</h1>' +
    '<p class="range">' + strings.report.pdfTitle + ' · ' + prettyDate(summary.from) + ' - ' + prettyDate(summary.to) + '</p>' +
    '<div class="totals">' + strings.report.salesValue + ': <span>' + rupees(summary.totalValue) + '</span> &nbsp;|&nbsp; ' +
    strings.report.itemsSold + ': <span>' + summary.totalItems + '</span></div>' +
    '<h2>' + strings.report.daysTitle + '</h2>' +
    '<table><tr><th>' + strings.report.dateColumn + '</th><th class="num">' + strings.report.itemsColumn + '</th><th class="num">' + strings.report.valueColumn + '</th></tr>' + dayRows + '</table>' +
    (productRows === '' ? '' : '<h2>' + strings.report.productsTitle + '</h2><table><tr><th>' + strings.report.productColumn + '</th><th class="num">' + strings.report.quantityColumn + '</th></tr>' + productRows + '</table>') +
    '</body></html>';
}

export default function SalesReportScreen() {
  const [rangeDays, setRangeDays] = useState(7);
  const [shopName, setShopName] = useState(strings.profile.shopFallback);
  const [isWorking, setIsWorking] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Read the shop name once, so the report has a proper heading.
  useEffect(() => {
    (async () => {
      try {
        const token = await readAccessToken();
        const reply = await callApi('/api/stores/my', { token: token });
        // Guard: if the store reply is missing a name, we keep the friendly fallback.
        setShopName((reply && reply.store && reply.store.name) || strings.profile.shopFallback);
      } catch (error) { /* the fallback name is good enough */ }
    })();
  }, []);

  // Build the PDF and open the phone's share sheet.
  async function handleShare() {
    setIsWorking(true); setNotice(''); setErrorMessage('');
    try {
      const summary = await loadSalesSummary(rangeDays);
      const { uri } = await Print.printToFileAsync({ html: buildReportHtml(summary, shopName) });
      const canShare = await Sharing.isAvailableAsync();
      // Guard: some phones cannot share files, so we say so instead of failing quietly.
      if (!canShare) { setNotice(strings.report.sharingUnavailable); setIsWorking(false); return; }
      await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf', dialogTitle: strings.report.shareTitle });
      setNotice(strings.report.ready);
    } catch (error) { setErrorMessage(error.message); }
    setIsWorking(false);
  }

  return (
    <AppScreen showBack gradientTitle={strings.report.title} gradientSubtitle={strings.report.subtitle}>
      <ChipPicker label={strings.report.rangeLabel} options={RANGE_OPTIONS} selectedValues={[String(rangeDays)]} onToggle={(value) => setRangeDays(Number(value))} />
      <InfoCard>
        <Text style={styles.help}>{strings.report.help}</Text>
      </InfoCard>
      {errorMessage !== '' ? <InfoCard><Text style={styles.errorText}>{errorMessage}</Text></InfoCard> : null}
      {notice !== '' ? (
        <InfoCard><View style={styles.noticeRow}><SuccessTick /><Text style={styles.notice}>{notice}</Text></View></InfoCard>
      ) : null}
      <BigButton label={strings.report.shareButton} iconName="share-outline" onPress={handleShare} isLoading={isWorking} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  help: { fontSize: fonts.body, color: colors.textMuted },
  noticeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  notice: { fontSize: fonts.body, fontWeight: weights.semibold, color: colors.ok, flex: 1 },
  errorText: { fontSize: fonts.small, fontWeight: weights.medium, color: colors.critical }
});

