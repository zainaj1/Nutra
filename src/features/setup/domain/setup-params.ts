import { isCalendarDay, mondayOf, type CalendarDay } from '@/src/lib/calendar-day';
import { firstParam } from '@/src/lib/route-params';
import { MEAL_OPTIONS } from './meal-options';
import type { ActivityLevel, Gender, User, UserGoal } from './user';

// Each setup screen passes its answers to the next one in the URL.
// Names and formats are part of the app's links: change both sides together.

type RouteParams = Record<string, string | string[] | undefined>;

/** Blank text is not a weight; `Number` alone would read it as 0. */
export function parseWeight(text: string | undefined): number {
    return text?.trim() ? Number(text) : NaN;
}

export function parseUser(params: RouteParams): User {
    return {
        activityLevel: firstParam(params.activityLevel) as ActivityLevel,
        gender: firstParam(params.gender) as Gender,
        height: Number(firstParam(params.height)),
        age: Number(firstParam(params.age)),
        weight: parseWeight(firstParam(params.weight)),
    };
}

export function parseGoal(params: RouteParams): UserGoal {
    return { goalWeight: parseWeight(firstParam(params['goal-weight'])), pace: Number(firstParam(params.pace)) };
}

/** Weights stay as typed, since they come from text boxes. */
export type GoalsAnswers = { weight: string; goalWeight: string; pace: number; isWeightLoss: boolean };

export function buildPlanParams(user: User, { weight, goalWeight, pace, isWeightLoss }: GoalsAnswers) {
    const { activityLevel, gender, height, age } = user;
    return { activityLevel, gender, height, age, isWeightLoss: String(isWeightLoss), 'goal-weight': goalWeight, weight, pace };
}

export type MealPreferences = {
    cookDayCount: number;
    /** The days the user cooks, in order and in one Monday-to-Sunday week. Missing from links made before the app asked. */
    cookingDates?: CalendarDay[];
    people: number;
    /** The meals Nutra plans. */
    meals: string[];
    /** Every meal eaten in a day, including ones the user makes themselves. Missing from links made before the app asked. */
    mealsPerDay?: number;
    withoutTargets: boolean;
};

const TARGETS_OFF = 'off';

/** What the targets step tells the meals step. */
export function buildTargetsParams(withoutTargets: boolean): { targets?: string } {
    return withoutTargets ? { targets: TARGETS_OFF } : {};
}

export function parseWithoutTargets(params: RouteParams): boolean {
    return firstParam(params.targets) === TARGETS_OFF;
}

export function buildMealParams({ cookDayCount, cookingDates, people, meals, mealsPerDay, withoutTargets }: MealPreferences) {
    return { cookDayCount, cookingDates: cookingDates?.join(','), people, meals: meals.join(''), mealsPerDay, ...buildTargetsParams(withoutTargets) };
}

export function parseMealPreferences(params: RouteParams): MealPreferences {
    const meals = firstParam(params.meals) ?? '';
    const mealsPerDay = firstParam(params.mealsPerDay);
    const cookingDates = parseCookingDates(firstParam(params.cookingDates));
    return {
        cookDayCount: cookingDates?.length ?? Number(firstParam(params.cookDayCount)),
        cookingDates,
        people: Number(firstParam(params.people)),
        meals: MEAL_OPTIONS.map(option => option.name).filter(name => meals.includes(name)),
        mealsPerDay: mealsPerDay ? Number(mealsPerDay) : undefined,
        withoutTargets: parseWithoutTargets(params),
    };
}

function parseCookingDates(text: string | undefined): CalendarDay[] | undefined {
    const dates = [...new Set(text?.split(','))].filter(isCalendarDay).sort();
    const isOneWeek = dates.length > 0 && mondayOf(dates[0]) === mondayOf(dates[dates.length - 1]);
    return isOneWeek ? dates : undefined;
}
