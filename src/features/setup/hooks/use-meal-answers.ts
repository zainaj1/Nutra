import { useState } from 'react';
import type { MealAnswers } from '../domain/meal-answers';
import { DEFAULT_MEALS_PER_DAY, MEALS_PER_DAY_LIMITS, PEOPLE_LIMITS } from '../domain/setup-limits';

/** Who eats and which meals, for one plan or as the starting answers of every plan. `onEdit` runs when the user changes one. */
export function useMealAnswers(onEdit?: () => void) {
    const [people, setPeople] = useState(PEOPLE_LIMITS.min);
    const [meals, setMeals] = useState<string[]>([]);
    const [chosenMealsPerDay, setChosenMealsPerDay] = useState(DEFAULT_MEALS_PER_DAY);
    // Planning another meal can raise the count, but never lowers what the user chose.
    const mealsPerDay = Math.max(chosenMealsPerDay, meals.length);

    /** Fill in stored answers. One given while they were loading is newer. */
    function fillIn(stored: MealAnswers) {
        setPeople(count => count === PEOPLE_LIMITS.min ? stored.people : count);
        setMeals(selected => selected.length > 0 ? selected : stored.meals);
        setChosenMealsPerDay(count => count === DEFAULT_MEALS_PER_DAY ? stored.mealsPerDay : count);
    }

    const edit = (change: () => void) => () => {
        onEdit?.();
        change();
    };
    return {
        answers: { people, meals, mealsPerDay },
        /** Without the meals that raised it. */
        chosenMealsPerDay,
        fillIn,
        toggleMeal: (meal: string) => edit(() => setMeals(selected => toggled(selected, meal)))(),
        addPerson: edit(() => setPeople(count => Math.min(PEOPLE_LIMITS.max, count + 1))),
        removePerson: edit(() => setPeople(count => Math.max(PEOPLE_LIMITS.min, count - 1))),
        addMealPerDay: edit(() => setChosenMealsPerDay(Math.min(MEALS_PER_DAY_LIMITS.max, mealsPerDay + 1))),
        removeMealPerDay: edit(() => setChosenMealsPerDay(Math.max(MEALS_PER_DAY_LIMITS.min, meals.length, mealsPerDay - 1))),
    };
}

export const toggled = (list: string[], item: string) => list.includes(item) ? list.filter(other => other !== item) : [...list, item];
