import { syncRecipes } from '@/src/features/recipes';
import { useAuth } from '@clerk/expo';
import { useState } from 'react';
import { type RunningActionRef, useIsActiveRef } from './running-action';

export function useRecipeSyncAction(runningActionRef: RunningActionRef) {
    const { isSignedIn, userId, getToken } = useAuth();
    const isActiveRef = useIsActiveRef();
    const [isSyncing, setIsSyncing] = useState(false);
    const [syncMessage, setSyncMessage] = useState<string | null>(null);
    const [syncError, setSyncError] = useState<string | null>(null);

    async function sync() {
        if (!userId || !isSignedIn || runningActionRef.current) return;
        runningActionRef.current = 'sync';
        setIsSyncing(true);
        setSyncMessage(null);
        setSyncError(null);
        try {
            const { recipes } = await syncRecipes(userId, getToken);
            if (isActiveRef.current) setSyncMessage(recipes.length
                ? 'Recipes synced. Today and Recipes are up to date.'
                : 'No recipes found. Today now shows how to start a plan.');
        } catch {
            if (isActiveRef.current) setSyncError('Could not sync recipes. Your current cards have been kept. Please try again.');
        } finally {
            if (isActiveRef.current) {
                runningActionRef.current = null;
                setIsSyncing(false);
            }
        }
    }

    return { isSyncing, syncMessage, syncError, sync: () => { void sync(); } };
}
