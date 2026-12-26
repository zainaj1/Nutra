import colors from '@/constants/studio-colors.json';
import { Pressable, Text, TextInput } from 'react-native';
import type { SignInForm } from '../hooks/use-sign-in-form';
import { FieldError } from './auth-text-field';

export function SignInVerification({ form }: { form: SignInForm }) {
    return (
        <>
            <Text className="text-2xl font-bold mb-4 py-3 px-6">Verify your account</Text>
            <TextInput
                className="border border-gray-300 rounded-lg p-3 text-base bg-white mb-2"
                value={form.code}
                placeholder="Enter your verification code"
                placeholderTextColor={colors.placeholder}
                onChangeText={form.setCode}
                keyboardType="numeric"
            />
            <FieldError error={form.errors.code} />
            <Pressable
                className={'bg-studio-primary py-3 px-6 rounded-lg items-center mt-2 ' + (form.isFetching ? 'opacity-50' : '')}
                onPress={form.verify}
                disabled={form.isFetching}
            >
                <Text className="text-white font-semibold">Verify</Text>
            </Pressable>
            <LinkButton label="I need a new code" onPress={form.sendNewCode} />
            <LinkButton label="Start over" onPress={form.startOver} />
        </>
    );
}

function LinkButton({ label, onPress }: { label: string; onPress: () => void }) {
    return (
        <Pressable className="py-3 px-6 rounded-lg items-center mt-2">
            <Text className="text-studio-primary font-semibold" onPress={onPress}>{label}</Text>
        </Pressable>
    );
}
