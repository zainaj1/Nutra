import type { PropsWithChildren } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackHeader } from './back-header';

/** A page above the tabs, with a back button. `SetupPage` inside it takes care of the other edges. */
export function BackPage({ children }: PropsWithChildren) {
    return (
        <SafeAreaView edges={['top']} className="flex-1 bg-studio-cream">
            <BackHeader />
            {children}
        </SafeAreaView>
    );
}
