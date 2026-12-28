import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// The device shows these by itself. Nothing is sent to a server, so no push token is ever asked for.

const ANDROID_CHANNEL = 'prep-reminders';
// The recipes are left out: a lock screen is not private, and they can still change.
const CONTENT = { title: 'Today is a cooking day', body: 'Open Nutra to see what to prepare.' };

// Without this, a phone shows nothing while the app is open.
Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** False on the web, which cannot show a notification later. */
export const canRemind = true;

export async function isPermitted(): Promise<boolean> {
    return (await Notifications.getPermissionsAsync()).granted;
}

/** The system asks only once. After a refusal, this returns false without asking. */
export async function askPermission(): Promise<boolean> {
    // Android asks only when the app has a channel.
    await prepareChannel();
    return (await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } })).granted;
}

/** Nutra schedules no other notifications, so all of them can go. */
export async function clearReminders(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
}

export async function scheduleReminder(time: Date): Promise<void> {
    await prepareChannel();
    await Notifications.scheduleNotificationAsync({
        content: CONTENT,
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: time, channelId: ANDROID_CHANNEL },
    });
}

async function prepareChannel(): Promise<void> {
    if (Platform.OS !== 'android') return;
    // eslint-disable-next-line import/namespace -- the rule cannot follow how the package exports this enum.
    const importance = Notifications.AndroidImportance.DEFAULT;
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, { name: 'Prep reminders', importance });
}
