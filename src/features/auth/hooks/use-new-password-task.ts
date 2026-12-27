import { useClerk, useSession } from '@clerk/expo';
import { useRef } from 'react';

/** Sets a password for a user Clerk holds back until they do. The same calls as Clerk's own `TaskResetPassword`. */
export function useNewPasswordTask() {
    const { session } = useSession();
    const { setActive } = useClerk();
    // Saving twice could be refused as a reused password when only the second call failed.
    const savedPasswordRef = useRef<string | null>(null);

    /** Returns the problem, or null when the password is saved. */
    async function savePassword(newPassword: string): Promise<unknown> {
        if (!session?.user) return new Error('There is no session to set a password for.');
        if (savedPasswordRef.current !== newPassword) {
            await session.user.updatePassword({ newPassword, signOutOfOtherSessions: true });
            savedPasswordRef.current = newPassword;
        }
        // Fetches the session again without the task. The layout then opens the app, so there is nowhere to go here.
        await setActive({ session: session.id, navigate: () => {} });
        return null;
    }

    return { savePassword };
}
