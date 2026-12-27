import { ErrorNotice } from '@/components/error-notice';
import type { ComponentProps } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import type { RecipeSelectionState } from '../hooks/recipe-selection-steps';
import { CandidateActions } from './candidate-actions';
import { CandidatePreview } from './candidate-preview';
import { SelectionStatus } from './selection-status';
import { SwipeableCard } from './swipeable-card';

type RecipeSelectionProps = {
    state: RecipeSelectionState;
    onAccept: () => void;
    onSkip: () => void;
    /** Do what the state's button offers. */
    onRecover: () => void;
    onEditPreferences: () => void;
};

/** Show the view that matches the state of recipe selection. */
export function RecipeSelection({ state, onAccept, onSkip, onRecover, onEditPreferences }: RecipeSelectionProps) {
    switch (state.kind) {
        case 'loading': return <SelectionStatus title="Loading your recipes..." isBusy />;
        case 'updating': return <SelectionStatus title={state.title ?? 'Preparing your next recipe...'} isBusy />;
        case 'complete': return <SelectionStatus title="All recipes chosen!" />;
        case 'failed': return <PlanUnavailable state={state} onRecover={onRecover} onEditPreferences={onEditPreferences} />;
        case 'needs-recipe': return state.noRecipeFits
            ? <NoRecipeFits error={state.error} onEditPreferences={onEditPreferences} />
            : <Unavailable error={state.error} action={{ label: 'Try again', onPress: onRecover }} />;
        case 'needs-refresh': return <Unavailable error={state.error} action={{ label: 'Refresh plan', onPress: onRecover }} />;
        case 'choosing': return (
            <>
                <View className="flex-col items-center justify-center">
                    <SwipeableCard key={state.recipe.recipe_id} onAccept={onAccept} onSkip={onSkip}>
                        <CandidatePreview recipe={state.recipe} />
                    </SwipeableCard>
                    <SwipeHint />
                    <CandidateActions onAccept={onAccept} onSkip={onSkip} />
                    <TouchableOpacity accessibilityRole="button" onPress={onEditPreferences} className="mt-4 px-4 py-3">
                        <Text className="text-sm font-semibold text-studio-primary">Edit food preferences</Text>
                    </TouchableOpacity>
                </View>
                {state.error && (
                    <SelectionError error={state.error} hint="Your recipe is still here. You can try accepting or rejecting it again." />
                )}
            </>
        );
    }
}

/** Hidden from screen readers, which use these gestures for themselves; the buttons do the same. */
function SwipeHint() {
    return (
        <View aria-hidden className="self-stretch flex-row justify-between px-1 mt-4">
            <Text className="text-caption text-studio-muted">← Swipe left to skip</Text>
            <Text className="text-caption text-studio-muted">Swipe right to accept →</Text>
        </View>
    );
}

type SelectionErrorProps = { error: string } & Pick<ComponentProps<typeof ErrorNotice>, 'action' | 'hint'>;

type PlanUnavailableProps = { state: Extract<RecipeSelectionState, { kind: 'failed' }>; onRecover: () => void; onEditPreferences: () => void };

function PlanUnavailable({ state: { error, recovery }, onRecover, onEditPreferences }: PlanUnavailableProps) {
    if (!recovery) return <Unavailable error={error} />;
    if (recovery === 'edit-preferences') return <NoRecipeFits error={error} onEditPreferences={onEditPreferences} />;
    if (recovery === 'retry') return <Unavailable error={error} action={{ label: 'Try again', onPress: onRecover }} />;
    return (
        <Unavailable
            error={error}
            action={{ label: 'Start a new plan', onPress: onRecover }}
            hint="This replaces any plan you haven’t finished choosing."
        />
    );
}

function NoRecipeFits({ error, onEditPreferences }: { error: string; onEditPreferences: () => void }) {
    return (
        <Unavailable
            error={error}
            action={{ label: 'Edit preferences', onPress: onEditPreferences }}
            hint="Your accepted recipes are saved. We’ll look again when you save your preferences."
        />
    );
}

function Unavailable({ error, action, hint }: SelectionErrorProps) {
    return (
        <>
            <SelectionStatus title="Recipe unavailable." />
            <SelectionError error={error} action={action} hint={hint} />
        </>
    );
}

function SelectionError({ error, action, hint }: SelectionErrorProps) {
    return (
        <View className="mt-4">
            <ErrorNotice title="Could not complete your request" message={error} action={action} hint={hint} />
        </View>
    );
}
