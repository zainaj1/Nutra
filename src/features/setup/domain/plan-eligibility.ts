import { AGE_LIMITS, HEIGHT_LIMITS_INCHES, PACE_LIMITS, WEIGHT_LIMITS } from './setup-limits';
import { activityMultiplier, type User, type UserGoal } from './user';
import { createUserPlan, type UserPlan } from './user-plan';

export type PlanBlockReason =
    | 'invalid-details'
    | 'invalid-weight'
    | 'minor'
    | 'low-goal-bmi'
    | 'low-current-bmi'
    | 'very-low-calories'
    | 'low-calories';

export type PlanAssessment =
    | { status: 'ready'; plan: UserPlan }
    | { status: 'blocked'; reason: PlanBlockReason };

const ADULT_AGE = 18;
export const MIN_ADULT_BMI = 18.5;
export const VERY_LOW_DAILY_CALORIES = 1000;
/** Targets at or below this need a clinician's review, which the app cannot offer. */
export const LOW_DAILY_CALORIES = 1200;
const KILOGRAMS_PER_POUND = 0.45359237;
const METERS_PER_INCH = 0.0254;

/** NaN, from a missing or unreadable answer, is never within range. */
function isWithin(value: number, limits: { min: number; max: number }) {
    return value >= limits.min && value <= limits.max;
}

function hasValidDetails(user: User, goal: UserGoal) {
    return isWithin(user.height, HEIGHT_LIMITS_INCHES)
        && isWithin(user.age, AGE_LIMITS)
        && isWithin(goal.pace, PACE_LIMITS)
        && Boolean(user.gender)
        && Object.keys(activityMultiplier).includes(user.activityLevel);
}

function calculateBmi(weightLb: number, heightInches: number) {
    return weightLb * KILOGRAMS_PER_POUND / (heightInches * METERS_PER_INCH) ** 2;
}

/** For information beside the health ranges, or null when they do not apply: to minors, or without two valid weights. */
export function findAdultBmis(user: User, goal: UserGoal): { current: number; goal: number } | null {
    const isKnown = hasValidDetails(user, goal) && isWithin(user.weight, WEIGHT_LIMITS) && isWithin(goal.goalWeight, WEIGHT_LIMITS);
    if (!isKnown || isMinor(user.age)) return null;
    return { current: calculateBmi(user.weight, user.height), goal: calculateBmi(goal.goalWeight, user.height) };
}

export function isMinor(age: number): boolean {
    return age < ADULT_AGE;
}

function findAnswerBlockReason(user: User, goal: UserGoal): PlanBlockReason | null {
    if (!hasValidDetails(user, goal)) return 'invalid-details';
    if (!isWithin(user.weight, WEIGHT_LIMITS) || !isWithin(goal.goalWeight, WEIGHT_LIMITS)) return 'invalid-weight';
    // Adult BMI ranges do not apply to minors, so age comes first.
    if (isMinor(user.age)) return 'minor';
    if (calculateBmi(goal.goalWeight, user.height) < MIN_ADULT_BMI) return 'low-goal-bmi';
    if (calculateBmi(user.weight, user.height) < MIN_ADULT_BMI) return 'low-current-bmi';
    return null;
}

/** Takes unrounded calories: 1,200.4 is displayed as 1,200 but is above the limit. */
export function findCalorieBlockReason(dailyCalories: number): PlanBlockReason | null {
    if (dailyCalories < VERY_LOW_DAILY_CALORIES) return 'very-low-calories';
    return dailyCalories <= LOW_DAILY_CALORIES ? 'low-calories' : null;
}

/** The only way for a screen to get targets, so unsuitable ones are never shown or saved. */
export function assessPlan(user: User, goal: UserGoal): PlanAssessment {
    const answerBlockReason = findAnswerBlockReason(user, goal);
    if (answerBlockReason) return { status: 'blocked', reason: answerBlockReason };

    const plan = createUserPlan(user, goal);
    const calorieBlockReason = findCalorieBlockReason(plan.planCalories);
    return calorieBlockReason ? { status: 'blocked', reason: calorieBlockReason } : { status: 'ready', plan };
}
