import { useAuth } from '@clerk/expo';
import { useEffect, useRef } from 'react';
import { loadReminderChoice } from '../api/reminder-choice';
import { refreshReminders } from '../api/refresh-reminders';

/** Set the reminders again when the plan on screen changes. `plan` is null until it is loaded, and a new object after each change. */
export function useRefreshReminders(plan: object | null) {
    const { getToken, userId } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);

    useEffect(() => {
        if (!userId || !plan) return;
        // The page is complete without reminders. The next change of the plan, or opening the app, tries again.
        refreshReminders(async () => await loadReminderChoice(userId) === 'on', tokenRef.current).catch(() => undefined);
    }, [userId, plan]);
}
