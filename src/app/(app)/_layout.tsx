import { LoadingScreen } from '@/components/loading-screen';

import { useAuth } from '@clerk/expo';
import { Stack } from 'expo-router';

export default function Layout() {
    const { isLoaded, isSignedIn } = useAuth();

    if (!isLoaded) return <LoadingScreen />;

    return (
        <Stack>
            {/* Without redirectTo, the router sends signed-out users to sign-in: it picks by file order, not by the order here. */}
            <Stack.Protected guard={isSignedIn} redirectTo="/welcome">
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="pantry" options={{ headerShown: false }} />
                {/* Above the tabs, so going back finds the page the user left, still scrolled to the same place. */}
                <Stack.Screen name="recipes/[planId]/[recipeId]" options={{ headerShown: false }} />
                <Stack.Screen name="progress" options={{ headerShown: false }} />
                <Stack.Screen name="settings" options={{ headerShown: false }} />
            </Stack.Protected>

            <Stack.Protected guard={!isSignedIn}>
                <Stack.Screen name="(auth)/welcome" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)/sign-in" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)/sign-up" options={{ headerShown: false }} />
            </Stack.Protected>
        </Stack>
    )
}
