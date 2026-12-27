import { describeError } from '@/src/lib/describe-error';
import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { loadConflictingRecipes } from '../api/preferences-api';
import { comparePreferences } from '../domain/compare-preferences';
import { toPreferences, type PreferencesDraft } from '../domain/preferences-draft';
import { useFoodPreferences } from './use-food-preferences';

/** Edit food preferences, and see what changes and which planned meals no longer fit before saving. */
export function usePreferencesReview(onSaved: () => void) {
    const { getToken } = useAuth();
    const form = useFoodPreferences(onSaved);
    const [conflicts, setConflicts] = useState<string[] | null>(null);
    const [isChecking, setIsChecking] = useState(false);
    const [checkError, setCheckError] = useState<string | null>(null);
    const isCheckingRef = useRef(false);
    const isMountedRef = useRef(true);
    useEffect(() => {
        isMountedRef.current = true;
        return () => { isMountedRef.current = false; };
    }, []);

    const { state } = form;
    const changes = state.kind === 'editing' ? comparePreferences(state.saved, toPreferences(state.draft)) : [];
    const canReview = form.canSave && !isChecking && changes.length > 0;

    async function check() {
        if (state.kind !== 'editing' || !canReview || isCheckingRef.current) return;
        isCheckingRef.current = true;
        setIsChecking(true);
        setCheckError(null);
        try {
            const recipes = await loadConflictingRecipes(getToken, toPreferences(state.draft));
            if (isMountedRef.current) setConflicts(recipes);
        } catch (error) {
            if (isMountedRef.current) setCheckError(describeError(error));
        } finally {
            isCheckingRef.current = false;
            if (isMountedRef.current) setIsChecking(false);
        }
    }

    /** An edit during the check would open a review of answers that were not checked. */
    function change(edits: Partial<PreferencesDraft>) {
        if (!isCheckingRef.current) form.change(edits);
    }

    return {
        state, change, retry: form.retry,
        canReview, isChecking, checkError, openReview: () => { void check(); },
        /** Null until the user asks for it. */
        review: conflicts && { changes, conflicts },
        save: form.save,
        closeReview: () => setConflicts(null),
    };
}
