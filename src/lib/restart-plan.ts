import { authenticatedFetch, SessionExpiredError } from './authenticated-fetch';
import { fileStorage } from './file-storage';
import { startNewPlanIntent } from './plan-creation-intent';
import { clearRecipeCards } from './recipe-sync';

const pending = new Map<string, Promise<void>>();

/** Clear the server first; a rejected delete must not discard the local plan. */
export function restartPlan(userId: string, getToken: Parameters<typeof authenticatedFetch>[0]): Promise<void> {
    const existing = pending.get(userId);
    if (existing) return existing;
    const request = (async () => {
        const baseUrl = `https://${process.env.EXPO_PUBLIC_ADDRESS}/api/plan_generations`;
        const response = await authenticatedFetch(getToken, baseUrl, { method: 'DELETE' });
        if (response.status === 401) throw new SessionExpiredError();
        if (!response.ok) throw new Error('Could not restart your plan. Please try again.');
        clearRecipeCards(userId);
        try {
            // A fresh key removes old requirements/plan IDs and rejects late responses.
            await startNewPlanIntent(baseUrl, userId);
            // Erase the legacy setup document without retaining personal plan details.
            await fileStorage.write('user-plan.json', '{}');
        } catch {
            throw new Error('Your server plan was removed, but local cleanup failed. Check device or browser storage and try again.');
        }
    })();
    pending.set(userId, request);
    const release = () => { if (pending.get(userId) === request) pending.delete(userId); };
    void request.then(release, release);
    return request;
}
