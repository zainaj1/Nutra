import colors from '@/constants/studio-colors.json';
import type { CalendarDay } from '@/src/lib/calendar-day';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { describeItem, isCovered } from '../domain/describe-groceries';
import { describeFreshness } from '../domain/food-at-home';
import type { GroceryItem, StockItem } from '../types';

type GroceryRowProps = {
    item: GroceryItem;
    /** Food at home of this kind that needs using soon. */
    urgentFood?: StockItem;
    today: CalendarDay;
    onToggle: () => void;
    onOpen: () => void;
    /** Set while the row offers to add a date to what was just bought. */
    onAddDate?: () => void;
};

/** One grocery. The circle ticks it, and the rest of the row opens its details. */
export function GroceryRow({ item, urgentFood, today, onToggle, onOpen, onAddDate }: GroceryRowProps) {
    const { name, purchased } = item;
    const offersDate = purchased && onAddDate !== undefined;
    return (
        <View className="flex-row items-center">
            <GroceryMark item={item} onToggle={onToggle} />
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Details of ${name}`} onPress={onOpen}
                className="flex-1 flex-row items-center gap-3 pr-4 py-3.5">
                <View className="flex-1 gap-0.5">
                    <Text className={`text-label font-semibold ${purchased ? 'text-studio-muted line-through' : 'text-studio-main'}`}>{name}</Text>
                    <Text className="text-supporting text-studio-muted">{describeItem(item)}</Text>
                    {urgentFood && (
                        <View className="flex-row items-center gap-1.5">
                            <Ionicons name="time-outline" size={16} color={colors.warningText} />
                            <Text className="text-supporting font-semibold text-studio-warningText">At home · {describeFreshness(urgentFood, today)}</Text>
                        </View>
                    )}
                </View>
                {!offersDate && <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />}
            </TouchableOpacity>
            {offersDate && (
                <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Add a date for ${name}`} onPress={onAddDate}
                    className="min-h-[44px] pr-4 justify-center">
                    <Text className="text-supporting font-semibold text-studio-link">Add date</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}

function GroceryMark({ item, onToggle }: Pick<GroceryRowProps, 'item' | 'onToggle'>) {
    // There is nothing to buy, so nothing to tick.
    if (isCovered(item)) {
        return (
            <View accessible accessibilityLabel={`${item.name}, ${describeItem(item)}`} className="self-stretch justify-center pl-4 pr-3 min-h-[58px]">
                <Ionicons name="home-outline" size={24} color={colors.link} />
            </View>
        );
    }
    return (
        <TouchableOpacity accessibilityRole="checkbox" accessibilityLabel={`${item.name}, ${describeItem(item)}`}
            accessibilityState={{ checked: item.purchased }} onPress={onToggle} className="self-stretch justify-center pl-4 pr-3 min-h-[58px]">
            <View className={`w-6 h-6 rounded-full border items-center justify-center ${
                item.purchased ? 'bg-studio-link border-studio-link' : 'border-studio-muted'}`}>
                {item.purchased && <Ionicons name="checkmark" size={16} color={colors.card} />}
            </View>
        </TouchableOpacity>
    );
}
