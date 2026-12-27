import { apiUrl } from '@/src/lib/api-client';
import { authenticatedFetch, SessionExpiredError, type GetToken } from '@/src/lib/authenticated-fetch';

export type Ease = 'easy' | 'okay' | 'difficult';
export type Feedback = { ease: Ease | null; comment: string };

/** Send feedback to the team. Sending the same ID again adds nothing. */
export async function sendFeedback(getToken: GetToken, id: string, feedback: Feedback): Promise<void> {
    const response = await authenticatedFetch(getToken, apiUrl(`/feedback/${encodeURIComponent(id)}`), {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(feedback),
    });
    if (response.status === 401) throw new SessionExpiredError();
    if (!response.ok) throw new Error('Could not send your feedback. Please try again.');
}
