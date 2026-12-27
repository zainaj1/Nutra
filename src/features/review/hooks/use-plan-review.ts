import { loadPlan, lockPlan, undoDecision, unlockPlan, type Plan } from '@/src/features/plan';
import { loadPlanRecipes, type MealOccurrence, type Recipe } from '@/src/features/recipes';
import type { GetToken } from '@/src/lib/authenticated-fetch';
import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

export type PlanAction = 'lock' | 'unlock' | 'undo';

type ReviewedPlan = { plan: Plan; recipes: Recipe[]; meals: MealOccurrence[] };

export type PlanReviewState =
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    /** `error` explains why the last action failed. The plan is still as shown. */
    | ({ kind: 'ready'; running?: PlanAction; error?: string } & ReviewedPlan);

/** Show a plan whose recipes are chosen, and lock or unlock it. Remount with a `key` when the user or plan changes. */
export function usePlanReview(planId: string) {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [state, setState] = useState<PlanReviewState>({ kind: 'loading' });
    const [attempt, setAttempt] = useState(0);
    // State updates arrive too late to stop a double press.
    const actionInFlight = useRef(false);

    // Loads on every visit: the user may come back from replacing a recipe.
    useFocusEffect(useCallback(() => {
        let active = true;
        // A slower load must not undo what an action has shown since.
        const canShow = () => active && !actionInFlight.current;
        loadReviewedPlan(tokenRef.current, planId).then(loaded => {
            if (canShow()) setState({ kind: 'ready', ...loaded });
        }, error => {
            if (canShow()) setState({ kind: 'error', message: describeError(error, 'Could not load your plan. Please try again.') });
        });
        return () => { active = false; };
    // Changing attempt loads again when the user retries.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [planId, attempt]));

    /** Run one action at a time. The page changes only after the server confirms. */
    async function run(action: PlanAction, work: () => Promise<Plan>, onDone?: () => void) {
        if (state.kind !== 'ready' || actionInFlight.current) return;
        actionInFlight.current = true;
        const shown: PlanReviewState = { ...state, error: undefined, running: undefined };
        setState({ ...shown, running: action });
        try {
            setState({ ...shown, plan: await work() });
            onDone?.();
        } catch (error) {
            setState({ ...shown, error: describeError(error, `Could not ${action} your plan. Please try again.`) });
        } finally {
            actionInFlight.current = false;
        }
    }

    return {
        state,
        retry: () => { setState({ kind: 'loading' }); setAttempt(value => value + 1); },
        lock: (onLocked: () => void) => { void run('lock', () => lockPlan(getToken, planId), onLocked); },
        unlock: () => { void run('unlock', () => unlockPlan(getToken, planId)); },
        /** Offer the last chosen recipe again. */
        undo: (onUndone: () => void) => {
            if (state.kind !== 'ready' || !state.plan.undoable_recipe_id) return;
            const { plan } = state;
            const recipeId = state.plan.undoable_recipe_id;
            void run('undo', async () => {
                await undoDecision(getToken, planId, recipeId);
                return plan;
            }, onUndone);
        },
    };
}

async function loadReviewedPlan(getToken: GetToken, planId: string): Promise<ReviewedPlan> {
    const [plan, { recipes, meals }] = await Promise.all([
        loadPlan(getToken, planId, 'Could not load your plan. Please try again.'), loadPlanRecipes(getToken, planId),
    ]);
    return { plan, recipes, meals };
}

function describeError(error: unknown, fallback: string): string {
    // fetch rejects with a TypeError when it cannot reach the server.
    if (error instanceof TypeError) return 'Could not connect. Check your connection and try again.';
    return error instanceof Error ? error.message : fallback;
}
