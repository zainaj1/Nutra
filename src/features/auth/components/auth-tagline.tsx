import { Text, View } from 'react-native';

export function AuthTagline({ className = '' }: { className?: string }) {
    return (
        <View className="pb-6 items-center flex-col">
            <Text className={'text-xs text-studio-muted ' + className}>Smarter nutrition, personalized for you.</Text>
        </View>
    );
}
