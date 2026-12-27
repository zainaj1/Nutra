import { isObject } from '@/src/lib/type-guards';

/** The names Clerk gives the inputs it can refuse. */
export type AuthField =
    'identifier' | 'email_address' | 'username' | 'first_name' | 'password' | 'current_password' | 'new_password' | 'code';

type ClerkProblem = { code: string; message: string; field?: string };

const FALLBACK_MESSAGE = 'We could not reach the sign-in service. Check your connection, then try again.';

/** Clearer than Clerk's own text, or missing from it. Other codes keep Clerk's text, which is written for users. */
const MESSAGES: Record<string, string> = {
    verification_expired: 'That code has expired. Ask for a new one.',
    verification_failed: 'Too many tries with that code. Ask for a new one.',
    too_many_requests: 'Too many tries. Wait a few minutes, then try again.',
    factor_not_found: 'This account cannot reset a password by email. If you joined with Google, sign in with Google.',
    session_reverification_required: 'To keep your account safe, sign out and log in again, then try this again.',
};

/** Clerk accepted the step but wants something the app cannot offer. The message is shown to the user. */
export class UnfinishedAuthError extends Error {}

/** What to show under one input. */
export function fieldMessage(error: unknown, ...fields: AuthField[]): string | null {
    const problem = readProblems(error).find(({ field }) => fields.some(name => name === field));
    return problem ? describe(problem) : null;
}

/** What to show for the whole form: a problem that belongs to none of the inputs on screen. */
export function formMessage(error: unknown, shownFields: AuthField[]): string | null {
    if (!error) return null;
    if (error instanceof UnfinishedAuthError) return error.message;
    const problems = readProblems(error);
    if (problems.length === 0) return FALLBACK_MESSAGE;
    const other = problems.find(({ field }) => !shownFields.some(name => name === field));
    return other ? describe(other) : null;
}

function describe({ code, message }: ClerkProblem) {
    return MESSAGES[code] ?? message;
}

/** Clerk lists what the server refused in `errors`; a problem found in the app itself has only a code. */
function readProblems(error: unknown): ClerkProblem[] {
    if (!isObject(error)) return [];
    if (Array.isArray(error.errors)) return error.errors.flatMap(readProblem);
    return typeof error.code === 'string' && error.code in MESSAGES ? [{ code: error.code, message: '' }] : [];
}

function readProblem(value: unknown): ClerkProblem[] {
    if (!isObject(value) || typeof value.code !== 'string') return [];
    const message = [value.longMessage, value.message].find(text => typeof text === 'string' && text !== '');
    const field = isObject(value.meta) && typeof value.meta.paramName === 'string' ? value.meta.paramName : undefined;
    return [{ code: value.code, message: typeof message === 'string' ? message : FALLBACK_MESSAGE, field }];
}
