import { Text, TouchableOpacity, View } from 'react-native';

type SegmentedControlProps<Value extends string> = {
    /** `accessibilityLabel` replaces a label that reads badly aloud. */
    options: { value: Value; label: string; accessibilityLabel?: string }[];
    /** Null while a question has no answer. */
    selected: Value | null;
    onSelect: (value: Value) => void;
    /** Set to name the question when the options are answers instead of views. */
    question?: string;
};

/** Switches between views of the same page, or picks one of a few short answers. */
export function SegmentedControl<Value extends string>({ options, selected, onSelect, question }: SegmentedControlProps<Value>) {
    return (
        <View accessibilityRole={question ? 'radiogroup' : 'tablist'} accessibilityLabel={question} className="flex-row rounded-button bg-studio-track p-[3px]">
            {options.map(({ value, label, accessibilityLabel = label }) => {
                const isSelected = value === selected;
                return (
                    <TouchableOpacity key={value} accessibilityRole={question ? 'radio' : 'tab'} accessibilityLabel={accessibilityLabel}
                        accessibilityState={question ? { checked: isSelected } : { selected: isSelected }}
                        onPress={() => onSelect(value)}
                        className={`flex-1 min-h-[44px] items-center justify-center rounded-control ${isSelected ? 'bg-studio-card' : ''}`}>
                        <Text className={`text-supporting font-semibold ${isSelected ? 'text-studio-primary' : 'text-studio-muted'}`}>{label}</Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}
