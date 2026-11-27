// The outermost layout for the whole app.
// Why: Expo Router reads this file first, so it is the right place to set up the
// safe-area provider and to turn OFF the default navigation header, because our
// own screens draw their own green gradient header.
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </SafeAreaProvider>
  );
}

