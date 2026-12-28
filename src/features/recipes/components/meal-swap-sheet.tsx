import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import { Sheet } from '@/components/design/sheet';
import { useState } from 'react';
import { Text, View } from 'react-native';
import type { PlanChangePreview, TradeChange } from '../api/plan-changes-api';
import type { PlannedMeal } from '../domain/dated-week';
import { describeDayMeal, describeDayTotals, describeTrade } from '../domain/describe-plan-change';
import { usePlanChange } from '../hooks/use-plan-change';
import { useTradedMeals } from '../hooks/use-traded-meals';
import { ChangeNotes, PlanChangeSheet } from './plan-change-sheet';
import { RecipeImage } from './recipe-image';

type MealSwapSheetProps = { planId: string; meal: PlannedMeal; options: PlannedMeal[]; onClose: () => void };

/** Lets two meals change places: first the choice of the other meal, then what changes. */
export function MealSwapSheet({ planId, meal, options, onClose }: MealSwapSheetProps) {
    const [change, setChange] = useState<TradeChange | null>(null);
    const { showTraded, reload } = useTradedMeals(planId);
    const progress = usePlanChange({
        planId, change,
        onChanged: () => {
            if (change) showTraded(change.first, change.second);
            onClose();
        },
        onOutdated: () => {
            reload();
            // The trade may have been saved, and confirming it again would undo it. The user chooses again instead.
            setChange(null);
        },
    });

    if (change) {
        return (
            <PlanChangeSheet title="Swap meals" confirmLabel="Swap meals" progress={progress} onClose={onClose}
                renderPreview={preview => <TradePreview preview={preview} />} />
        );
    }
    const { occurrence, recipe } = meal;
    return (
        <Sheet visible title={`Swap ${recipe.name}`} onClose={onClose}>
            {progress.saveError && (
                <Text accessibilityRole="alert" className="mb-4 text-supporting text-studio-error">{progress.saveError}</Text>
            )}
            <Text className="mb-4 text-supporting text-studio-muted">
                {options.length > 0
                    ? `Choose a meal to change places with ${describeDayMeal(occurrence)}. Only meals from the same cooking day can.`
                    : 'No other meal can change places with this one now.'}
            </Text>
            <ListGroup>
                {options.map(option => (
                    <ListRow key={option.occurrence.occurrence_id} title={option.recipe.name} description={describeDayMeal(option.occurrence)}
                        leading={<RecipeImage recipe={option.recipe} />} showChevron
                        accessibilityLabel={`Swap with ${describeDayMeal(option.occurrence)}: ${option.recipe.name}`}
                        onPress={() => setChange({ kind: 'trade', first: occurrence.occurrence_id, second: option.occurrence.occurrence_id })} />
                ))}
            </ListGroup>
        </Sheet>
    );
}

function TradePreview({ preview }: { preview: PlanChangePreview }) {
    return (
        <View className="gap-5">
            <ListGroup>
                {preview.meals.map(meal => (
                    <ListRow key={meal.occurrence_id} title={meal.name_after} description={`${describeDayMeal(meal)}\nInstead of ${meal.name_before}`} />
                ))}
            </ListGroup>
            <View>
                <Text accessibilityRole="header" className="text-section font-bold text-studio-main">Planned each day</Text>
                {preview.days.map(day => {
                    const { name, totals } = describeDayTotals(day);
                    return (
                        <View key={day.day} className="flex-row justify-between gap-3 border-b border-studio-border py-3">
                            <Text className="flex-1 text-label font-semibold text-studio-main">{name}</Text>
                            <Text className="flex-shrink text-right text-supporting text-studio-main">{totals}</Text>
                        </View>
                    );
                })}
                <ChangeNotes notes={describeTrade(preview)} />
            </View>
        </View>
    );
}
