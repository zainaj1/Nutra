import { ListGroup } from '@/components/design/list-group';
import { Text, TouchableOpacity, View } from 'react-native';
import { formatAmount, withCalories } from '../domain/daily-totals';
import { useLogActions } from '../hooks/use-log-actions';
import type { MealLog } from '../types';

/** The meals logged on one day. They can be undone here even after their plan is gone. */
export function LoggedMeals({ logs }: { logs: MealLog[] }) {
    const { isSaving, error, undo } = useLogActions();
    return (
        <View className="gap-3">
            {error && <Text accessibilityRole="alert" className="text-supporting text-studio-error">{error}</Text>}
            {logs.length === 0 ? <Text className="text-supporting text-studio-muted">No meals logged on this day.</Text> : (
                <ListGroup>
                    {logs.map(log => (
                        <View key={`${log.generation_id}-${log.occurrence_id}`} className="flex-row items-center gap-3 pl-4 pr-2 min-h-[58px] py-2">
                            <View className="flex-1 gap-0.5">
                                <Text className="text-label font-semibold text-studio-main">{log.recipe_name}</Text>
                                <Text className="text-supporting text-studio-muted">
                                    {`${capitalise(log.meal)} · ${formatAmount(withCalories(log.nutrition).calories)} kcal`}
                                </Text>
                            </View>
                            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Undo ${log.recipe_name}`} disabled={isSaving}
                                accessibilityState={{ disabled: isSaving }} onPress={() => undo(log)}
                                className="min-h-[44px] px-3 items-center justify-center">
                                <Text className="text-label font-semibold text-studio-link">Undo</Text>
                            </TouchableOpacity>
                        </View>
                    ))}
                </ListGroup>
            )}
        </View>
    );
}

const capitalise = (word: string) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`;
