import { activityMultiplier, type User, type UserGoal } from './user';

type CalorieTargets = {
    /** Basal metabolic rate: calories burned at rest in a day. */
    bmr: number;
    /** Total daily energy expenditure: BMR adjusted for activity. */
    tdee: number;
    /** Added for the pace: negative to lose weight, 0 to maintain it. */
    adjustment: number;
    planCalories: number;
};

const WEIGHT_COEFFICIENT = 4.536;
const HEIGHT_COEFFICIENT = 15.88;
const AGE_COEFFICIENT = 5;
const MALE_CALORIE_ADJUSTMENT = 5;
const FEMALE_CALORIE_ADJUSTMENT = -161;
/** 3,500 kcal in a pound, over the seven days of a week. */
export const DAILY_CALORIES_PER_WEEKLY_POUND = 500;
const WEIGHT_LOSS_DIRECTION = -1;
const WEIGHT_GAIN_DIRECTION = 1;
const MAINTENANCE_DIRECTION = 0;

function getGenderCalorieAdjustment(user: User) {
    return user.gender === "FEMALE"
        ? FEMALE_CALORIE_ADJUSTMENT
        : MALE_CALORIE_ADJUSTMENT;
}

function calculateBmr(user: User) {
    return (
        WEIGHT_COEFFICIENT * user.weight +
        HEIGHT_COEFFICIENT * user.height -
        AGE_COEFFICIENT * user.age +
        getGenderCalorieAdjustment(user)
    );
}

function calculateTdee(user: User, bmr: number) {
    return bmr * activityMultiplier[user.activityLevel];
}

export function isMaintenanceGoal(user: User, userGoal: UserGoal): boolean {
    return userGoal.goalWeight === user.weight;
}

function getGoalDirection(user: User, userGoal: UserGoal) {
    if (isMaintenanceGoal(user, userGoal)) return MAINTENANCE_DIRECTION;
    return userGoal.goalWeight < user.weight
        ? WEIGHT_LOSS_DIRECTION
        : WEIGHT_GAIN_DIRECTION;
}

function calculateAdjustment(user: User, userGoal: UserGoal) {
    return userGoal.pace * DAILY_CALORIES_PER_WEEKLY_POUND * getGoalDirection(user, userGoal);
}

export function calculateUserPlan(user: User, userGoal: UserGoal): CalorieTargets {
    const bmr = calculateBmr(user);
    const tdee = calculateTdee(user, bmr);
    const adjustment = calculateAdjustment(user, userGoal);

    return {
        bmr,
        tdee,
        adjustment,
        planCalories: tdee + adjustment,
    };
}
