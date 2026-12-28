import { fileStorage } from '@/src/lib/file-storage';
import { isNonnegativeNumber } from '@/src/lib/type-guards';

/** One user's cooking of one recipe in one plan. */
export type CookingBatch = { userId: string; planId: string; recipeId: string };

// A comma cannot appear in an encoded ID, so two batches never share a file.
const stepsFile = ({ userId, planId, recipeId }: CookingBatch) =>
    `checked-steps-${[userId, planId, recipeId].map(encodeURIComponent).join(',')}.json`;

/** Return the positions of the checked steps, counted from 0. Empty without any that can be used. */
export async function loadCheckedSteps(batch: CookingBatch): Promise<number[]> {
    try {
        const saved: unknown = JSON.parse(await fileStorage.read(stepsFile(batch)) ?? '[]');
        return Array.isArray(saved) && saved.every(isPosition) ? [...new Set(saved)] : [];
    } catch {
        // The user can check the steps again, so a file that cannot be read is not worth an error.
        return [];
    }
}

/** The checklist still works when it cannot be saved. */
export async function saveCheckedSteps(batch: CookingBatch, checkedSteps: number[]): Promise<void> {
    await fileStorage.write(stepsFile(batch), JSON.stringify(checkedSteps)).catch(() => undefined);
}

function isPosition(value: unknown): value is number {
    return isNonnegativeNumber(value) && Number.isInteger(value);
}
