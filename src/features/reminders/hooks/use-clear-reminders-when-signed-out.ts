import { useAuth } from '@clerk/expo';
import { useEffect } from 'react';
import { removeReminders } from '../api/refresh-reminders';

/** Someone else may use the phone next. The choice is kept, so signing in again brings the reminders back. */
export function useClearRemindersWhenSignedOut() {
    const { isLoaded, isSignedIn } = useAuth();
    useEffect(() => {
        if (isLoaded && !isSignedIn) removeReminders().catch(() => undefined);
    }, [isLoaded, isSignedIn]);
}
