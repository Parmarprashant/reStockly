// The barcode scanner: point the phone camera at the barcode printed on the pack
// and the number is carried straight back to the product form.
// Why a separate screen: the camera needs room, and the phone's little "camera
// in use" light stays on only while this screen is open.
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import AppScreen from '../src/components/AppScreen';
import BigButton from '../src/components/BigButton';
import InfoCard from '../src/components/InfoCard';
import { setLastScan } from '../src/scan/lastScan';
import { colors } from '../src/theme/colors';
import { radius, spacing } from '../src/theme/spacing';
import { fonts } from '../src/theme/fonts';
import { strings } from '../src/strings/en';

export default function ScanBarcodeScreen() {
  const router = useRouter();
  const [permission, askForPermission] = useCameraPermissions();
  const [hasScanned, setHasScanned] = useState(false);

  // Guard: the phone is still deciding whether we may use the camera.
  if (!permission) {
    return (
      <AppScreen gradientTitle={strings.scan.title}>
        <Text style={styles.note}>{strings.common.loading}</Text>
      </AppScreen>
    );
  }

  // Guard: the camera was refused, so explain why we need it and offer a way back.
  if (!permission.granted) {
    return (
      <AppScreen gradientTitle={strings.scan.title} gradientSubtitle={strings.scan.subtitle}>
        <InfoCard>
          <Text style={styles.note}>{strings.scan.permissionMessage}</Text>
        </InfoCard>
        <BigButton label={strings.scan.allow} onPress={askForPermission} />
        <BigButton label={strings.scan.cancel} variant="secondary" onPress={() => router.back()} />
      </AppScreen>
    );
  }

  // Save the first code we see, then step back to the form.
  // Why the "hasScanned" flag: the camera reports the same barcode many times a
  // second, so without it we would close the screen over and over.
  function handleBarcodeScanned(result) {
    if (hasScanned) {
      return;
    }
    setHasScanned(true);
    setLastScan(result.data);
    router.back();
  }

  return (
    <AppScreen isScrollDisabled gradientTitle={strings.scan.title} gradientSubtitle={strings.scan.subtitle}>
      <View style={styles.cameraBox}>
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'qr'] }}
          // Passing undefined stops the camera once a code has been read.
          onBarcodeScanned={hasScanned ? undefined : handleBarcodeScanned}
        />
      </View>
      <Text style={styles.hint}>{strings.scan.hint}</Text>
      <BigButton label={strings.scan.cancel} variant="secondary" onPress={() => router.back()} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  cameraBox: { height: 340, borderRadius: radius.card, overflow: 'hidden', backgroundColor: colors.text, marginBottom: spacing.lg },
  camera: { flex: 1 },
  hint: { fontSize: fonts.body, color: colors.textMuted, textAlign: 'center', marginBottom: spacing.md },
  note: { fontSize: fonts.body, color: colors.text }
});

