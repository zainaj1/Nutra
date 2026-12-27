import { ErrorNotice } from '@/components/error-notice';
import { ListGroup } from '@/components/design/list-group';
import { SegmentedControl } from '@/components/design/segmented-control';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { countToBuy } from '../domain/describe-groceries';
import { filterGroceries, groupByAisle, type GroceryFilter } from '../domain/group-by-aisle';
import type { usePurchases } from '../hooks/use-purchases';
import { GroceryItemSheet } from './grocery-item-sheet';
import { GroceryProgress } from './grocery-progress';
import { GroceryRow } from './grocery-row';

const FILTERS: { value: GroceryFilter; label: string }[] = [
    { value: 'all', label: 'All' }, { value: 'to-buy', label: 'To buy' }, { value: 'bought', label: 'Bought' },
];
const EMPTY_FILTER_TEXT: Record<GroceryFilter, string> = {
    all: 'Your grocery list is empty.', 'to-buy': 'Everything is bought.', bought: 'Nothing bought yet.',
};

type GroceryListProps = {
    planId: string;
    purchases: ReturnType<typeof usePurchases>;
    /** Set when the list could not be loaded again, and may miss changes. */
    isOutdated?: boolean;
    onRefresh: () => void;
    onOpenRecipe: (recipeId: string) => void;
};

export function GroceryList({ planId, purchases, isOutdated, onRefresh, onOpenRecipe }: GroceryListProps) {
    const [filter, setFilter] = useState<GroceryFilter>('all');
    const [openItemId, setOpenItemId] = useState<string>();
    const { items, failedItems, toggle, retryFailed } = purchases;
    if (items.length === 0) return <Text className="text-supporting text-studio-muted py-6">{EMPTY_FILTER_TEXT.all}</Text>;

    const groups = groupByAisle(filterGroceries(items, filter));
    const openItem = items.find(item => item.id === openItemId);
    return (
        <View className="gap-4">
            <GroceryProgress total={items.length} toBuy={countToBuy(items)} />
            {failedItems.length > 0 && (
                <ErrorNotice title="Not saved" message={`Could not save your change to ${describeNames(failedItems)}. Check your connection.`}
                    action={{ label: 'Try again', onPress: retryFailed }} />
            )}
            {isOutdated && (
                <ErrorNotice title="Could not refresh" message="This list may be out of date." action={{ label: 'Refresh', onPress: onRefresh }} />
            )}
            <SegmentedControl options={FILTERS} selected={filter} onSelect={setFilter} />
            {groups.length === 0 && <Text className="text-supporting text-studio-muted py-6 text-center">{EMPTY_FILTER_TEXT[filter]}</Text>}
            {groups.map(group => (
                <View key={group.title} className="gap-3">
                    <View className="flex-row items-center justify-between">
                        <Text accessibilityRole="header" className="text-section font-bold text-studio-main">{group.title}</Text>
                        <Text accessibilityLabel={`${group.items.length} ${group.items.length === 1 ? 'item' : 'items'}`}
                            className="text-supporting text-studio-muted">{group.items.length}</Text>
                    </View>
                    <ListGroup>
                        {group.items.map(item => <GroceryRow key={item.id} item={item} onToggle={() => toggle(item)} onOpen={() => setOpenItemId(item.id)} />)}
                    </ListGroup>
                </View>
            ))}
            <Text className="text-caption text-studio-muted">Whole-item estimates are rounded up for shopping. Sizes vary; use the recipe totals when cooking.</Text>
            {openItem && (
                <GroceryItemSheet planId={planId} item={openItem} onClose={() => setOpenItemId(undefined)}
                    onOpenRecipe={recipeId => { setOpenItemId(undefined); onOpenRecipe(recipeId); }} />
            )}
        </View>
    );
}

function describeNames(items: { name: string }[]): string {
    return items.length === 1 ? items[0].name : `${items.length} items`;
}
