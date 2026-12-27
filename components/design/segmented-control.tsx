import { Text, TouchableOpacity, View } from 'react-native';

type SegmentedControlProps<Value extends string> = {
    options: { value: Value; label: string }[];
    selected: Value;
    onSelect: (value: Value) => void;
};

/** Switches between views of the same page. */
export function SegmentedControl<Value extends string>({ options, selected, onSelect }: SegmentedControlProps<Value>) {
    return (
        <View accessibilityRole="tablist" className="flex-row rounded-button bg-studio-track p-[3px]">
            {options.map(({ value, label }) => {
                const isSelected = value === selected;
                return (
                    <TouchableOpacity key={value} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: isSelected }}
                        onPress={() => onSelect(value)}
                        className={`flex-1 min-h-[44px] items-center justify-center rounded-control ${isSelected ? 'bg-studio-card' : ''}`}>
                        <Text className={`text-supporting font-semibold ${isSelected ? 'text-studio-primary' : 'text-studio-muted'}`}>{label}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}
