import { SetupHeader } from '@/components/design/setup-chrome';
import colors from '@/constants/studio-colors.json';
import { Stack } from 'expo-router';

const STEPS = ['user-metrics', 'user-goals', 'user-plan', 'food-preferences', 'setup-meals', 'select-meals'];

export const unstable_settings = { anchor: 'user-metrics' };

export default function SetupLayout() {
    return (
        <Stack screenOptions={{
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.cream },
            animation: 'slide_from_right',
            gestureEnabled: true,
        }}>
            {STEPS.map((name, index) => (
                <Stack.Screen key={name} name={name} options={{ header: () => <SetupHeader step={index + 1} stepCount={STEPS.length} /> }} />
            ))}
            {/* Also opened from Today for a plan that is already locked, so it is not a numbered step. */}
            <Stack.Screen name="plan-review" options={{ headerShown: false }} />
        </Stack>
    );
}
