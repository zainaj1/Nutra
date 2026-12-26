import { AuthHeader, AuthPage, AuthTagline, SignUpFields, SignUpVerification, useSignUpForm } from '@/src/features/auth';
import { Link } from 'expo-router';
import { Text, View } from 'react-native';

export default function SignUp() {
    const form = useSignUpForm();
    if (form.isFinished) return null;

    if (form.needsCode) {
        return (
            <AuthPage>
                <View className="flex-1 justify-center">
                    <AuthHeader title="Join Nutra" />
                    <SignUpVerification form={form} />
                </View>
            </AuthPage>
        );
    }
    return (
        <AuthPage>
            <View className="flex-1">
                <View className="flex-1 justify-center">
                    <AuthHeader title="Join Nutra" />
                    <SignUpFields form={form} />
                    <View className="flex-row items-center justify-center mb-6">
                        <Text className="text-studio-muted">Already have an account?</Text>
                        <Link href="/sign-in">
                            <Text className="text-studio-primary font-semibold"> Sign in</Text>
                        </Link>
                    </View>
                    {/* Required by Clerk's bot protection, which draws its check here. */}
                    <View nativeID="clerk-captcha" />
                </View>
                <AuthTagline />
            </View>
        </AuthPage>
    );
}
