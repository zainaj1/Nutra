import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';
import { describeItem } from '../domain/describe-groceries';
import type { GroceryItem } from '../types';

type GroceryRowProps = { item: GroceryItem; onToggle: () => void; onOpen: () => void };

/** One grocery. The circle ticks it, and the rest of the row opens its details. */
export function GroceryRow({ item, onToggle, onOpen }: GroceryRowProps) {
    const { name, purchased } = item;
    return (
        <View className="flex-row items-center">
            <TouchableOpacity accessibilityRole="checkbox" accessibilityLabel={`${name}, ${describeItem(item)}`}
                accessibilityState={{ checked: purchased }} onPress={onToggle} className="self-stretch justify-center pl-4 pr-3 min-h-[58px]">
                <View className={`w-6 h-6 rounded-full border items-center justify-center ${
                    purchased ? 'bg-studio-link border-studio-link' : 'border-studio-muted'}`}>
                    {purchased && <Ionicons name="checkmark" size={16} color={colors.card} />}
                </View>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Details of ${name}`} onPress={onOpen}
                className="flex-1 flex-row items-center gap-3 pr-4 py-3.5">
                <View className="flex-1 gap-0.5">
                    <Text className={`text-label font-semibold ${purchased ? 'text-studio-muted line-through' : 'text-studio-main'}`}>{name}</Text>
                    <Text className="text-supporting text-studio-muted">{describeItem(item)}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </TouchableOpacity>
        </View>
    );
}
