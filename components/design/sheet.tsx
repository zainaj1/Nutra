import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import type { PropsWithChildren } from 'react';
import { Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type SheetProps = PropsWithChildren<{
    visible: boolean;
    title: string;
    onClose: () => void;
    /** Set while an action that cannot be cancelled is running. */
    closeDisabled?: boolean;
}>;

/** Content that slides up over a dimmed page, for a question or a short task. */
export function Sheet({ visible, title, onClose, closeDisabled = false, children }: SheetProps) {
    return (
        // Android's back button also calls onRequestClose.
        <Modal visible={visible} transparent animationType="fade" onRequestClose={() => { if (!closeDisabled) onClose(); }}>
            <View className="flex-1 justify-end bg-studio-backdrop">
                <SafeAreaView accessibilityViewIsModal edges={['bottom']}
                    className="w-full max-w-[600px] max-h-[89%] self-center rounded-t-sheet bg-studio-card">
                    <View className="flex-row items-start justify-between gap-3 px-5 pt-5">
                        <Text accessibilityRole="header" className="flex-1 pt-2 text-section font-bold text-studio-main">{title}</Text>
                        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" disabled={closeDisabled}
                            accessibilityState={{ disabled: closeDisabled }} onPress={onClose}
                            className="w-11 h-11 rounded-full bg-studio-track items-center justify-center">
                            <Ionicons name="close" size={22} color={colors.textMain} />
                        </TouchableOpacity>
                    </View>
                    <ScrollView className="flex-grow-0" contentContainerClassName="px-5 pt-3 pb-5">{children}</ScrollView>
                </SafeAreaView>
            </View>
        </Modal>
    );
}
