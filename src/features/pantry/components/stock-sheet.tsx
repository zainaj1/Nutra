import { Sheet } from '@/components/design/sheet';
import { Text, View } from 'react-native';
import type { Stock } from '../hooks/use-stock';
import { StockError, StockRows } from './stock-rows';

/** All food at home, including food that no recipe of this plan uses. */
export function StockSheet({ stock, onClose }: { stock: Stock; onClose: () => void }) {
    return (
        <Sheet visible title="Food at home" onClose={onClose}>
            <View className="gap-4">
                <Text className="text-supporting text-studio-muted">
                    Your lists leave out what you have here. Remove food that you used for something else or threw away.
                </Text>
                <StockError stock={stock} />
                {stock.items.length > 0
                    ? <StockRows foods={stock.items} stock={stock} />
                    : <Text className="text-supporting text-studio-muted">Nothing here. Open a grocery to add some.</Text>}
            </View>
        </Sheet>
    );
}
