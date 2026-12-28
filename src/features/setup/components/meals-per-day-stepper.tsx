import { MEALS_PER_DAY_LIMITS } from '../domain/setup-limits';
import { CountStepper } from '@/components/design/count-stepper';

type MealsPerDayStepperProps = { mealsPerDay: number; plannedMealCount: number; onAdd: () => void; onRemove: () => void };

/** Separates the meals someone eats from the ones Nutra plans, which decides how large a planned meal is. */
export function MealsPerDayStepper({ mealsPerDay, plannedMealCount, onAdd, onRemove }: MealsPerDayStepperProps) {
    return (
        <CountStepper title="Meals you eat in a day" description={describePortions(mealsPerDay, plannedMealCount)} unit="meals"
            count={mealsPerDay} limits={{ ...MEALS_PER_DAY_LIMITS, min: Math.max(MEALS_PER_DAY_LIMITS.min, plannedMealCount) }}
            onAdd={onAdd} onRemove={onRemove} />
    );
}

function describePortions(mealsPerDay: number, plannedMealCount: number): string {
    if (plannedMealCount === 0) return 'Count dessert, and meals you make yourself.';
    const otherMealCount = mealsPerDay - plannedMealCount;
    if (otherMealCount === 0) return 'The meals we plan are sized to cover your whole day.';
    return `We’ll leave room for the ${otherMealCount === 1 ? 'other meal' : `${otherMealCount} other meals`} you make yourself.`;
}
