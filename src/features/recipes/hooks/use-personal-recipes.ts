import { describeError } from '@/src/lib/describe-error';
import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadPersonalRecipes } from '../api/personal-recipes-api';
import type { PersonalRecipe } from '../types';

export type PersonalRecipesState = {
    /** Null until they are known. */
    recipes: PersonalRecipe[] | null;
    /** Can be set next to recipes from an earlier visit. */
    error: string | null;
};

/** The recipes the user wrote, loaded again on each visit. Remount with a `key` when the user changes. */
export function usePersonalRecipes() {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [state, setState] = useState<PersonalRecipesState>({ recipes: null, error: null });
    const [attempt, setAttempt] = useState(0);

    useFocusEffect(useCallback(() => {
        const controller = new AbortController();
        loadPersonalRecipes(tokenRef.current, controller.signal).then(recipes => {
            if (!controller.signal.aborted) setState({ recipes, error: null });
        }, error => {
            if (!controller.signal.aborted) setState(({ recipes }) => ({ recipes, error: describeError(error) }));
        });
        return () => controller.abort();
    // Changing attempt starts a new request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [attempt]));

    function retry() {
        setState(({ recipes }) => ({ recipes, error: null }));
        setAttempt(value => value + 1);
    }

    return { state, retry };
}
