import colors from '@/constants/studio-colors.json';
import type { Macros } from '@/src/features/plan';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { formatNumber } from '../domain/format-recipe';

export function NutritionRow({ macros }: { macros: Macros }) {
    const items = [
        { label: 'kcal', value: macros.calories == null ? '—' : formatNumber(macros.calories), icon: 'flame-outline' as const, color: '#d95b1e' },
        { label: 'protein', value: `${formatNumber(macros.protein)}g`, icon: 'fish-outline' as const, color: colors.primary },
        { label: 'carbs', value: `${formatNumber(macros.carbohydrates)}g`, icon: 'leaf-outline' as const, color: '#7b9a4a' },
        { label: 'fat', value: `${formatNumber(macros.fat)}g`, icon: 'water-outline' as const, color: '#bd7b09' },
    ];
    return (
        <View style={styles.nutrition}>
            {items.map(item => (
                <View key={item.label} style={styles.macro}>
                    <Ionicons name={item.icon} size={21} color={item.color} />
                    <Text style={[styles.macroValue, { color: item.color }]}>{item.value}</Text>
                    <Text style={styles.muted}>{item.label}</Text>
                </View>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    nutrition: { flexDirection: 'row', paddingVertical: 20, paddingHorizontal: 8 },
    macro: { flex: 1, alignItems: 'center', gap: 6 },
    macroValue: { fontSize: 18, fontWeight: '800' },
    muted: { color: colors.textSubtle, fontSize: 12 },
});
