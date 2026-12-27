import { describeError } from '@/src/lib/describe-error';
import { useAuth } from '@clerk/expo';
import { useEffect, useRef, useState } from 'react';
import { loadPlanningDefaults, savePlanningDefaults } from '../api/planning-defaults-api';
import { useMealAnswers } from './use-meal-answers';

type LoadState = { kind: 'loading' } | { kind: 'unavailable'; error: string } | { kind: 'ready' };

/** Load, edit and save the answers new plans start with. Remount with a `key` when the user changes. */
export function usePlanningDefaults(onSaved: () => void) {
    const { getToken } = useAuth();
    const tokenRef = useRef(getToken);
    useEffect(() => { tokenRef.current = getToken; }, [getToken]);
    const [state, setState] = useState<LoadState>({ kind: 'loading' });
    const [attempt, setAttempt] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const isSavingRef = useRef(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const { answers, chosenMealsPerDay: _, fillIn, ...changes } = useMealAnswers();

    const fillInRef = useRef(fillIn);
    useEffect(() => {
        let active = true;
        loadPlanningDefaults(tokenRef.current).then(saved => {
            if (!active) return;
            if (saved) fillInRef.current(saved);
            setState({ kind: 'ready' });
        }, error => {
            if (active) setState({ kind: 'unavailable', error: describeError(error) });
        });
        return () => { active = false; };
    }, [attempt]);

    async function save() {
        if (isSavingRef.current) return;
        isSavingRef.current = true;
        setIsSaving(true);
        setSaveError(null);
        try {
            await savePlanningDefaults(getToken, answers);
            onSaved();
        } catch (error) {
            setSaveError(describeError(error));
        } finally {
            isSavingRef.current = false;
            setIsSaving(false);
        }
    }

    function retry() {
        setState({ kind: 'loading' });
        setAttempt(value => value + 1);
    }

    return { state, answers, ...changes, isSaving, saveError, save: () => { void save(); }, retry };
}
