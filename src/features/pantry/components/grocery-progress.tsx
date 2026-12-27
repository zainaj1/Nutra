import { Text, View } from 'react-native';

/** `total` leaves out food that is at home already. */
export function GroceryProgress({ total, toBuy }: { total: number; toBuy: number }) {
    const bought = total - toBuy;
    return (
        <View accessible accessibilityLabel={`${toBuy} to buy, ${bought} of ${total} bought`}
            className="rounded-group border border-studio-border bg-studio-card p-4 gap-3">
            <View className="flex-row items-center justify-between gap-3">
                <Text className="text-headline font-bold text-studio-main">{toBuy} to buy</Text>
                <Text className="text-supporting text-studio-muted">{bought} of {total} bought</Text>
            </View>
            <View className="h-2 rounded-full bg-studio-track overflow-hidden">
                <View className="h-2 rounded-full bg-studio-link" style={{ width: `${(total === 0 ? 1 : bought / total) * 100}%` }} />
            </View>
        </View>
    );
}
