import {
    AuthButton, AuthHeader, AuthPage, AuthTagline, GoogleSignInButton, SignInFields, SignInVerification, useSignInForm,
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
                    <Link href="/reset-password" className="self-center px-6 py-3">
                        <Text className="text-studio-primary font-semibold">Forgot password?</Text>
                    </Link>
                    <OrDivider />
                    <GoogleSignInButton />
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

function OrDivider() {
    return (
        <View className="flex-row items-center my-4">
            <View className="flex-1 h-px bg-studio-border" />
            <Text className="px-4 text-studio-muted text-sm">or</Text>
            <View className="flex-1 h-px bg-studio-border" />
        </View>
    );
}
