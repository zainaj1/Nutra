import { useState } from 'react';
import { DEFAULT_MEALS_PER_DAY, MEALS_PER_DAY_LIMITS, PEOPLE_LIMITS } from '../domain/setup-limits';

const toggle = (list: string[], item: string) => list.includes(item) ? list.filter(other => other !== item) : [...list, item];

export function useMealPreferences() {
    const [cookingDays, setCookingDays] = useState<string[]>([]);
    const [meals, setMeals] = useState<string[]>([]);
    const [people, setPeople] = useState(PEOPLE_LIMITS.min);
    const [chosenMealsPerDay, setChosenMealsPerDay] = useState(DEFAULT_MEALS_PER_DAY);
    // Planning another meal can raise the count, but never lowers what the user chose.
    const mealsPerDay = Math.max(chosenMealsPerDay, meals.length);

    return {
        cookingDays, meals, people, mealsPerDay,
        toggleCookingDay: (day: string) => setCookingDays(days => toggle(days, day)),
        toggleMeal: (meal: string) => setMeals(selected => toggle(selected, meal)),
        addPerson: () => setPeople(count => Math.min(PEOPLE_LIMITS.max, count + 1)),
        removePerson: () => setPeople(count => Math.max(PEOPLE_LIMITS.min, count - 1)),
        addMealPerDay: () => setChosenMealsPerDay(Math.min(MEALS_PER_DAY_LIMITS.max, mealsPerDay + 1)),
        removeMealPerDay: () => setChosenMealsPerDay(Math.max(MEALS_PER_DAY_LIMITS.min, meals.length, mealsPerDay - 1)),
        canContinue: cookingDays.length > 0 && meals.length > 0,
    };
}
