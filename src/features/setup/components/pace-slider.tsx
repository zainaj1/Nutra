import ExpoSlider from '@expo/ui/community/slider';
import { Text, View } from 'react-native';
import type { Units } from '@/src/lib/units';
import { formatPace } from '../domain/body-units';
import { PACE_LIMITS } from '../domain/setup-limits';
import colors from '@/constants/studio-colors.json';

type PaceSliderProps = {
    /** For the scale. The value is always in pounds a week. */
    units: Units;
    value: number;
    onValueChange: (value: number) => void;
};

const { min: MIN, max: MAX, step: STEP } = PACE_LIMITS;

const majorTicks = [0.5, 1.0, 1.5, 2.0];

const smallTicks = [
    0.5, 0.6, 0.7, 0.8, 0.9,
    1.0, 1.1, 1.2, 1.3, 1.4,
    1.5, 1.6, 1.7, 1.8, 1.9,
    2.0,
];

/** The slider and its scale. The screen shows the chosen pace and its unit above it. */
export function PaceSlider({
    units,
    value,
    onValueChange,
}: PaceSliderProps) {
    return (
        <View className="w-full px-1">
            <View className="relative w-full">
                <ExpoSlider
                    value={value}
                    minimumValue={MIN}
                    maximumValue={MAX}
                    step={STEP}
                    minimumTrackTintColor={colors.primary}
                    maximumTrackTintColor={colors.border}
                    thumbTintColor={colors.primary}
                    onValueChange={onValueChange}
                    style={{
                        width: '100%',
                        height: 40,
                    }}
                />

                {/* Tick marks */}
                <View className="absolute left-0 right-0 bottom-0 flex-row justify-between px-1 pointer-events-none">
                    {smallTicks.map((tick) => (
                        <View
                            key={tick}
                            className={
                                "w-px rounded-full " +
                                (tick <= value ? "bg-studio-inputBorder" : "bg-studio-border") +
                                (majorTicks.includes(tick) ? " h-3" : " h-1.5")
                            }
                        />
                    ))}
                </View>

                <View className="absolute left-0 right-0 bottom-[11.5px] flex-row justify-between px-0 pointer-events-none">
                    {majorTicks.map((tick) => (
                        <View
                            key={tick}
                            className={
                                "w-2 h-2 rounded-full " +
                                (tick <= value ? "bg-studio-primary" : "bg-studio-inputBorder")
                            }
                        />
                    ))}
                </View>
            </View>

            {/* Labels */}
            <View className="relative mt-2 h-4">
                {majorTicks.map((tick) => {
                    const percent = ((tick - MIN) / (MAX - MIN)) * 100;

                    return (
                        <View
                            key={tick}
                            className="absolute w-16 -translate-x-8 items-center"
                            style={{
                                left: `${percent}%`,
                            }}
                        >
                            <Text
                                className={
                                    "text-xs font-medium text-center " +
                                    (tick === value ? "text-studio-primary" : "text-studio-muted")
                                }
                            >
                                {formatPace(tick, units)}
                            </Text>
                        </View>
                    );
                })}
            </View>
        </View >
    );
}
