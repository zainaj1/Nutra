import { Text, View } from 'react-native';
import type { GroceryItem } from '../domain/grocery-quantity';
import { GroceryRow } from './grocery-row';

export function GroceryList({ items }: { items: GroceryItem[] }) {
    return (
        <View className="bg-white rounded-3xl border border-studio-border p-5">
            {items.length === 0 ? <Text className="text-studio-muted py-6">Your grocery list is empty.</Text> : (
                <>
                    <Text className="text-sm text-studio-muted mb-2">Whole-item estimates are rounded up for shopping. Sizes vary; use the recipe totals when cooking.</Text>
                    {items.map((item, index) => <GroceryRow key={index} item={item} />)}
                </>
            )}
        </View>
    );
}
