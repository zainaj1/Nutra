import { ErrorNotice } from '@/components/error-notice';
import { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { describeToBuyAmount } from '../domain/describe-groceries';
import { stockOf } from '../domain/food-at-home';
import type { Stock } from '../hooks/use-stock';
import type { GroceryItem } from '../types';
import { StockForm } from './stock-form';
import { StockError, StockRows } from './stock-rows';

type FoodAtHomeProps = { planId: string; item: GroceryItem; stock: Stock; startsAdding: boolean };

/** What the user has at home of one grocery, and a way to add some. */
export function FoodAtHome({ planId, item, stock, startsAdding }: FoodAtHomeProps) {
    const [isAdding, setIsAdding] = useState(startsAdding);
    const foods = stockOf(item, stock.items);
    // The first entry of a bought item describes the purchase. Later ones are other food.
    const isPurchase = item.purchased && !foods.some(food => food.bought_for?.item_id === item.id && food.bought_for.plan_id === planId);
    const form = isPurchase ? {
        question: 'How much did you buy?', initialAmount: describeToBuyAmount(item),
        hint: 'Your plan uses what it needs. Anything extra shortens your next lists.',
    } : {
        question: 'How much do you have?', initialAmount: '', hint: 'Your list then only asks for the rest.',
    };
    return (
        <View className="gap-3">
            <Text accessibilityRole="header" className="text-section font-bold text-studio-main">At home</Text>
            <StockError stock={stock} />
            {stock.isUnavailable && (
                <ErrorNotice title="Food at home unavailable" message="Could not load your food at home." action={{ label: 'Retry', onPress: stock.refresh }} />
            )}
            {foods.length > 0 && <StockRows foods={foods} stock={stock} />}
            {isAdding ? (
                <StockForm stock={stock} {...form} onDone={() => setIsAdding(false)}
                    food={{ name: item.name, unit: item.unit, bought_for: isPurchase ? { plan_id: planId, item_id: item.id } : null }} />
            ) : (
                <TouchableOpacity accessibilityRole="button" onPress={() => { stock.clearError(); setIsAdding(true); }}
                    className="min-h-[44px] justify-center self-start">
                    <Text className="text-label font-semibold text-studio-link">{isPurchase ? 'Add a date or extra food' : 'Add food at home'}</Text>
                </TouchableOpacity>
            )}
        </View>
    );
}
