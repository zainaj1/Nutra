import { ErrorNotice } from '@/components/error-notice';
import { ListGroup } from '@/components/design/list-group';
import { ListRow } from '@/components/design/list-row';
import { SegmentedControl } from '@/components/design/segmented-control';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { countToBuy, isCovered } from '../domain/describe-groceries';
import { filterGroceries, groupByAisle, type GroceryFilter } from '../domain/group-by-aisle';
import { findUseSoon, stockOf } from '../domain/food-at-home';
import type { usePurchases } from '../hooks/use-purchases';
import type { Stock } from '../hooks/use-stock';
import type { GroceryItem } from '../types';
import { GroceryItemSheet } from './grocery-item-sheet';
import { GroceryProgress } from './grocery-progress';
import { GroceryRow } from './grocery-row';
import { StockSheet } from './stock-sheet';

const FILTERS: { value: GroceryFilter; label: string }[] = [
    { value: 'all', label: 'All' }, { value: 'to-buy', label: 'To buy' }, { value: 'bought', label: 'Bought' },
];
const EMPTY_FILTER_TEXT: Record<GroceryFilter, string> = {
    all: 'Your grocery list is empty.', 'to-buy': 'Nothing left to buy.', bought: 'Nothing bought yet.',
};

type GroceryListProps = {
    planId: string;
    purchases: ReturnType<typeof usePurchases>;
    stock: Stock;
    /** Set when the list could not be loaded again, and may miss changes. */
    isOutdated?: boolean;
    onRefresh: () => void;
    onOpenRecipe: (recipeId: string) => void;
};

export function GroceryList({ planId, purchases, stock, isOutdated, onRefresh, onOpenRecipe }: GroceryListProps) {
    const [filter, setFilter] = useState<GroceryFilter>('all');
    const [openSheet, setOpenSheet] = useState<{ itemId: string; startsAdding: boolean }>();
    const [isStockOpen, setIsStockOpen] = useState(false);
    /** The item ticked last, which offers to add a date. */
    const [lastTickedId, setLastTickedId] = useState<string>();
    const { items, failedItems, toggle, retryFailed } = purchases;
    if (items.length === 0) return <Text className="text-supporting text-studio-muted py-6">{EMPTY_FILTER_TEXT.all}</Text>;

    const groups = groupByAisle(filterGroceries(items, filter));
    const openItem = items.find(item => item.id === openSheet?.itemId);
    const useSoon = findUseSoon(stock.items, stock.today);
    function tick(item: GroceryItem) {
        toggle(item);
        setLastTickedId(item.id);
    }
    return (
        <View className="gap-4">
            <GroceryProgress total={items.filter(item => !isCovered(item)).length} toBuy={countToBuy(items)} />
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
                        {group.items.map(item => (
                            <GroceryRow key={item.id} item={item} urgentFood={stockOf(item, useSoon)[0]} today={stock.today} onToggle={() => tick(item)}
                                onOpen={() => { stock.clearError(); setOpenSheet({ itemId: item.id, startsAdding: false }); }}
                                onAddDate={item.id === lastTickedId ? () => setOpenSheet({ itemId: item.id, startsAdding: true }) : undefined} />
                        ))}
                    </ListGroup>
                </View>
            ))}
            <Text className="text-caption text-studio-muted">Whole-item estimates are rounded up for shopping. Sizes vary; use the recipe totals when cooking.</Text>
            {stock.items.length > 0 && (
                <ListGroup>
                    <ListRow icon="home-outline" title="Food at home" showChevron onPress={() => { stock.clearError(); setIsStockOpen(true); }}
                        description={`${stock.items.length} ${stock.items.length === 1 ? 'entry' : 'entries'}`} />
                </ListGroup>
            )}
            {isStockOpen && <StockSheet stock={stock} onClose={() => setIsStockOpen(false)} />}
            {openSheet && openItem && (
                <GroceryItemSheet planId={planId} item={openItem} stock={stock} startsAdding={openSheet.startsAdding}
                    onClose={() => setOpenSheet(undefined)} onOpenRecipe={recipeId => { setOpenSheet(undefined); onOpenRecipe(recipeId); }} />
            )}
        </View>
    );
}

function describeNames(items: { name: string }[]): string {
    return items.length === 1 ? items[0].name : `${items.length} items`;
}
