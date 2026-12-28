import colors from '@/constants/studio-colors.json';
import { Picker } from '@expo/ui/community/picker';
import { Platform, View } from 'react-native';

type WheelPickerProps = {
    value: string;
    onChange: (value: string) => void;
    options: { label: string; value: string }[];
    /** The visible width, as a class such as `w-24`. */
    className: string;
    /** The width of the control on Android and the web. */
    width: number;
};

// The card stays white even when iOS is in Dark Mode. Do not inherit the native wheel's light label color.
const ITEM_STYLE = { fontSize: 14, color: colors.textMain };
/** iOS always draws its wheel this wide, with the labels in the middle. A narrower wheel is cut off before them. */
const IOS_WHEEL_WIDTH = 320;

export function WheelPicker({ value, onChange, options, className, width }: WheelPickerProps) {
    return (
        <View className={className + ' h-28 overflow-hidden items-center justify-center'}>
            <Picker
                selectedValue={value}
                onValueChange={next => onChange(String(next))}
                style={{ width: Platform.OS === 'ios' ? IOS_WHEEL_WIDTH : width, height: 50 }}
            >
                {options.map(option => (
                    <Picker.Item key={option.value} label={option.label} value={option.value} style={ITEM_STYLE} />
                ))}
            </Picker>
        </View>
    );
}
