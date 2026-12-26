import { useAuth } from '@clerk/expo';
import { useRef } from 'react';
import type { RunningActionRef } from './running-action';
import { useRecipeSyncAction } from './use-recipe-sync-action';
import { useRestartPlan } from './use-restart-plan';
import { useSignOut } from './use-sign-out';

type SettingsActionsOptions = { onRestarted: () => void; onSignedOut: () => void };

/** Everything the settings page can do, and which actions block each other. */
export function useSettingsActions({ onRestarted, onSignedOut }: SettingsActionsOptions) {
    const { isSignedIn, userId } = useAuth();
    const runningActionRef: RunningActionRef = useRef(null);
    const syncAction = useRecipeSyncAction(runningActionRef);
    const restartAction = useRestartPlan(runningActionRef, onRestarted);
    const signOutAction = useSignOut(runningActionRef, onSignedOut);

    const isBusy = syncAction.isSyncing || restartAction.isRestarting || signOutAction.isSigningOut;
    return {
        ...syncAction,
        ...restartAction,
        ...signOutAction,
        canChangePlan: !isBusy && Boolean(isSignedIn && userId),
        // A slow sync must not keep someone signed in.
        canSignOut: !signOutAction.isSigningOut && !restartAction.isRestarting,
    };
}
