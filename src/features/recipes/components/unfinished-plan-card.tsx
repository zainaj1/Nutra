import { Text, TouchableOpacity, View } from 'react-native';

type UnfinishedPlanCardProps = { onContinue: () => void; onStartNew: () => void };

/** Shown on Home when the user left before choosing all their recipes. */
export function UnfinishedPlanCard({ onContinue, onStartNew }: UnfinishedPlanCardProps) {
    return (
        <View className="rounded-2xl border border-studio-border bg-studio-card p-5">
            <Text accessibilityRole="header" className="text-xl font-bold text-studio-main mb-2">Finish choosing your recipes</Text>
            <Text className="text-sm leading-6 text-studio-muted">
                Your choices so far are saved. Your plan starts when you’ve chosen every recipe.
            </Text>
            <TouchableOpacity accessibilityRole="button" className="mt-5 items-center rounded-2xl bg-studio-primary px-6 py-4" onPress={onContinue}>
                <Text className="font-semibold text-white">Continue choosing</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" className="mt-2 items-center px-6 py-4" onPress={onStartNew}>
                <Text className="font-semibold text-studio-primary">Start a new plan instead</Text>
            </TouchableOpacity>
        </View>
    );
}
