import { fileStorage } from '@/src/lib/file-storage';
import { useAuth } from '@clerk/expo';
import { useRef, useState } from 'react';
import { saveUserMacros, turnOffUserMacros } from '../api/user-macros-api';
import { assessPlan } from '../domain/plan-eligibility';
import type { User, UserGoal } from '../domain/user';

const PLAN_FILE = 'user-plan.json';

/**
 * Save the finished setup, or the choice to plan without targets, then call `onSaved`.
 * Repeated presses and blocked plans are ignored.
 */
export function useFinalizePlan(onSaved: (withoutTargets: boolean) => void) {
    const { getToken } = useAuth();
    const isSavingRef = useRef(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    async function save(withoutTargets: boolean, work: () => Promise<void>) {
        if (isSavingRef.current) return;
        isSavingRef.current = true;
        setIsSaving(true);
        setSaveError(null);
        try {
            await work();
            onSaved(withoutTargets);
        } catch {
            setSaveError('Could not save your plan. Check your connection and device or browser storage, then try again.');
        } finally {
            isSavingRef.current = false;
            setIsSaving(false);
        }
    }

    function finalizePlan(user: User, goal: UserGoal) {
        const assessment = assessPlan(user, goal);
        if (assessment.status === 'blocked') return;
        const { plan } = assessment;
        void save(false, async () => {
            // Nothing reads this file yet; a later feature will.
            await fileStorage.write(PLAN_FILE, JSON.stringify({ user, goal, plan }));
            await saveUserMacros(getToken, plan);
        });
    }

    function planWithoutTargets() {
        void save(true, async () => {
            await turnOffUserMacros(getToken);
            // Remove the measurements and targets of an earlier setup.
            await fileStorage.write(PLAN_FILE, '{}');
        });
    }

    return { isSaving, saveError, finalizePlan, planWithoutTargets };
}
