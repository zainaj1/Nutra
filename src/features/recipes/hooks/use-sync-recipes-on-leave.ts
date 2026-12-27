import { useAuth } from '@clerk/expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { syncRecipes } from '../api/recipe-sync';

/** Update Home when the user leaves a screen that changes their plan. Home stays mounted and would show the old one. */
export function useSyncRecipesOnLeave() {
    const { getToken, userId } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);

    useFocusEffect(useCallback(() => {
        if (!userId) return;
        // Home keeps what it shows if this fails.
        return () => { void syncRecipes(userId, tokenRef.current).catch(() => undefined); };
    }, [userId]));
}
