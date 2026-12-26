import {
    AuthButton, AuthHeader, AuthPage, AuthTagline, GoogleSignInButton, SignInFields, SignInVerification, useSignInForm,
} from '@/src/features/auth';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function SignIn() {
    const form = useSignInForm();
    if (form.needsCode) return <AuthPage><SignInVerification form={form} /></AuthPage>;

    return (
        <AuthPage>
            <View className="flex-1">
                <View className="flex-1 justify-center">
                    <AuthHeader title="Nutra" />
                    <SignInFields form={form} />
                    <AuthButton label="Sign In" icon="log-in-outline" onPress={form.submit} />
                    <OrDivider />
                    <GoogleSignInButton />
                    <Text className=" text-sm text-gray-500 text-center mt-4">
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
            <View className="flex-1 h-px bg-gray-200" />
            <Text className="px-4 text-gray-500 text-sm">or</Text>
            <View className="flex-1 h-px bg-gray-200" />
        </View>
    );
}
