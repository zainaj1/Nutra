import { useAuth } from '@clerk/expo';
import { useRef } from 'react';
import { endCurrentPlan } from '../api/end-current-plan';
import { restartPlan } from '../api/restart-plan';
import type { RunningActionRef } from './running-action';
import { useConfirmedPlanChange } from './use-confirmed-plan-change';
import { useRecipeSyncAction } from './use-recipe-sync-action';
import { useSignOut } from './use-sign-out';

type SettingsActionsOptions = { /** The plan was ended or removed. */ onPlanCleared: () => void; onSignedOut: () => void };

/** Everything the settings page can do, and which actions block each other. */
export function useSettingsActions({ onPlanCleared, onSignedOut }: SettingsActionsOptions) {
    const { isSignedIn, userId } = useAuth();
    const runningActionRef: RunningActionRef = useRef(null);
    const syncAction = useRecipeSyncAction(runningActionRef);
    const endPlan = useConfirmedPlanChange({ name: 'end', runningActionRef, changePlan: endCurrentPlan, onChanged: onPlanCleared });
    const restart = useConfirmedPlanChange({ name: 'restart', runningActionRef, changePlan: restartPlan, onChanged: onPlanCleared });
    const signOutAction = useSignOut(runningActionRef, onSignedOut);

    const isChangingPlan = endPlan.isRunning || restart.isRunning;
    const isBusy = syncAction.isSyncing || isChangingPlan || signOutAction.isSigningOut;
    return {
        ...syncAction,
        ...signOutAction,
        endPlan,
        restart,
        canChangePlan: !isBusy && Boolean(isSignedIn && userId),
        // A slow sync must not keep someone signed in.
        canSignOut: !signOutAction.isSigningOut && !isChangingPlan,
    };
}
