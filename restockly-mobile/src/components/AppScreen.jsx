// AppScreen is the frame around every screen: the safe area, the background
// colour, an optional green gradient header, an optional Back button, scrolling,
// an optional bottom bar that stays put below the scroll, and an optional
// floating action button.
// Why: every screen needs the same frame, so we write it once here instead of
// repeating the same styles in all five screens.
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { fonts, weights } from '../theme/fonts';
import { strings } from '../strings/en';

export default function AppScreen({ gradientTitle, gradientSubtitle, headerRight, bottomBar, floatingAction, onRefresh, isRefreshing, isScrollDisabled, showBack, edges, children }) {
  const hasGradientHeader = Boolean(gradientTitle);

  // Every screen except the tabs shows a "Back" button in the header.
  // Why: Android phones have a back button at the bottom, iPhones do not, so an
  // iPhone user would have no visible way out of a screen without this.
  function handleBack() {
    // Guard: if the screen was opened directly (not by tapping through the app)
    // there is nothing to go back to, so we send the user to the home screen.
    if (router.canGoBack()) { router.back(); } else { router.replace('/home'); }
  }

  return (
    // edges: which screen edges to keep clear of the notch and the iPhone home
    // bar. Screens pushed on top of the tabs have no tab bar of their own, so
    // they pass 'bottom' too, otherwise their buttons sit under the home bar.
    <SafeAreaView style={styles.safeArea} edges={edges || ['top', 'left', 'right']}>
      {hasGradientHeader ? (
        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          {showBack ? (
            <Pressable onPress={handleBack} style={styles.backRow} hitSlop={12}>
              <Ionicons name="chevron-back" size={24} color={colors.white} />
              <Text style={styles.backLabel}>{strings.common.back}</Text>
            </Pressable>
          ) : null}
          <Text style={styles.headerTitle}>{gradientTitle}</Text>
          {gradientSubtitle ? <Text style={styles.headerSubtitle}>{gradientSubtitle}</Text> : null}
          {headerRight ? <View style={styles.headerRight}>{headerRight}</View> : null}
        </LinearGradient>
      ) : null}

      {/* On a phone the keyboard slides up over the bottom half of the screen.
          Without this wrapper it would hide the box you are typing in. This
          shrinks the scrolling area while the keyboard is open, so the box you
          tapped always stays visible. iOS needs "padding", Android needs
          "height" - that is just how each system measures the keyboard. */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          scrollEnabled={!isScrollDisabled}
          refreshControl={
            onRefresh ? <RefreshControl refreshing={Boolean(isRefreshing)} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined
          }
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
      {bottomBar ? bottomBar : null}
      {floatingAction ? floatingAction : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl
  },
  // 44 tall is Apple's smallest comfortable tap target, so the Back button is
  // easy to hit even in a hurry.
  backRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 44, marginLeft: -spacing.sm, marginBottom: spacing.xs },
  backLabel: { fontSize: fonts.body, fontWeight: weights.semibold, color: colors.white },
  headerTitle: { fontSize: fonts.title, fontWeight: weights.bold, color: colors.white, paddingRight: 60 },
  headerSubtitle: { fontSize: fonts.body, color: colors.white, marginTop: spacing.xs, paddingRight: 60 },
  headerRight: { position: 'absolute', top: spacing.lg, right: spacing.lg },
  // The extra bottom padding gives the last field room to scroll clear of the
  // keyboard instead of sitting right under it.
  content: { padding: spacing.lg, paddingBottom: spacing.xxl * 3 }
});
