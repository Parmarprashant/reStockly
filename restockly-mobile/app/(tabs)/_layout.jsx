// The bottom tab bar: the five places a shopkeeper visits every day.
// Why a folder named "(tabs)": Expo Router ignores the brackets in the web
// address, so these screens keep their old links (/home, /order-list, ...).
import { Tabs } from 'expo-router/js-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../src/theme/colors';
import { spacing } from '../../src/theme/spacing';
import { fonts, weights } from '../../src/theme/fonts';
import { strings } from '../../src/strings/en';

// One tab button: the icon plus the word under it.
function tabIcon(iconName) {
  return ({ color, size }) => <Ionicons name={iconName} size={size} color={color} />;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, paddingTop: spacing.sm },
        tabBarLabelStyle: { fontSize: fonts.small, fontWeight: weights.semibold }
      }}
    >
      <Tabs.Screen name="home" options={{ title: strings.tabs.home, tabBarIcon: tabIcon('home-outline') }} />
      <Tabs.Screen name="order-list" options={{ title: strings.tabs.orderList, tabBarIcon: tabIcon('cart-outline') }} />
      <Tabs.Screen name="new-sale" options={{ title: strings.tabs.newSale, tabBarIcon: tabIcon('add-circle-outline') }} />
      <Tabs.Screen name="products" options={{ title: strings.tabs.products, tabBarIcon: tabIcon('cube-outline') }} />
      <Tabs.Screen name="profile" options={{ title: strings.tabs.profile, tabBarIcon: tabIcon('person-outline') }} />
    </Tabs>
  );
}
