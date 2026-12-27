// Stands in for the phone's notifications in every test: Jest finds this file by its name.
// The real package needs native code as soon as it is imported.
export const setNotificationHandler = jest.fn();
export const getPermissionsAsync = jest.fn(async () => ({ granted: false }));
export const requestPermissionsAsync = jest.fn(async () => ({ granted: false }));
export const cancelAllScheduledNotificationsAsync = jest.fn(async () => {});
export const scheduleNotificationAsync = jest.fn(async () => 'notification-1');
export const setNotificationChannelAsync = jest.fn(async () => null);
export const SchedulableTriggerInputTypes = { DATE: 'date' };
export const AndroidImportance = { DEFAULT: 5 };
