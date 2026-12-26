import { ErrorNotice } from '@/components/error-notice';
import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import type { RecipeSelectionState } from '../hooks/use-recipe-selection';
import { CandidateActions } from './candidate-actions';
import { CandidatePreview } from './candidate-preview';
import { SelectionStatus } from './selection-status';

type RecipeSelectionProps = {
    state: RecipeSelectionState;
    onAccept: () => void;
    onSkip: () => void;
    onRetry: () => void;
};

/** Show the view that matches the state of recipe selection. */
export function RecipeSelection({ state, onAccept, onSkip, onRetry }: RecipeSelectionProps) {
    switch (state.kind) {
        case 'loading': return <SelectionStatus title="Loading your recipes..." isBusy />;
        case 'updating': return <SelectionStatus title="Preparing your next recipe..." isBusy />;
        case 'complete': return <SelectionStatus title="All recipes accepted!" />;
        case 'failed': return <Unavailable error={state.error} />;
        case 'needs-recipe': return <Unavailable error={state.error} action={{ label: 'Try again', onPress: onRetry }} />;
        case 'needs-refresh': return <Unavailable error={state.error} action={{ label: 'Refresh plan', onPress: onRetry }} />;
        case 'choosing': return (
            <>
                <View className="flex-col items-center justify-center">
                    <CandidatePreview key={state.recipe.recipe_id} recipe={state.recipe} />
                    <Text className="text-xs text-studio-muted mt-5">Keep what you love. We’ll find another for the rest.</Text>
                    <CandidateActions onAccept={onAccept} onSkip={onSkip} />
                </View>
                {state.error && (
                    <SelectionError error={state.error} hint="Your recipe is still here. You can try accepting or rejecting it again." />
                )}
            </>
        );
    }
}

type SelectionErrorProps = { error: string } & Pick<ComponentProps<typeof ErrorNotice>, 'action' | 'hint'>;

function Unavailable({ error, action }: SelectionErrorProps) {
    return (
        <>
            <SelectionStatus title="Recipe unavailable." />
            <SelectionError error={error} action={action} />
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
