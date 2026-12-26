import type { PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

export function AuthCard({ className = 'mb-6', children }: PropsWithChildren<{ className?: string }>) {
    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className={'bg-white rounded-3xl p-6 shadow-sm border border-studio-border ' + className}
            style={{ flexShrink: 1 }}
        >
            {children}
        </KeyboardAvoidingView>
    );
}
