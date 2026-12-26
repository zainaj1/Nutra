import { isNonnegativeNumber, isObject } from '@/src/lib/type-guards';

export type Macros = {
    protein: number;
    fat: number;
    carbohydrates: number;
    calories?: number | null;
};

export function isMacros(value: unknown): value is Macros {
    return isObject(value) && isNonnegativeNumber(value.protein) && isNonnegativeNumber(value.fat)
        && isNonnegativeNumber(value.carbohydrates)
        && (value.calories == null || isNonnegativeNumber(value.calories));
}
