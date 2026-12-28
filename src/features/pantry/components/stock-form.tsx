import { WeekStrip } from '@/components/design/week-strip';
import { addDays, DAYS_IN_WEEK, describeDay, weekFrom, type CalendarDay } from '@/src/lib/calendar-day';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import { parseAmount } from '../domain/food-at-home';
import type { Stock } from '../hooks/use-stock';
import type { StockEntry } from '../types';

type StockFormProps = {
    food: Pick<StockEntry, 'name' | 'unit' | 'bought_for'>;
    question: string;
    hint: string;
    initialAmount: string;
    stock: Stock;
    onDone: () => void;
};

/** Asks how much of a food is at home and, if the user knows, until when it is good. */
export function StockForm({ food, question, hint, initialAmount, stock, onDone }: StockFormProps) {
    const { today, isSaving, save } = stock;
    // Kept for a second try, so that a lost reply cannot add the food twice.
    const [id] = useState(() => randomUUID());
    const [amount, setAmount] = useState(initialAmount);
    const [useBy, setUseBy] = useState<CalendarDay | null>(null);
    const quantity = parseAmount(amount);
    const canSave = quantity !== null && !isSaving;

    async function submit() {
        if (quantity !== null && await save({ ...food, id, quantity, use_by: useBy })) onDone();
    }

    return (
        <View className="gap-3 rounded-group border border-studio-border p-4">
            <Text className="text-label font-semibold text-studio-main">{question}</Text>
            <View className="flex-row items-center gap-3">
                <TextInput accessibilityLabel={question} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" editable={!isSaving}
                    className="flex-1 min-h-[48px] rounded-control border border-studio-inputBorder px-4 text-body text-studio-main" />
                <Text className="text-label text-studio-muted">{food.unit === 'count' ? 'pcs' : food.unit}</Text>
            </View>
            <Text className="text-caption text-studio-muted">{hint}</Text>
            <Text className="text-label font-semibold text-studio-main">Use by (optional)</Text>
            {[today, addDays(today, DAYS_IN_WEEK)].map(firstDay => (
                <WeekStrip key={firstDay} days={weekFrom(firstDay)} selectedDays={useBy ? [useBy] : []}
                    onPress={day => setUseBy(chosen => chosen === day ? null : day)} isDisabled={() => isSaving} />
            ))}
            <Text accessibilityLiveRegion="polite" className="text-supporting text-studio-muted">{useBy ? describeDay(useBy) : 'No date'}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityState={{ disabled: !canSave, busy: isSaving }} disabled={!canSave} onPress={submit}
                className={`min-h-[52px] items-center justify-center rounded-button bg-studio-primary ${canSave ? '' : 'opacity-50'}`}>
                <Text className="text-label font-semibold text-studio-card">{isSaving ? 'Saving…' : 'Save'}</Text>
            </TouchableOpacity>
        </View>
    );
}
