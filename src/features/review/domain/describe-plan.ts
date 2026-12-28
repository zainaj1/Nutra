import type { Plan } from '@/src/features/plan';
import type { MealOccurrence, Recipe } from '@/src/features/recipes';
import { addDays, DAYS_IN_WEEK, formatDay, mondayOf, type CalendarDay } from '@/src/lib/calendar-day';

const SHORT_DAY = { month: 'short', day: 'numeric' } as const;

/** "Jan 12 – Jan 18 · 2 people · 4 recipes". A plan without dates leaves out the week. */
export function describePlan(plan: Plan, recipes: Recipe[], meals: MealOccurrence[]): string {
    const people = plan.requirements?.number_of_people;
    const week = meals.length > 0
        && `${formatDay(meals[0].day, SHORT_DAY)} – ${formatDay(meals[meals.length - 1].day, SHORT_DAY)}`;
    return [
        week,
        typeof people === 'number' && count(people, 'person', 'people'),
        count(recipes.length, 'recipe', 'recipes'),
    ].filter(Boolean).join(' · ');
}

/** The heading of a locked plan. */
export function nameWeek(meals: MealOccurrence[], today: CalendarDay): string {
    if (meals.length === 0 || meals[0].day <= today) return 'Your prep';
    const nextMonday = addDays(mondayOf(today), DAYS_IN_WEEK);
    return mondayOf(meals[0].day) === nextMonday ? 'Next week' : 'Your prep';
}

export type CookingDay = { day: CalendarDay; recipeNames: string[] };

/** What to cook on each cooking date, in order. */
export function cookingSchedule(recipes: Recipe[], meals: MealOccurrence[]): CookingDay[] {
    const days = [...new Set(meals.map(meal => meal.cooking_date))].sort();
    return days.map(day => {
        const cooked = new Set(meals.filter(meal => meal.cooking_date === day).map(meal => meal.recipe_id));
        return { day, recipeNames: recipes.filter(recipe => cooked.has(recipe.recipe_id)).map(recipe => recipe.name) };
    });
}

const count = (value: number, one: string, many: string) => `${value} ${value === 1 ? one : many}`;
