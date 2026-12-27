import { ErrorNotice } from '@/components/error-notice';
import { CountStepper } from '@/components/design/count-stepper';
import { Sheet } from '@/components/design/sheet';
import colors from '@/constants/studio-colors.json';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import type { PlanChangePreview } from '../api/plan-changes-api';
import { describePortions, describeQuantityChange, describeShortages } from '../domain/describe-servings-change';
import { SERVINGS_LIMITS, useServingsChange } from '../hooks/use-servings-change';
import type { Recipe } from '../types';

type ServingsSheetProps = {
    planId: string;
    recipe: Recipe;
    onChanged: (recipes: Recipe[]) => void;
    onOutdated: () => void;
    onClose: () => void;
};

/** Changes how many servings of a recipe to cook, after showing what that does to the grocery list. */
export function ServingsSheet({ planId, recipe, onChanged, onOutdated, onClose }: ServingsSheetProps) {
    const change = useServingsChange({
        planId, recipe, onOutdated,
        onChanged: recipes => { onChanged(recipes); onClose(); },
    });
    const { servings, state, isSaving, saveError } = change;
    const canConfirm = state.kind === 'ready' && !isSaving;
    return (
        <Sheet visible title="Edit servings" onClose={onClose} closeDisabled={isSaving}>
            <CountStepper title="Servings to cook" description={`${recipe.name} now makes ${recipe.serving_size}.`} unit="servings"
                count={servings} limits={SERVINGS_LIMITS} onAdd={change.add} onRemove={change.remove} />
            {saveError && <Text accessibilityRole="alert" className="mb-4 text-supporting text-studio-error">{saveError}</Text>}
            {state.kind === 'unchanged' && (
                <Text className="text-supporting text-studio-muted">Choose another number to see what changes. Nothing is saved until you confirm.</Text>
            )}
            {state.kind === 'loading' && <ActivityIndicator accessibilityLabel="Working out the change" color={colors.primary} />}
            {state.kind === 'error' && (
                <ErrorNotice title="Preview unavailable" message={state.message} action={{ label: 'Retry', onPress: change.retry }} />
            )}
            {state.kind === 'ready' && <ServingsPreview preview={state.preview} />}
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: !canConfirm, busy: isSaving }} disabled={!canConfirm}
                onPress={change.confirm}
                className={`mt-5 min-h-[52px] items-center justify-center rounded-button bg-studio-primary ${canConfirm ? '' : 'opacity-50'}`}>
                <Text className="text-label font-semibold text-studio-card">{isSaving ? 'Updating…' : 'Update servings'}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: isSaving }} disabled={isSaving} onPress={onClose}
                className="mt-2 min-h-[44px] items-center justify-center">
                <Text className="text-label font-semibold text-studio-link">Cancel</Text>
            </TouchableOpacity>
        </Sheet>
    );
}

function ServingsPreview({ preview }: { preview: PlanChangePreview }) {
    const [recipe] = preview.recipes;
    const shortages = describeShortages(preview);
    return (
        <View>
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main">Grocery list</Text>
            {preview.groceries.map(item => (
                <View key={item.id} className="flex-row justify-between gap-3 border-b border-studio-border py-3">
                    <Text className="flex-1 text-label font-semibold text-studio-main">{item.name}</Text>
                    <Text className="flex-shrink text-supporting text-studio-main">{describeQuantityChange(item)}</Text>
                </View>
            ))}
            <View accessibilityLiveRegion="polite" className="mt-4 rounded-button bg-studio-soft p-4 gap-2">
                {recipe && (
                    <Text className="text-supporting text-studio-primary">{describePortions(recipe.servings_after, recipe.servings_needed)}</Text>
                )}
                {shortages && <Text className="text-supporting text-studio-primary">{shortages}</Text>}
                <Text className="text-supporting text-studio-primary">The nutrition of one serving stays the same.</Text>
            </View>
        </View>
    );
}
