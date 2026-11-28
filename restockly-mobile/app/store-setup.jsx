// The shop setup screen. It appears only when the shopkeeper has no shop yet.
// Why: products and suppliers belong to a shop, so the shop must exist first.
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import AppScreen from '../src/components/AppScreen';
import AppInput from '../src/components/AppInput';
import BigButton from '../src/components/BigButton';
import InfoCard from '../src/components/InfoCard';
import { callApi } from '../src/api/client';
import { readAccessToken, saveTokens } from '../src/storage/token';
import { colors } from '../src/theme/colors';
import { spacing } from '../src/theme/spacing';
import { fonts, weights } from '../src/theme/fonts';
import { strings } from '../src/strings/en';

export default function StoreSetupScreen() {
  const router = useRouter();
  const [shopName, setShopName] = useState('');
  const [cityName, setCityName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  // Kept apart from the shop name error, so a location problem never paints the
  // shop name box red.
  const [locationError, setLocationError] = useState('');

  // Ask the phone where it is and fill in the city.
  // Why only the city: the shop on the backend stores a name and a city, and the
  // city is what the daily order list shows.
  async function handleUseLocation() {
    setLocationError('');
    setIsLocating(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      // Guard: the shopkeeper said no, so we stop politely and keep the typed city.
      if (!permission.granted) {
        setLocationError(strings.storeSetup.locationDenied);
        setIsLocating(false);
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      const addresses = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      });
      // Guard: the phone may not know the place, so addresses can be empty.
      const place = addresses && addresses[0];
      const foundCity = place ? (place.city || place.subregion || place.region || '') : '';
      // Guard: an empty name means we found nothing useful, so we say so.
      if (foundCity === '') {
        setLocationError(strings.storeSetup.locationNoCity);
      } else {
        setCityName(foundCity);
      }
    } catch (error) {
      setLocationError(strings.storeSetup.locationFailed);
    }
    setIsLocating(false);
  }

  // Create the shop on the backend, save the fresh tokens, then go to home.
  async function handleSaveShop() {
    if (shopName.trim() === '') {
      setErrorMessage(strings.storeSetup.missingName);
      return;
    }
    setErrorMessage('');
    setIsLoading(true);
    try {
      const savedToken = await readAccessToken();
      const reply = await callApi('/api/stores', {
        method: 'POST',
        token: savedToken,
        body: { name: shopName.trim(), city: cityName.trim() }
      });
      // The shop id now lives inside the token, so we must store the new pair.
      await saveTokens(reply.accessToken, reply.refreshToken);
      router.replace('/home');
    } catch (error) {
      setErrorMessage(error.message);
    }
    setIsLoading(false);
  }

  return (
    <AppScreen gradientTitle={strings.storeSetup.title} gradientSubtitle={strings.storeSetup.subtitle}>
      <InfoCard>
        <AppInput
          label={strings.storeSetup.nameLabel}
          value={shopName}
          onChangeText={setShopName}
          placeholder={strings.storeSetup.namePlaceholder}
          errorMessage={errorMessage}
        />
        <AppInput
          label={strings.storeSetup.cityLabel}
          value={cityName}
          onChangeText={setCityName}
          placeholder={strings.storeSetup.cityPlaceholder}
        />
        <BigButton
          label={strings.storeSetup.useLocation}
          variant="secondary"
          iconName="location-outline"
          onPress={handleUseLocation}
          isLoading={isLocating}
        />
        {locationError !== '' ? <Text style={styles.locationError}>{locationError}</Text> : null}
        <BigButton label={strings.storeSetup.save} onPress={handleSaveShop} isLoading={isLoading} />
      </InfoCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  locationError: { fontSize: fonts.small, fontWeight: weights.medium, color: colors.critical, marginTop: spacing.sm }
});

