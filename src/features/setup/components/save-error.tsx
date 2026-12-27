import { Text } from 'react-native';

/** Shown above a setup step's buttons when saving failed. */
export function SaveError({ message }: { message: string | null }) {
    return message && <Text accessibilityRole="alert" className="text-red-800 mb-3">{message}</Text>;
}
