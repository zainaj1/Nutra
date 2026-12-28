import { loadReminderChoice, saveReminderChoice, turnOnReminders } from '@/src/features/reminders';
import { useUnits, type Units } from '@/src/lib/units';
import { useAuth, useUser } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';

type Reminders = 'loading' | Awaited<ReturnType<typeof loadReminderChoice>>;

/** Edit and save the units and the reminders. Remount with a `key` when the user changes. */
export function useAppPreferences(userId: string, onSaved: () => void) {
    const { getToken } = useAuth();
    const { user } = useUser();
    const savedUnits = useUnits();
    const [units, setUnits] = useState<Units>(savedUnits);
    const [reminders, setReminders] = useState<Reminders>('loading');
    const [isSaving, setIsSaving] = useState(false);
    const isSavingRef = useRef(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        // Unreadable counts as off: the user can turn them on again.
        loadReminderChoice(userId).catch(() => 'off' as const).then(choice => { if (active) setReminders(choice); });
        return () => { active = false; };
    }, [userId]);

    async function chooseReminders(isOn: boolean) {
        setReminders(isOn ? await turnOnReminders().catch(() => 'blocked' as const) : 'off');
    }

    async function saveUnits() {
        if (units === savedUnits) return;
        await user?.updateMetadata({ unsafeMetadata: { units } });
    }

    async function save() {
        if (isSavingRef.current || reminders === 'loading') return;
        isSavingRef.current = true;
        setIsSaving(true);
        setSaveError(null);
        try {
            await runOrExplain(saveUnits, 'Could not save your units. Check your connection and try again.');
            await runOrExplain(() => saveReminderChoice(userId, getToken, reminders === 'on'),
                'Could not set your reminders. Check your connection and try again.');
            onSaved();
        } catch (error) {
            setSaveError(error instanceof Error ? error.message : null);
        } finally {
            isSavingRef.current = false;
            setIsSaving(false);
        }
    }

    return {
        units, setUnits, reminders, isSaving, saveError,
        chooseReminders: (isOn: boolean) => { void chooseReminders(isOn); },
        save: () => { void save(); },
    };
}

/** Clerk's and the phone's own messages are not written for users. */
async function runOrExplain(work: () => Promise<void>, message: string): Promise<void> {
    try {
        await work();
    } catch (cause) {
        throw new Error(message, { cause });
    }
}
