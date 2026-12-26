import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { SignUpForm } from '../hooks/use-sign-up-form';
import { AuthButton } from './auth-button';
import { AuthCard } from './auth-card';

export function SignUpVerification({ form }: { form: SignUpForm }) {
    return (
        <AuthCard>
            <Text className="text-xl text-studio-main font-bold text-center mb-4">Verify your account</Text>
            <View className="flex-row items-center bg-studio-cream rounded-xl border-studio-border border px-4 py-4 mb-2">
                <Ionicons name="mail-outline" size={20} color={colors.textMuted} />
                <TextInput
                    value={form.code}
                    placeholder=" Enter your verification code"
                    placeholderTextColor={colors.placeholder}
                    onChangeText={form.setCode}
                    keyboardType="numeric"
                />
                {form.errors.code && <Text>{form.errors.code.message}</Text>}
            </View>
            <AuthButton label="Verify" icon="person-add-outline" onPress={form.verify} disabled={form.isFetching} />
            <View className="flex-row items-center justify-center mb-6">
                <Pressable onPress={form.sendNewCode}>
                    <Text className="text-studio-primary font-semibold">I need a new code</Text>
                </Pressable>
            </View>
        </AuthCard>
    );
}
