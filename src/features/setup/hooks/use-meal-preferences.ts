import { useState } from 'react';
import { PEOPLE_LIMITS } from '../domain/setup-limits';

const toggle = (list: string[], item: string) => list.includes(item) ? list.filter(other => other !== item) : [...list, item];

export function useMealPreferences() {
    const [cookingDays, setCookingDays] = useState<string[]>([]);
    const [meals, setMeals] = useState<string[]>([]);
    const [people, setPeople] = useState(PEOPLE_LIMITS.min);

    return {
        cookingDays, meals, people,
        toggleCookingDay: (day: string) => setCookingDays(days => toggle(days, day)),
        toggleMeal: (meal: string) => setMeals(selected => toggle(selected, meal)),
        addPerson: () => setPeople(count => Math.min(PEOPLE_LIMITS.max, count + 1)),
        removePerson: () => setPeople(count => Math.max(PEOPLE_LIMITS.min, count - 1)),
        canContinue: cookingDays.length > 0 && meals.length > 0,
    };
}
