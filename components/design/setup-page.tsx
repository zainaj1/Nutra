import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { SetupFooter } from './setup-chrome';

/** The scrolling body of a setup step, with its button fixed at the bottom. */
export function SetupPage({ children, footer }: PropsWithChildren<{ footer?: ReactNode }>) {
    return (
        <SafeAreaProvider>
            <SafeAreaView edges={['left', 'right', 'bottom']} className="flex-1 bg-studio-cream">
                <ScrollView className="flex-1" contentContainerClassName="px-5 pt-4 pb-6" showsVerticalScrollIndicator={false}
                    automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
                    {children}
                </ScrollView>
                {footer && <SetupFooter>{footer}</SetupFooter>}
            </SafeAreaView>
        </SafeAreaProvider>
    );
}
