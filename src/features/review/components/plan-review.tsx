import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import colors from '@/constants/studio-colors.json';
import { isPlanComplete } from '@/src/features/plan';
import { formatDay, type CalendarDay } from '@/src/lib/calendar-day';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { cookingSchedule, describePlan, nameWeek } from '../domain/describe-plan';
import { describeGroceries, summariseGroceries } from '../domain/summarise-groceries';
import type { PlanReviewState } from '../hooks/use-plan-review';
import { ReviewRecipes } from './review-recipes';

type PlanReviewProps = {
    review: Extract<PlanReviewState, { kind: 'ready' }>;
    today: CalendarDay;
    onOpenRecipe: (recipeId: string) => void;
    onChangeRecipe: (recipeId: string) => void;
    onUndo: () => void;
    onUnlock: () => void;
};

/** A plan with all its recipes: to check before locking it, or to look at again. */
export function PlanReview({ review, today, onOpenRecipe, onChangeRecipe, onUndo, onUnlock }: PlanReviewProps) {
    const { plan, recipes, meals, running } = review;
    const isLocked = isPlanComplete(plan);
    // A plan that still needs a recipe opens here from an old link.
    const canChange = plan.status === 'IN_REVIEW';
    const isBusy = running !== undefined;
    return (
        <View className="gap-4">
            <View className="gap-1">
                <Text accessibilityRole="header" className="text-large-title font-bold text-studio-main">
                    {isLocked ? nameWeek(meals, today) : 'Review your prep'}
                </Text>
                <Text className="text-supporting text-studio-muted">{describePlan(plan, recipes, meals)}</Text>
            </View>
            {isLocked && <LockedNote />}
            <ReviewRecipes recipes={recipes} onOpenRecipe={onOpenRecipe} onChangeRecipe={canChange ? onChangeRecipe : undefined} disabled={isBusy} />
            {canChange && plan.undoable_recipe_id && (
                <TextButton icon="arrow-undo-outline" label="Undo last recipe" disabled={isBusy} onPress={onUndo} />
            )}
            {meals.length > 0 && (
                <>
                    <SectionTitle text="Cooking schedule" />
                    <ListGroup>
                        {cookingSchedule(recipes, meals).map(({ day, recipeNames }) => (
                            <ListRow key={day} icon="calendar-outline" title={formatDay(day, { weekday: 'short', month: 'short', day: 'numeric' })}
                                description={recipeNames.join(', ')} />
                        ))}
                    </ListGroup>
                </>
            )}
            <SectionTitle text="Before you shop" />
            <View className="rounded-group bg-studio-soft px-4 py-3.5">
                <Text className="text-body text-studio-primary">{describeGroceries(summariseGroceries(recipes))}</Text>
            </View>
            {isLocked && <TextButton icon="lock-open-outline" label="Unlock to make changes" disabled={isBusy} onPress={onUnlock} />}
        </View>
    );
}

function LockedNote() {
    return (
        <View className="flex-row items-center gap-2">
            <Ionicons name="lock-closed" size={16} color={colors.primary} />
            <Text className="text-supporting font-semibold text-studio-primary">Locked</Text>
        </View>
    );
}

function SectionTitle({ text }: { text: string }) {
    return <Text accessibilityRole="header" className="text-section font-bold text-studio-main mt-2">{text}</Text>;
}

type TextButtonProps = { icon: ComponentProps<typeof Ionicons>['name']; label: string; disabled: boolean; onPress: () => void };

function TextButton({ icon, label, disabled, onPress }: TextButtonProps) {
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
            className="self-start flex-row items-center gap-2 min-h-[44px]">
            <Ionicons name={icon} size={20} color={colors.link} />
            <Text className="text-label font-semibold text-studio-link">{label}</Text>
        </TouchableOpacity>
    );
}
