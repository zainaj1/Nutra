/** The ranges and starting values of the setup forms. Weights are in pounds and pace is in pounds a week. */
export const WEIGHT_LIMITS = { min: 90, max: 350 };
export const WEIGHT_PICKER = { min: 100, max: 300, step: 5 };
export const AGE_LIMITS = { min: 14, max: 120 };
export const HEIGHT_FEET_OPTIONS = [4, 5, 6, 7];
export const INCHES_PER_FOOT = 12;
export const HEIGHT_LIMITS_INCHES = { min: 48, max: 95 };
/** Breakfast, lunch, dinner and dessert, whether Nutra plans them or not. */
export const MEALS_PER_DAY_LIMITS = { min: 1, max: 4 };
export const DEFAULT_MEALS_PER_DAY = 3;
export const PEOPLE_LIMITS = { min: 1, max: 5 };
export const PACE_LIMITS = { min: 0.5, max: 2, step: 0.1 };

export const METRICS_DEFAULTS = { weight: '160 lb', age: '25', heightFeet: '5', heightInches: '11' };
export const GOAL_DEFAULTS = { goalWeight: '150', pace: 1 };
/** Used when an edited weight is not a number. */
export const FALLBACK_WEIGHT = '150';
