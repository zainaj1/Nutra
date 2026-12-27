import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { getLatestRecipeSync, subscribeToRecipeSync } from '../api/recipe-sync';
import { loadHomeRecipes } from '../api/recipes-api';
import { rememberRecipes } from '../api/recipe-cache';
import type { HomeRecipes } from '../types';

export type HomeRecipesState =
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    | { kind: 'ready'; result: HomeRecipes };

/**
 * Load a plan's recipes once per mount, then follow manual syncs and plan restarts.
 * Remount with a `key` when the user or plan changes.
 */
export function useHomeRecipes(requestedPlanId?: string) {
    const { getToken, userId, isLoaded, isSignedIn } = useAuth();
    const [state, setState] = useState<HomeRecipesState>({ kind: 'loading' });
    const seenSync = useRef(userId ? getLatestRecipeSync(userId) : undefined);
    const syncedResult = useRef<HomeRecipes | null>(null);
    const initialLoad = useRef<Promise<HomeRecipes> | null>(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!isLoaded || !isSignedIn || !userId) return;
        // Retain the same promise through renders and StrictMode effect replay.
        // Failures are retained too: no polling, and only `retry` asks again.
        let active = true;
        const apply = (result: HomeRecipes) => {
            if (!active) return;
            rememberRecipes(userId, result);
            setState({ kind: 'ready', result });
        };
        const receiveSync = (result: HomeRecipes) => {
            seenSync.current = result;
            syncedResult.current = result;
            apply(result);
        };
        const unsubscribe = subscribeToRecipeSync(userId, receiveSync);
        const latest = getLatestRecipeSync(userId);
        // Hidden tabs may disconnect effects while retaining their component state.
        if (latest && latest !== seenSync.current) receiveSync(latest);
        if (syncedResult.current) {
            apply(syncedResult.current);
        } else {
            if (!initialLoad.current) initialLoad.current = loadHomeRecipes(getToken, requestedPlanId);
            void initialLoad.current.then(result => {
                // A manual sync takes precedence over an older in-flight page load.
                if (!syncedResult.current) apply(result);
            }, error => {
                if (!active || syncedResult.current) return;
                setState({
                    kind: 'error',
                    message: error instanceof Error ? error.message : 'Could not load your recipes. Please try again.',
                });
            });
        }
        return () => { active = false; unsubscribe(); };
    }, [getToken, isLoaded, isSignedIn, userId, requestedPlanId, attempt]);

    function retry() {
        if (state.kind !== 'error') return;
        initialLoad.current = null;
        setState({ kind: 'loading' });
        setAttempt(value => value + 1);
    }

    return { state, retry };
}
