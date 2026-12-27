import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';
import { isObject } from '@/src/lib/type-guards';

/** Whether the user plans with daily targets. An account that has not chosen is new: it cannot have had a plan. */
export type TargetsStatus = 'on' | 'off' | 'not_chosen';

export async function loadTargetsStatus(getToken: GetToken, signal?: AbortSignal): Promise<TargetsStatus> {
    const response = await authenticatedFetch(getToken, apiUrl('/user_macros/status'), { signal });
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error('Could not load your account. Please try again.');
    const body: unknown = await response.json();
    const targets = isObject(body) ? body.targets : undefined;
    if (targets === 'on' || targets === 'off' || targets === 'not_chosen') return targets;
    throw new Error('Could not read your account. Please try again.');
}
