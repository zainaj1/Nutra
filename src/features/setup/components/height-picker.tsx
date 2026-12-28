import { Text, View } from 'react-native';
import { HEIGHT_FEET_OPTIONS, INCHES_PER_FOOT } from '../domain/setup-limits';
import { WheelPicker } from './wheel-picker';

type HeightPickerProps = {
    heightFeet: string;
    heightInches: string;
    setHeightFeet: (value: string) => void;
    setHeightInches: (value: string) => void;
    className?: string;
};

const FEET_OPTIONS = HEIGHT_FEET_OPTIONS.map(feet => ({ label: `${feet} ft`, value: `${feet}` }));
const INCH_OPTIONS = Array.from({ length: INCHES_PER_FOOT }, (_, inch) => ({ label: `${inch} in`, value: `${inch}` }));

export function HeightPicker({
    heightFeet,
    heightInches,
    setHeightFeet,
    setHeightInches,
    className = "w-28 h-48",
}: HeightPickerProps) {
    return (
        <View
            className={
                "rounded-2xl bg-studio-card items-center justify-center shadow-sm shadow-studio-border border border-studio-border " +
                className
            }

            style={{ elevation: 1 }}
        >
            <Text className="text-studio-muted text-xs uppercase tracking-wider mb-2 font-semibold">
                Height
            </Text>

            <Text className="text-2xl font-bold text-studio-primary mb-2">
                {`${heightFeet}'${heightInches}`}
            </Text>

            <View className="w-full flex-row items-center mb-2 px-5">
                <View className="flex-1 h-px bg-studio-border" />
            </View>

            <View className="flex-row items-center justify-center gap-1">
                <WheelPicker value={heightFeet} onChange={setHeightFeet} options={FEET_OPTIONS} className="w-12" width={70} />
                <WheelPicker value={heightInches} onChange={setHeightInches} options={INCH_OPTIONS} className="w-12" width={70} />
            </View>
        </View>
    );
}
