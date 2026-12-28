import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity } from 'react-native';

/** Fills the space it is given, so it can stand beside another button. */
export function CookingButton({ label, onPress }: { label: string; onPress: () => void }) {
    return (
        <TouchableOpacity accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
            className="flex-1 flex-row items-center justify-center gap-2 min-h-[52px] px-2 rounded-button bg-studio-primary">
            <Ionicons name="book-outline" size={20} color={colors.card} />
            <Text className="flex-shrink text-label font-semibold text-studio-card">{label}</Text>
        </TouchableOpacity>
    );
}
