import type { GroceriesState, useGroceries } from '../hooks/use-groceries';
import { usePurchases } from '../hooks/use-purchases';
import { GroceryList } from './grocery-list';

type PlanGroceriesProps = {
    list: Extract<GroceriesState, { kind: 'ready' }>;
    groceries: ReturnType<typeof useGroceries>;
    onOpenRecipe: (planId: string, recipeId: string) => void;
};

/** A loaded grocery list that the user can tick. */
export function PlanGroceries({ list, groceries, onOpenRecipe }: PlanGroceriesProps) {
    const { retry, showSavedItem, endSession } = groceries;
    const purchases = usePurchases({
        planId: list.planId, items: list.items, onSaved: showSavedItem, onListChanged: retry, onSessionExpired: endSession,
    });
    return <GroceryList planId={list.planId} purchases={purchases} isOutdated={list.isOutdated} onRefresh={retry}
        onOpenRecipe={recipeId => onOpenRecipe(list.planId, recipeId)} />;
}
