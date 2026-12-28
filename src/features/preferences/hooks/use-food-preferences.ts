import { describeError } from '@/src/lib/describe-error';
import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { loadFoodPreferences, saveFoodPreferences } from '../api/preferences-api';
import { canSaveDraft, toDraft, toPreferences, type PreferencesDraft } from '../domain/preferences-draft';
import type { FoodPreferences } from '../types';
import { notePreferencesSaved } from './preferences-changes';

export type FoodPreferencesState =
    | { kind: 'loading' }
    /** The form stays hidden: saving it empty would remove preferences that could not be read. */
    | { kind: 'unavailable'; error: string }
    /** `saved` is what the server had when the form was opened. */
    | { kind: 'editing'; saved: FoodPreferences; draft: PreferencesDraft; isSaving: boolean; error?: string };

/** Load, edit and save food preferences. Remount with a `key` when the user changes. */
export function useFoodPreferences(onSaved: () => void) {
    const { getToken, isLoaded, isSignedIn } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState<FoodPreferencesState>({ kind: 'loading' });
    const isSavingRef = useRef(false);

    useEffect(() => {
        if (!isLoaded || !isSignedIn) return;
        let active = true;
        const controller = new AbortController();
        loadFoodPreferences(tokenRef.current, controller.signal).then(preferences => {
            if (active) setState({ kind: 'editing', saved: preferences, draft: toDraft(preferences), isSaving: false });
        }, error => {
            if (active) setState({ kind: 'unavailable', error: describeError(error) });
        });
        return () => { active = false; controller.abort(); };
    }, [isLoaded, isSignedIn, attempt]);

    function change(changes: Partial<PreferencesDraft>) {
        if (isSavingRef.current) return;
        setState(current => current.kind === 'editing'
            ? { kind: 'editing', saved: current.saved, draft: { ...current.draft, ...changes }, isSaving: false }
            : current);
    }

    async function save() {
        if (state.kind !== 'editing' || isSavingRef.current || !canSaveDraft(state.draft)) return;
        const { saved, draft } = state;
        isSavingRef.current = true;
        setState({ kind: 'editing', saved, draft, isSaving: true });
        try {
            await saveFoodPreferences(getToken, toPreferences(draft));
            setState({ kind: 'editing', saved, draft, isSaving: false });
            notePreferencesSaved();
            onSaved();
        } catch (error) {
            setState({ kind: 'editing', saved, draft, isSaving: false, error: describeError(error) });
        } finally {
            isSavingRef.current = false;
        }
    }

    function retry() {
        setState({ kind: 'loading' });
        setAttempt(value => value + 1);
    }

    return {
        state,
        canSave: state.kind === 'editing' && !state.isSaving && canSaveDraft(state.draft),
        change,
        save: () => { void save(); },
        retry,
    };
}
