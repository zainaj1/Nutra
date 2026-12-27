import { Children, type PropsWithChildren } from 'react';
import { View } from 'react-native';

/** A white card of rows with a line between them. */
export function ListGroup({ children }: PropsWithChildren) {
    return (
        <View className="rounded-group border border-studio-border bg-studio-card overflow-hidden">
            {Children.toArray(children).map((row, index) => (
                <View key={index} className={index > 0 ? 'border-t border-studio-border' : ''}>{row}</View>
            ))}
        </View>
    );
}
