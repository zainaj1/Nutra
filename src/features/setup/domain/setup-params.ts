import { firstParam } from '@/src/lib/route-params';
import { MEAL_OPTIONS } from './meal-options';
import type { ActivityLevel, Gender, User, UserGoal } from './user';

// Each setup screen passes its answers to the next one in the URL.
// Names and formats are part of the app's links: change both sides together.

type RouteParams = Record<string, string | string[] | undefined>;

export function parseUser(params: RouteParams): User {
    return {
        activityLevel: firstParam(params.activityLevel) as ActivityLevel,
        gender: firstParam(params.gender) as Gender,
        height: Number(firstParam(params.height)),
        age: Number(firstParam(params.age)),
        weight: Number(firstParam(params.weight)),
    };
}

export function parseGoal(params: RouteParams): UserGoal {
    return { goalWeight: Number(firstParam(params['goal-weight'])), pace: Number(firstParam(params.pace)) };
}

/** Weights stay as typed, since they come from text boxes. */
export type GoalsAnswers = { weight: string; goalWeight: string; pace: number; isWeightLoss: boolean };

export function buildPlanParams(user: User, { weight, goalWeight, pace, isWeightLoss }: GoalsAnswers) {
    const { activityLevel, gender, height, age } = user;
    return { activityLevel, gender, height, age, isWeightLoss: String(isWeightLoss), 'goal-weight': goalWeight, weight, pace };
}

export type MealPreferences = { cookDayCount: number; people: number; meals: string[] };

export function buildMealParams({ cookDayCount, people, meals }: MealPreferences) {
    return { cookDayCount, people, meals: meals.join('') };
}

export function parseMealPreferences(params: RouteParams): MealPreferences {
    const meals = firstParam(params.meals) ?? '';
    return {
        cookDayCount: Number(firstParam(params.cookDayCount)),
        people: Number(firstParam(params.people)),
        meals: MEAL_OPTIONS.map(option => option.name).filter(name => meals.includes(name)),
    };
}
