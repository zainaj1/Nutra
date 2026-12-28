import { type Href, useRouter } from 'expo-router';

type FinishedAuth = {
    session?: { currentTask?: unknown } | null;
    decorateUrl: (url: string) => string;
};

/** The `navigate` callback for Clerk's `finalize`: go home once the session is active. */
export function useFinishAuthNavigation() {
    const router = useRouter();

    return ({ session, decorateUrl }: FinishedAuth) => {
        // The user still has something to do, such as setting a new password. The app layout shows `SessionTask` instead.
        // https://clerk.com/docs/guides/development/custom-flows/authentication/session-tasks
        if (session?.currentTask) return;

        const url = decorateUrl('/');
        // On the web Clerk can return a full address, which the router cannot open.
        if (url.startsWith('http')) window.location.href = url;
        else router.push(url as Href);
    };
}
