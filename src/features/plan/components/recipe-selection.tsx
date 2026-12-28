import { ErrorNotice } from '@/components/error-notice';
import type { ComponentProps } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { canSkip, describeSkipsLeft } from '../domain/usage-limits';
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
        case 'choosing': return <RecipeChoice state={state} onAccept={onAccept} onSkip={onSkip} onEditPreferences={onEditPreferences} />;
    }
}

type RecipeChoiceProps = Pick<RecipeSelectionProps, 'onAccept' | 'onSkip' | 'onEditPreferences'> & {
    state: Extract<RecipeSelectionState, { kind: 'choosing' }>;
};

function RecipeChoice({ state: { plan, recipe, error }, onAccept, onSkip, onEditPreferences }: RecipeChoiceProps) {
    const isSkippable = canSkip(plan);
    const skipsLeft = describeSkipsLeft(plan);
    return (
        <>
            <View className="flex-col items-center justify-center">
                <SwipeableCard key={recipe.recipe_id} onAccept={onAccept} onSkip={onSkip} canSkip={isSkippable}>
                    <CandidatePreview recipe={recipe} />
                </SwipeableCard>
                <SwipeHint canSkip={isSkippable} />
                <CandidateActions onAccept={onAccept} onSkip={onSkip} canSkip={isSkippable} />
                {skipsLeft && <Text className="text-sm text-center text-studio-muted mt-4">{skipsLeft}</Text>}
                <TouchableOpacity accessibilityRole="button" onPress={onEditPreferences} className="mt-4 px-4 py-3">
                    <Text className="text-sm font-semibold text-studio-primary">Edit food preferences</Text>
                </TouchableOpacity>
            </View>
            {error && (
                <SelectionError
                    error={error}
                    hint={isSkippable
                        ? 'Your recipe is still here. You can try accepting or rejecting it again.'
                        : 'Your recipe is still here. You can still accept it.'}
                />
            )}
        </>
    );
}

/** Hidden from screen readers, which use these gestures for themselves; the buttons do the same. */
function SwipeHint({ canSkip: isSkippable }: { canSkip: boolean }) {
    return (
        <View aria-hidden className="self-stretch flex-row justify-between px-1 mt-4">
            <Text className="text-caption text-studio-muted">{isSkippable ? '← Swipe left to skip' : ''}</Text>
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
