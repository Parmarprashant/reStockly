// Phone reminders that say "time to order".
// Why local notifications: the phone itself schedules them, so they still pop up
// when the app is closed, and we need no server or push setup. They work in Expo Go.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { strings } from '../strings/en';

// Tell the phone to show a reminder as a banner even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldPlaySound: true, shouldSetBadge: false, shouldShowBanner: true, shouldShowList: true })
});

const CHANNEL_ID = 'order-reminders';
const REMINDER_HOUR = 8;

// Ask the phone for permission, and create the Android channel it needs.
// Returns true when we are allowed to show notifications.
export async function prepareNotifications() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, { name: strings.notifications.channelName, importance: Notifications.AndroidImportance.HIGH });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) { return true; }
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

// Keep exactly one daily "time to order" reminder, in step with today's list.
// Guard: a count of zero (or less) means nothing needs ordering, so we cancel it.
export async function refreshOrderReminder(itemCount) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  // Guard: never schedule a reminder when there is nothing to order.
  if (!itemCount || itemCount <= 0) { return; }
  await Notifications.scheduleNotificationAsync({
    content: { title: strings.notifications.title, body: strings.notifications.body.replace('{count}', String(itemCount)) },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: REMINDER_HOUR, minute: 0, channelId: CHANNEL_ID }
  });
}
