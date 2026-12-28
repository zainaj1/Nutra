import { isObject } from '@/src/lib/type-guards';

/** Raise this when the app starts to send other data to OpenAI, or uses another AI company: everyone is then asked again. */
export const AI_PERMISSION_VERSION = 1;

export type AiPermission = { version: number; allowedAt: string };

export function newAiPermission(now: Date): AiPermission {
    return { version: AI_PERMISSION_VERSION, allowedAt: now.toISOString() };
}

/** Anything missing, unreadable or given for an older version counts as no permission. */
export function allowsAi(saved: unknown): boolean {
    return isObject(saved) && saved.version === AI_PERMISSION_VERSION;
}
