import type { GetToken } from '@/src/lib/authenticated-fetch';
import { fileStorage } from '@/src/lib/file-storage';
import { isObject } from '@/src/lib/type-guards';
import { askPermission, isPermitted } from './local-notifications';
import { refreshReminders } from './refresh-reminders';

/** Blocked: the user wants reminders, but the phone does not let Nutra show them. */
export type ReminderChoice = 'on' | 'off' | 'blocked';

// On the device and not in the account, because each phone asks for permission itself.
const choiceFile = (userId: string) => `prep-reminders-${encodeURIComponent(userId)}.json`;

/** Off until the user turns them on. */
export async function loadReminderChoice(userId: string): Promise<ReminderChoice> {
    const choice: unknown = JSON.parse(await fileStorage.read(choiceFile(userId)) ?? 'null');
    if (!isObject(choice) || choice.isOn !== true) return 'off';
    return await isPermitted() ? 'on' : 'blocked';
}

/** Ask the phone for permission. Nothing is saved yet. */
export async function turnOnReminders(): Promise<ReminderChoice> {
    return await askPermission() ? 'on' : 'blocked';
}

/** Save the choice and set this week's reminders to match. */
export async function saveReminderChoice(userId: string, getToken: GetToken, isOn: boolean): Promise<void> {
    await fileStorage.write(choiceFile(userId), JSON.stringify({ isOn }));
    await refreshReminders(async () => isOn && await isPermitted(), getToken);
}
