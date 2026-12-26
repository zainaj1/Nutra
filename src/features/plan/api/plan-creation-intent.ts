import { randomUUID } from 'expo-crypto';
import { fileStorage } from '@/src/lib/file-storage';

export type PlanRequirements = { cook_days: number; number_of_people: number; meals: string[] };
export type PlanCreationIntent = { key: string; requirements?: PlanRequirements; planId?: string };

function intentFilename(baseUrl: string, userId: string) {
    return `plan-intent-${encodeURIComponent(userId)}-${encodeURIComponent(baseUrl)}.json`;
}

// Serialize read/modify/write operations per account and service within this runtime.
const pendingUpdates = new Map<string, Promise<unknown>>();
function updateIntent<T>(filename: string, operation: () => Promise<T>): Promise<T> {
    const previous = pendingUpdates.get(filename) ?? Promise.resolve();
    const pending = previous.catch(() => undefined).then(operation);
    pendingUpdates.set(filename, pending);
    const release = () => {
        if (pendingUpdates.get(filename) === pending) pendingUpdates.delete(filename);
    };
    void pending.then(release, release);
    return pending;
}

async function readIntent(filename: string): Promise<PlanCreationIntent | undefined> {
    const contents = await fileStorage.read(filename);
    if (contents === undefined) return undefined;
    try {
        const intent = JSON.parse(contents);
        if (!intent || typeof intent.key !== 'string' || !intent.key.trim()
            || (intent.planId !== undefined && (typeof intent.planId !== 'string' || !intent.planId.trim()))
            || (intent.requirements !== undefined && (!intent.requirements
                || !Number.isInteger(intent.requirements.cook_days)
                || !Number.isInteger(intent.requirements.number_of_people)
                || !Array.isArray(intent.requirements.meals)
                || !intent.requirements.meals.every((meal: unknown) => typeof meal === 'string')))) {
            throw new Error('Invalid intent');
        }
        return intent;
    } catch {
        throw new Error('Could not read your saved plan request. Please start a new plan.');
    }
}

async function persist(filename: string, intent: PlanCreationIntent) {
    // Never send a creation request until its idempotency key is safely saved.
    await fileStorage.write(filename, JSON.stringify(intent));
    return intent;
}

export function startNewPlanIntent(baseUrl: string, userId: string): Promise<PlanCreationIntent> {
    const filename = intentFilename(baseUrl, userId);
    return updateIntent(filename, () => persist(filename, { key: randomUUID() }));
}

export function getPlanIntent(baseUrl: string, userId: string, requirements: PlanRequirements): Promise<PlanCreationIntent> {
    const filename = intentFilename(baseUrl, userId);
    return updateIntent(filename, async () => {
        const intent = await readIntent(filename) ?? { key: randomUUID() };
        if (intent.requirements && JSON.stringify(intent.requirements) !== JSON.stringify(requirements)) {
            throw new Error('These requirements differ from your saved request. Start a new plan to change them.');
        }
        if (!intent.requirements) return persist(filename, { ...intent, requirements });
        return intent;
    });
}

export function saveIntentPlan(baseUrl: string, userId: string, intent: PlanCreationIntent, planId: string): Promise<void> {
    const filename = intentFilename(baseUrl, userId);
    return updateIntent(filename, async () => {
        const current = await readIntent(filename);
        // A late response must not recreate a removed intent or overwrite a newer one.
        if (current?.key === intent.key) await persist(filename, { ...current, planId });
    });
}
