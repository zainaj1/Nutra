import { ListGroup } from '@/components/design/list-group';
import { Text, TouchableOpacity, View } from 'react-native';
import { describeAmount, describeFreshness, isPastDate } from '../domain/food-at-home';
import type { Stock } from '../hooks/use-stock';
import type { StockItem } from '../types';

/** Food at home, each with a button for when it is used up or thrown away. */
export function StockRows({ foods, stock }: { foods: StockItem[]; stock: Stock }) {
    const { today, isSaving, remove } = stock;
    return (
        <ListGroup>
            {foods.map(food => (
                <View key={food.id} className="flex-row items-center gap-3 pl-4 pr-2 min-h-[58px] py-2">
                    <View className="flex-1 gap-0.5">
                        <Text className="text-label font-semibold text-studio-main">{food.name}</Text>
                        <Text className={`text-supporting ${isPastDate(food, today) ? 'text-studio-warningText' : 'text-studio-muted'}`}>
                            {`${describeAmount(food.remaining, food.unit)} · ${describeFreshness(food, today)}`}
                        </Text>
                    </View>
                    <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Remove ${food.name} from home`} disabled={isSaving}
                        accessibilityState={{ disabled: isSaving }} onPress={() => remove(food.id)}
                        className="min-h-[44px] px-3 items-center justify-center">
                        <Text className="text-label font-semibold text-studio-link">Remove</Text>
                    </TouchableOpacity>
                </View>
            ))}
        </ListGroup>
    );
}

export function StockError({ stock }: { stock: Stock }) {
    if (!stock.error) return null;
    return <Text accessibilityRole="alert" className="text-supporting text-studio-error">{stock.error}</Text>;
}
