import type { Macros } from '@/src/features/plan';
import { Text, View } from 'react-native';
import { formatNumber } from '../domain/format-recipe';

export function NutritionRow({ macros }: { macros: Macros }) {
    const items = [
        { label: 'Calories', value: macros.calories == null ? '—' : formatNumber(macros.calories) },
        { label: 'Protein', value: `${formatNumber(macros.protein)}g` },
        { label: 'Carbs', value: `${formatNumber(macros.carbohydrates)}g` },
        { label: 'Fat', value: `${formatNumber(macros.fat)}g` },
    ];
    return (
        <View className="flex-row">
            {items.map((item, index) => (
                <View key={item.label} className={`flex-1 items-center gap-1 py-1 ${index > 0 ? 'border-l border-studio-border' : ''}`}>
                    <Text className="text-headline font-semibold text-studio-main">{item.value}</Text>
                    <Text className="text-caption text-studio-muted">{item.label}</Text>
                </View>
            ))}
        </View>
    );
}
