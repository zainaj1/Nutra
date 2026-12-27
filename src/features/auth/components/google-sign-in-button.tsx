import { useSignInWithGoogle } from '@clerk/expo/google';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Alert, Platform, Text, TouchableOpacity, View } from 'react-native';

/** Both mean that the user closed the Google window. `-5` is the code on iOS. */
const CANCELLED_CODES = ['SIGN_IN_CANCELLED', '-5'];

export function GoogleSignInButton() {
    const { startGoogleAuthenticationFlow } = useSignInWithGoogle();
    const router = useRouter();

    if (Platform.OS !== 'ios' && Platform.OS !== 'android') return null;

    async function signInWithGoogle() {
        try {
            const { createdSessionId, setActive } = await startGoogleAuthenticationFlow();
            if (!createdSessionId || !setActive) return;
            await setActive({ session: createdSessionId });
            router.replace('/');
        } catch (error) {
            const { code, message } = error as { code?: string; message?: string };
            if (code && CANCELLED_CODES.includes(code)) return;
            Alert.alert('Error', message || 'An error occurred during Google sign-in');
            console.error('Google sign-in failed:', code, message);
        }
    }

    return (
        <TouchableOpacity
            onPress={() => { void signInWithGoogle(); }}
            className="bg-white border-studio-inputBorder rounded-xl py-4 px-4 mb-4 shadow-sm"
            activeOpacity={0.8}
        >
            <View className="flex-row items-center justify-center">
                <Ionicons name="logo-google" size={20} color="#EA4335" />
                <Text className="text-lg ml-3 font-semibold text-studio-main"> Sign in with Google</Text>
            </View>
        </TouchableOpacity>
    );
}
