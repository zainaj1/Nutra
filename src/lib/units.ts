import { useUser } from '@clerk/expo';

/** How the app shows body weight, height and pace. */
export type Units = 'us' | 'metric';

/** The user's choice, kept in their Clerk account so it follows them to another device. */
export function useUnits(): Units {
    const { user } = useUser();
    return user?.unsafeMetadata?.units === 'metric' ? 'metric' : 'us';
}
