import { LoadingScreen } from '@/components/loading-screen';

import { useAuth } from '@clerk/expo';
import { Stack } from 'expo-router';

export default function Layout() {
    const { isLoaded, isSignedIn } = useAuth();
    console.log("Is Signed In:", isSignedIn);

    if (!isLoaded) return <LoadingScreen />;

    return (
        <Stack>
            <Stack.Protected guard={isSignedIn}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="pantry" options={{ headerShown: false }} />
            </Stack.Protected>

            <Stack.Protected guard={!isSignedIn}>
                <Stack.Screen name="(auth)/sign-in" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)/sign-up" options={{ headerShown: false }} />
            </Stack.Protected>
        </Stack>
    )
}
