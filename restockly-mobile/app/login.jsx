// The login screen does TWO jobs on ONE screen: sign in and create account.
// Why one screen with a segmented switch: a shopkeeper must never lose their
// place, and both jobs share the same fields, so we swap them with one variable
// called mode. The brand mark pops in and the card fades up, so the very first
// screen already feels alive rather than blank.
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import AppScreen from '../src/components/AppScreen';
import AppInput from '../src/components/AppInput';
import BigButton from '../src/components/BigButton';
import InfoCard from '../src/components/InfoCard';
import { signIn, signUp } from '../src/api/auth';
import { saveTokens } from '../src/storage/token';
import { colors } from '../src/theme/colors';
import { radius, spacing } from '../src/theme/spacing';
import { fonts, weights } from '../src/theme/fonts';
import { strings } from '../src/strings/en';

// A valid Indian mobile number is exactly 10 digits.
function isValidPhoneNumber(phoneNumber) { return /^\d{10}$/.test(phoneNumber); }

export default function LoginScreen() {
  const router = useRouter();
  const [mode, setMode] = useState('signIn');
  const [name, setName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const isSignUp = mode === 'signUp';
  const markScale = useRef(new Animated.Value(0.5)).current;
  const cardReveal = useRef(new Animated.Value(0)).current;

  // Play the entrance once: the brand mark springs in, then the card fades up.
  useEffect(() => {
    Animated.spring(markScale, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
    Animated.timing(cardReveal, { toValue: 1, duration: 420, delay: 120, useNativeDriver: true }).start();
  }, []);

  // Check the fields, call the backend, save the tokens, then move on.
  async function handleSubmit() {
    if (isSignUp && name.trim() === '') { setErrorMessage(strings.login.missingName); return; }
    if (!isValidPhoneNumber(phoneNumber)) { setErrorMessage(strings.login.invalidPhone); return; }
    if (password.length < 6) { setErrorMessage(strings.login.shortPassword); return; }

    setErrorMessage('');
    setIsLoading(true);
    try {
      const reply = isSignUp
        ? await signUp(name.trim(), phoneNumber, password)
        : await signIn(phoneNumber, password);
      await saveTokens(reply.accessToken, reply.refreshToken);
      router.replace(reply.user.storeId ? '/home' : '/store-setup');
    } catch (error) {
      setErrorMessage(error.message);
    }
    setIsLoading(false);
  }

  // Move the switch to the tapped side, then clear any old error message.
  async function switchMode(nextMode) {
    if (nextMode === mode) { return; }
    try { await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch (error) { /* vibration is optional */ }
    setMode(nextMode);
    setErrorMessage('');
  }

  return (
    <AppScreen gradientTitle={strings.login.title} gradientSubtitle={strings.login.tagline}>
      <Animated.View style={[styles.markWrap, { transform: [{ scale: markScale }] }]}>
        <LinearGradient colors={[colors.primary, colors.accent]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.mark}>
          <Ionicons name="storefront" size={38} color={colors.white} />
        </LinearGradient>
      </Animated.View>
      <Animated.View style={{ opacity: cardReveal, transform: [{ translateY: cardReveal.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }}>
        <InfoCard>
          <View style={styles.segment}>
            <Pressable onPress={() => switchMode('signIn')} style={[styles.segmentItem, !isSignUp ? styles.segmentActive : null]}>
              <Text style={[styles.segmentText, !isSignUp ? styles.segmentTextActive : null]}>{strings.login.signIn}</Text>
            </Pressable>
            <Pressable onPress={() => switchMode('signUp')} style={[styles.segmentItem, isSignUp ? styles.segmentActive : null]}>
              <Text style={[styles.segmentText, isSignUp ? styles.segmentTextActive : null]}>{strings.login.signUp}</Text>
            </Pressable>
          </View>
          {isSignUp ? <AppInput label={strings.login.nameLabel} value={name} onChangeText={setName} placeholder={strings.login.namePlaceholder} /> : null}
          <AppInput label={strings.login.phoneLabel} value={phoneNumber} onChangeText={setPhoneNumber} placeholder={strings.login.phonePlaceholder} keyboardType="number-pad" maxLength={10} />
          <AppInput label={strings.login.passwordLabel} value={password} onChangeText={setPassword} placeholder={strings.login.passwordPlaceholder} isSecure errorMessage={errorMessage} />
          <BigButton label={isSignUp ? strings.login.signUp : strings.login.signIn} onPress={handleSubmit} isLoading={isLoading} />
        </InfoCard>
      </Animated.View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  markWrap: { alignItems: 'center', marginTop: spacing.sm, marginBottom: spacing.lg },
  mark: { width: 88, height: 88, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', shadowColor: colors.primary, shadowOpacity: 0.35, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6 },
  segment: { flexDirection: 'row', backgroundColor: colors.background, borderRadius: radius.pill, padding: spacing.xs, marginBottom: spacing.lg },
  segmentItem: { flex: 1, paddingVertical: spacing.md, borderRadius: radius.pill, alignItems: 'center' },
  segmentActive: { backgroundColor: colors.card, shadowColor: '#0B1F17', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  segmentText: { fontSize: fonts.body, fontWeight: weights.semibold, color: colors.textMuted },
  segmentTextActive: { color: colors.primary }
});

