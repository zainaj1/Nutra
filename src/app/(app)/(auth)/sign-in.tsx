import {
    AuthButton, AuthHeader, AuthPage, AuthTagline, SignInFields, SignInVerification, useSignInForm,
} from '@/src/features/auth';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function SignIn() {
    const form = useSignInForm();
    if (form.needsCode) return <AuthPage><SignInVerification /></AuthPage>;

    return (
        <AuthPage>
            <View className="flex-1">
                <View className="flex-1 justify-center">
                    <AuthHeader title="Nutra" />
                    <SignInFields form={form} />
                    <AuthButton label="Sign In" icon="log-in-outline" onPress={form.submit} isBusy={form.isBusy} />
                    {/* A link is text on iOS, which ignores its own alignment and padding. */}
                    <View className="items-center py-3">
                        <Link href="/reset-password">
                            <Text className="text-studio-primary font-semibold">Forgot password?</Text>
                        </Link>
                    </View>
                    <Text className=" text-sm text-studio-muted text-center mt-4">
                        Don&apos;t have an account?{' '}
                        <Link href="/sign-up">
                            <Text className="text-studio-primary font-semibold pb-6">Sign up</Text>
                        </Link>
                    </Text>
                </View>
                <AuthTagline className="pt-4" />
            </View>
        </AuthPage>
    );
}
