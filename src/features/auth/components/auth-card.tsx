import type { PropsWithChildren } from 'react';
import { View } from 'react-native';

export function AuthCard({ className = 'mb-6', children }: PropsWithChildren<{ className?: string }>) {
    // `AuthPage` makes room for the keyboard. A second keyboard view here would replace the padding on iOS.
    return <View className={'bg-white rounded-3xl p-6 shadow-sm border border-studio-border ' + className}>{children}</View>;
}
