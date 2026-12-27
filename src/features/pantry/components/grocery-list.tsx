import { ListGroup } from '@/components/design/list-group';
import { Text, View } from 'react-native';
import type { GroceryItem } from '../domain/grocery-quantity';
import { GroceryRow } from './grocery-row';

export function GroceryList({ items }: { items: GroceryItem[] }) {
    if (items.length === 0) return <Text className="text-supporting text-studio-muted py-6">Your grocery list is empty.</Text>;
    return (
        <View className="gap-3">
            <ListGroup>{items.map((item, index) => <GroceryRow key={index} item={item} />)}</ListGroup>
            <Text className="text-caption text-studio-muted">Whole-item estimates are rounded up for shopping. Sizes vary; use the recipe totals when cooking.</Text>
        </View>
    );
}
