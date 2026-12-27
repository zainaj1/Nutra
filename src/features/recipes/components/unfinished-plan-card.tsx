import { Text, TouchableOpacity, View } from 'react-native';

type UnfinishedPlanCardProps = { /** Every recipe is chosen, but the plan is not locked. */ isInReview: boolean; onContinue: () => void; onStartNew: () => void };

const STILL_CHOOSING = {
    title: 'Finish choosing your recipes',
    message: 'Your choices so far are saved. Your plan starts when you’ve chosen every recipe and locked it.',
    action: 'Continue choosing',
};
const IN_REVIEW = {
    title: 'Your plan is ready to review',
    message: 'You’ve chosen every recipe. Lock your plan to see it here and get your grocery list.',
    action: 'Review your plan',
};

/** Shown on Home when the user left before finishing their plan. */
export function UnfinishedPlanCard({ isInReview, onContinue, onStartNew }: UnfinishedPlanCardProps) {
    const { title, message, action } = isInReview ? IN_REVIEW : STILL_CHOOSING;
    return (
        <View className="rounded-2xl border border-studio-border bg-studio-card p-5">
            <Text accessibilityRole="header" className="text-xl font-bold text-studio-main mb-2">{title}</Text>
            <Text className="text-sm leading-6 text-studio-muted">
                {message}
            </Text>
            <TouchableOpacity accessibilityRole="button" className="mt-5 items-center rounded-2xl bg-studio-primary px-6 py-4" onPress={onContinue}>
                <Text className="font-semibold text-white">{action}</Text>
            </TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" className="mt-2 items-center px-6 py-4" onPress={onStartNew}>
                <Text className="font-semibold text-studio-primary">Start a new plan instead</Text>
            </TouchableOpacity>
        </View>
    );
}
