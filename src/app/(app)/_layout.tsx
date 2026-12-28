import { LoadingScreen } from '@/components/loading-screen';
import { SessionTask } from '@/src/features/auth';
import { useClearRemindersWhenSignedOut } from '@/src/features/reminders';
import { useAuth, useSession } from '@clerk/expo';
import { Stack } from 'expo-router';

export default function Layout() {
    const { isLoaded, isSignedIn } = useAuth();
    const { session } = useSession();
    useClearRemindersWhenSignedOut();

    if (!isLoaded) return <LoadingScreen />;
    // Clerk counts this user as signed out until the task is done. It replaces every page, so no link leads around it.
    if (session?.currentTask) return <SessionTask taskKey={session.currentTask.key} />;

    return (
        <Stack>
            {/* Without redirectTo, the router sends signed-out users to sign-in: it picks by file order, not by the order here. */}
            <Stack.Protected guard={isSignedIn} redirectTo="/welcome">
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="pantry" options={{ headerShown: false }} />
                {/* Above the tabs, so going back finds the page the user left, still scrolled to the same place. */}
                <Stack.Screen name="recipes/[planId]/[recipeId]" options={{ headerShown: false }} />
                <Stack.Screen name="recipes/new" options={{ headerShown: false }} />
                <Stack.Screen name="recipes/personal/[recipeId]" options={{ headerShown: false }} />
                <Stack.Screen name="progress" options={{ headerShown: false }} />
                <Stack.Screen name="settings" options={{ headerShown: false }} />
                <Stack.Screen name="settings/nutrition" options={{ headerShown: false }} />
                <Stack.Screen name="settings/targets" options={{ headerShown: false }} />
                <Stack.Screen name="settings/goals" options={{ headerShown: false }} />
                <Stack.Screen name="settings/planning" options={{ headerShown: false }} />
                <Stack.Screen name="settings/app" options={{ headerShown: false }} />
                <Stack.Screen name="settings/account" options={{ headerShown: false }} />
                <Stack.Screen name="settings/password" options={{ headerShown: false }} />
                <Stack.Screen name="settings/privacy" options={{ headerShown: false }} />
                <Stack.Screen name="settings/feedback" options={{ headerShown: false }} />
            </Stack.Protected>

            <Stack.Protected guard={!isSignedIn}>
                <Stack.Screen name="(auth)/welcome" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)/sign-in" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)/sign-up" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)/reset-password" options={{ headerShown: false }} />
            </Stack.Protected>
        </Stack>
    )
}
