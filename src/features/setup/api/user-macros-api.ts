import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, type GetToken } from '@/src/lib/authenticated-fetch';
import { toUserMacrosRequest, type UserPlan } from '../domain/user-plan';

/** Save the daily targets that recipes are matched to. */
export async function saveUserMacros(getToken: GetToken, plan: UserPlan): Promise<void> {
    const response = await authenticatedFetch(getToken, apiUrl('/user_macros'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(toUserMacrosRequest(plan)),
    });
    if (!response.ok) throw new Error('Could not submit your plan. Please try again.');
}
