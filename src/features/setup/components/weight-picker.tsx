import { Text, View } from 'react-native';
import { WEIGHT_PICKER } from '../domain/setup-limits';
import { WheelPicker } from './wheel-picker';

type WeightPickerProps = {
    weight: string;
    setWeight: (value: string) => void;
    className?: string;
    title?: string;
    options?: string[];
    pickerWidth?: number;
};

const defaultWeightOptions = Array.from(
    { length: (WEIGHT_PICKER.max - WEIGHT_PICKER.min) / WEIGHT_PICKER.step + 1 },
    (_, index) => `${WEIGHT_PICKER.min + index * WEIGHT_PICKER.step} lb`
);

export function WeightPicker({
    weight,
    setWeight,
    className = "w-28 h-48",
    title = "Weight",
    options = defaultWeightOptions,
    pickerWidth = 105,
}: WeightPickerProps) {
    const pickerContainerWidth = pickerWidth <= 90 ? "w-20" : "w-24";

    return (
        <View
            className={
                "rounded-2xl bg-studio-card items-center justify-center shadow-sm shadow-studio-border border border-studio-border " +
                className
            }
            style={{ elevation: 1 }}
        >
            <Text className="text-studio-muted text-xs uppercase tracking-wider mb-2 font-semibold">
                {title}
            </Text>

            <Text className="text-2xl font-bold text-studio-primary mb-2">
                {weight}
            </Text>

            <View className="w-full flex-row items-center mb-2 px-5">
                <View className="flex-1 h-px bg-studio-border" />
            </View>

            <WheelPicker value={weight} onChange={setWeight} className={pickerContainerWidth} width={pickerWidth}
                options={options.map(option => ({ label: option, value: option }))} />
        </View>
    );
}
