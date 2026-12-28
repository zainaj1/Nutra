// A browser cannot show a notification at a later time, so the web app offers no reminders.

export const canRemind = false;
export const isPermitted = async () => false;
export const askPermission = async () => false;
export const clearReminders = async () => {};
export const scheduleReminder = async () => {};
