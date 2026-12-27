import { CountStepper } from '@/components/design/count-stepper';
import { useMemo, useState } from 'react';
import type { PlanChange, PlanChangePreview } from '../api/plan-changes-api';
import { describePortions, describePurchases } from '../domain/describe-plan-change';
import { usePlanChange, type PlanChangeCallbacks } from '../hooks/use-plan-change';
import type { Recipe } from '../types';
import { ChangeNotes, GroceryChanges, PlanChangeSheet } from './plan-change-sheet';

/** The largest batch the server accepts. */
const SERVINGS_LIMITS = { min: 1, max: 70 };

type ServingsSheetProps = PlanChangeCallbacks & { planId: string; recipe: Recipe; onClose: () => void };

/** Changes how many servings of a recipe to cook, after showing what that does to the grocery list. */
export function ServingsSheet({ planId, recipe, onClose, ...callbacks }: ServingsSheetProps) {
    const { recipe_id: recipeId, serving_size: currentServings } = recipe;
    const [servings, setServings] = useState(currentServings);
    const change = useMemo((): PlanChange | null => (
        servings === currentServings ? null : { kind: 'servings', recipe_id: recipeId, servings }
    ), [servings, currentServings, recipeId]);
    const progress = usePlanChange({ planId, change, ...callbacks });
    const add = (count: number) => { if (!progress.isSaving) setServings(value => value + count); };
    return (
        <PlanChangeSheet title="Edit servings" progress={progress} confirmLabel="Update servings" onClose={onClose}
            renderPreview={preview => (
                <>
                    <GroceryChanges groceries={preview.groceries} />
                    <ChangeNotes notes={describeServings(preview)} />
                </>
            )}>
            <CountStepper title="Servings to cook" description={`${recipe.name} now makes ${currentServings}.`} unit="servings"
                count={servings} limits={SERVINGS_LIMITS} onAdd={() => add(1)} onRemove={() => add(-1)} />
        </PlanChangeSheet>
    );
}

function describeServings(preview: PlanChangePreview): string[] {
    return [
        ...preview.recipes.map(recipe => describePortions(recipe.servings_after, recipe.servings_needed)),
        ...describePurchases(preview),
        'The nutrition of one serving stays the same.',
    ];
}
