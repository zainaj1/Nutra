import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

type CandidateActionsProps = { onAccept: () => void; onSkip: () => void; canSkip: boolean };

export function CandidateActions({ onAccept, onSkip, canSkip }: CandidateActionsProps) {
    return (
        <View className="flex-row gap-8 mt-6">
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Accept recipe"
                activeOpacity={0.75}
                onPress={onAccept}
                className="bg-studio-primary w-20 h-20 rounded-full items-center justify-center shadow-sm"
            >
                <Ionicons name="checkmark" size={28} color="white" />
                <Text className="text-white text-xs font-semibold">Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Reject recipe"
                activeOpacity={0.75}
                accessibilityState={{ disabled: !canSkip }}
                disabled={!canSkip}
                onPress={onSkip}
                className={`bg-white border border-studio-border w-20 h-20 rounded-full items-center justify-center shadow-sm ${canSkip ? '' : 'opacity-40'}`}
            >
                <Ionicons name="close" size={28} color={colors.primary} />
                <Text className="text-studio-muted text-xs font-semibold">Skip</Text>
            </TouchableOpacity>
        </View>
    );
}
