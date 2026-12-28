import { newAiPermission } from '@/src/features/privacy/domain/ai-permission';

/** What Clerk's useUser returns for someone who agreed to AI recipes, which pages that make recipes need. */
export const userWhoAllowsAi = { user: { unsafeMetadata: { aiPermission: newAiPermission(new Date('2026-01-01T00:00:00Z')) } } };
