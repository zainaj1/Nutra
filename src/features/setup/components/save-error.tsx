import { Text } from 'react-native';

/** Shown above a setup step's buttons when saving failed. */
export function SaveError({ message }: { message: string | null }) {
    return message && <Text accessibilityRole="alert" className="text-studio-error mb-3">{message}</Text>;
}
