import type { Units } from '@/src/lib/units';

// Weights are kept in pounds, heights in inches and pace in pounds a week, whatever the user reads and types.

export const KILOGRAMS_PER_POUND = 0.45359237;
const CENTIMETERS_PER_INCH = 2.54;
export const METERS_PER_INCH = CENTIMETERS_PER_INCH / 100;

type WeightForm = {
    unit: string;
    /** The whole numbers inside `WEIGHT_LIMITS`. */
    limits: { min: number; max: number };
    picker: { min: number; max: number; step: number };
    defaultWeight: number;
    /** Also used when an edited weight is not a number. */
    defaultGoal: number;
};

export const WEIGHT_FORMS: Record<Units, WeightForm> = {
    us: { unit: 'lb', limits: { min: 90, max: 350 }, picker: { min: 100, max: 300, step: 5 }, defaultWeight: 160, defaultGoal: 150 },
    metric: { unit: 'kg', limits: { min: 41, max: 158 }, picker: { min: 45, max: 136, step: 1 }, defaultWeight: 73, defaultGoal: 68 },
};

/** The whole centimeters inside `HEIGHT_LIMITS_INCHES`. */
const HEIGHT_PICKER_CM = { min: 122, max: 241, step: 1 };
export const DEFAULT_HEIGHT_CM = '180 cm';
export const HEIGHT_CM_OPTIONS = listOptions(HEIGHT_PICKER_CM, 'cm');

export const weightOptions = (units: Units) => listOptions(WEIGHT_FORMS[units].picker, WEIGHT_FORMS[units].unit);

export const toPounds = (weight: number, units: Units) => (units === 'metric' ? weight / KILOGRAMS_PER_POUND : weight);
export const toInches = (centimeters: number) => centimeters / CENTIMETERS_PER_INCH;

/** The number alone, with at most one decimal: a weight picked in kilograms is not a whole number of pounds. */
export function formatWeight(pounds: number, units: Units): string {
    return String(Number((units === 'metric' ? pounds * KILOGRAMS_PER_POUND : pounds).toFixed(1)));
}

/** The number alone. A tenth of a pound is too small to see in one decimal of a kilogram. */
export function formatPace(poundsPerWeek: number, units: Units): string {
    return units === 'metric' ? (poundsPerWeek * KILOGRAMS_PER_POUND).toFixed(2) : poundsPerWeek.toFixed(1);
}

function listOptions({ min, max, step }: { min: number; max: number; step: number }, unit: string): string[] {
    return Array.from({ length: (max - min) / step + 1 }, (_, index) => `${min + index * step} ${unit}`);
}
