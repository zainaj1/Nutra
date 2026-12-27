import { Text } from 'react-native';

/** The heading of one step, with a line on what to do. */
export function AuthTitle({ title, description }: { title: string; description?: string }) {
    return (
        <>
            <Text accessibilityRole="header" className="text-3xl font-bold text-studio-main mb-2">{title}</Text>
            {description && <Text className="text-base text-studio-muted mb-6">{description}</Text>}
        </>
    );
}
