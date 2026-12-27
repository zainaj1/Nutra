import { apiUrl, readApiError } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { fileStorage } from '@/src/lib/file-storage';

/** Saved before files were kept per user, so its name does not say whose it is. */
const SHARED_PLAN_FILE = 'user-plan.json';

/** Delete the account and everything the server keeps about the user. Repeating it finishes a deletion that failed halfway. */
export async function deleteAccount(getToken: GetToken): Promise<void> {
    const response = await authenticatedFetch(getToken, apiUrl('/me'), { method: 'DELETE' });
    if (response.status === 401) throw new SessionExpiredError();
    if (response.ok) return;
    const { message } = await readApiError(response, {
        fallback: 'Could not delete your account. Please try again.',
        serverError: 'We could not finish deleting your account. Some of your data may already be gone. Please try again.',
    });
    throw new Error(message);
}

/** Delete what this device keeps about the user: drafts, checked cooking steps, reminders and plan requests. */
export async function deleteLocalData(userId: string): Promise<void> {
    const owner = encodeURIComponent(userId);
    await fileStorage.deleteMatching(filename => filename === SHARED_PLAN_FILE || filename.includes(owner));
}
