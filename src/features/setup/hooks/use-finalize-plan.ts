import { fileStorage } from '@/src/lib/file-storage';
import { loadDailyTargets } from '@/src/lib/daily-targets';
import { useAuth } from '@clerk/expo';
import { useRef, useState } from 'react';
import { saveUserMacros, turnOffUserMacros } from '../api/user-macros-api';
import { assessPlan } from '../domain/plan-eligibility';
import { compareTargets, type TargetChange } from '../domain/target-change';
import type { User, UserGoal } from '../domain/user';
import type { UserPlan } from '../domain/user-plan';

type PlanToSave = { user: User; goal: UserGoal; plan: UserPlan };

const PLAN_FILE = 'user-plan.json';

/**
 * Save the finished setup, or the choice to plan without targets, then call `onSaved`.
 * Targets that are already saved are replaced only after the user has seen `review` and confirmed.
 * Repeated presses and blocked plans are ignored.
 */
export function useFinalizePlan(onSaved: (withoutTargets: boolean) => void) {
    const { getToken } = useAuth();
    const isSavingRef = useRef(false);
    const [saving, setSaving] = useState<'targets' | 'no-targets' | null>(null);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [review, setReview] = useState<{ changes: TargetChange[]; proposal: PlanToSave } | null>(null);

    /** `work` returns false when the user has to confirm first. */
    async function save(withoutTargets: boolean, work: () => Promise<boolean>) {
        if (isSavingRef.current) return;
        isSavingRef.current = true;
        setSaving(withoutTargets ? 'no-targets' : 'targets');
        setSaveError(null);
        try {
            if (await work()) onSaved(withoutTargets);
        } catch {
            setSaveError('Could not save your plan. Check your connection and device or browser storage, then try again.');
        } finally {
            isSavingRef.current = false;
            setSaving(null);
        }
    }

    function finalizePlan(user: User, goal: UserGoal) {
        const assessment = assessPlan(user, goal);
        if (assessment.status === 'blocked') return;
        const proposal = { user, goal, plan: assessment.plan };
        void save(false, async () => {
            const savedTargets = await loadDailyTargets(getToken);
            const changes = savedTargets && compareTargets(savedTargets, proposal.plan);
            if (changes) {
                setReview({ changes, proposal });
                return false;
            }
            await store(proposal);
            return true;
        });
    }

    async function store({ user, goal, plan }: PlanToSave) {
        // Nothing reads this file yet; a later feature will.
        await fileStorage.write(PLAN_FILE, JSON.stringify({ user, goal, plan }));
        await saveUserMacros(getToken, plan);
    }

    function confirmReview() {
        if (!review) return;
        void save(false, async () => {
            await store(review.proposal);
            setReview(null);
            return true;
        });
    }

    function cancelReview() {
        setReview(null);
        setSaveError(null);
    }

    function planWithoutTargets() {
        void save(true, async () => {
            await turnOffUserMacros(getToken);
            // Remove the measurements and targets of an earlier setup.
            await fileStorage.write(PLAN_FILE, '{}');
            return true;
        });
    }

    return {
        isSaving: saving !== null, isTurningOff: saving === 'no-targets', saveError,
        finalizePlan, planWithoutTargets,
        changes: review?.changes ?? null, confirmReview, cancelReview,
    };
}
