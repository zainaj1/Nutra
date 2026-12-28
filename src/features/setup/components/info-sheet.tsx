import { Sheet } from '@/components/design/sheet';
import { SetupContinueButton } from '@/components/setup-continue-button';
import type { PropsWithChildren } from 'react';

type InfoSheetProps = PropsWithChildren<{ title: string; onClose: () => void }>;

/** Something to read over the goals page. It changes nothing, so the answers underneath stay as they were. */
export function InfoSheet({ title, onClose, children }: InfoSheetProps) {
    return (
        <Sheet visible title={title} onClose={onClose}>
            {children}
            <SetupContinueButton label="Done" icon="checkmark" onPress={onClose} />
        </Sheet>
    );
}
