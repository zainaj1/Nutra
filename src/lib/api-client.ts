import { SessionExpiredError } from './authenticated-fetch';
import { isObject } from './type-guards';

/** Build a backend URL. `path` starts with a slash and has its values already encoded. */
export function apiUrl(path: string): string {
    // Saved plan filenames contain this URL: changing its format loses users' plans.
    const address = process.env.EXPO_PUBLIC_ADDRESS;
    // Only a backend on the developer's machine is named with http://; see the Makefile.
    const origin = address?.startsWith('http://') ? address : `https://${address}`;
    return `${origin}/api${path}`;
}

export type ApiError = { code?: string; message: string };

export type ApiErrorTexts = {
    fallback: string;
    serverError: string;
    /** Text for backend error codes whose own explanation is too technical to show. */
    byCode?: ReadonlyMap<string, string>;
};

/** Turn a failed response into a code for the app to branch on and a message for the user. */
export async function readApiError(response: Response, texts: ApiErrorTexts): Promise<ApiError> {
    if (response.status === 401) return { message: new SessionExpiredError().message };

    // The body may be a validation array or an error page that is not JSON.
    const body: unknown = await response.json().catch(() => null);
    const details = isObject(body) ? body : {};
    const code = typeof details.error === 'string' ? details.error : undefined;
    const message = (code && texts.byCode?.get(code))
        || readDetail(details, response.status)
        || defaultMessage(response.status, texts);
    return { code, message };
}

function readDetail(body: Record<string, unknown>, status: number): string | undefined {
    // `error` is a code, never text for the user, and a 5xx `reason` is internal.
    const detail = body.detail ?? body.message ?? (status < 500 ? body.reason : undefined);
    if (typeof detail === 'string') return detail.trim() ? detail : undefined;
    if (!Array.isArray(detail)) return undefined;
    return detail
        .map(item => isObject(item) && typeof item.msg === 'string' ? item.msg : '')
        .filter(Boolean)
        .join('\n');
}

function defaultMessage(status: number, texts: ApiErrorTexts): string {
    if (status === 429) return 'Too many requests. Please wait a moment and try again.';
    return status >= 500 ? texts.serverError : texts.fallback;
}
