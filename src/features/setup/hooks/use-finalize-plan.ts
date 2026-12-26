import { fileStorage } from '@/src/lib/file-storage';
import { useAuth } from '@clerk/expo';
import { useRef, useState } from 'react';
import { saveUserMacros } from '../api/user-macros-api';
import type { User, UserGoal } from '../domain/user';
import type { UserPlan } from '../domain/user-plan';

/** Save the finished setup on the device and the server, then call `onSaved`. Repeated presses are ignored. */
export function useFinalizePlan(onSaved: () => void) {
    const { getToken } = useAuth();
    const isSavingRef = useRef(false);
    const [isSaving, setIsSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    async function save(user: User, goal: UserGoal, plan: UserPlan) {
        if (isSavingRef.current) return;
        isSavingRef.current = true;
        setIsSaving(true);
        setSaveError(null);
        try {
            // Nothing reads this file yet; a later feature will.
            await fileStorage.write('user-plan.json', JSON.stringify({ user, goal, plan }));
            await saveUserMacros(getToken, plan);
            onSaved();
        } catch {
            setSaveError('Could not save your plan. Check your connection and device or browser storage, then try again.');
        } finally {
            isSavingRef.current = false;
            setIsSaving(false);
        }
    }

    return { isSaving, saveError, finalizePlan: (user: User, goal: UserGoal, plan: UserPlan) => { void save(user, goal, plan); } };
}
