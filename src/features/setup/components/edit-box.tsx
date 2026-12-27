import { useState } from 'react';
import {
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import type { Units } from '@/src/lib/units';
import { WEIGHT_FORMS } from '../domain/body-units';

type EditBoxProps = {
    title: string;
    value: string;
    setValue: (value: string) => void;
    units: Units;
    className?: string;
};

export function EditBox({ title, value, setValue, units, className = "w-full max-w-[180px]" }: EditBoxProps) {
    const { unit, limits, defaultGoal } = WEIGHT_FORMS[units];
    const [isEditing, setIsEditing] = useState(false);

    const clampWeight = (value: string) => {
        const numericValue = parseFloat(value);
        if (isNaN(numericValue)) {
            return String(defaultGoal);
        }
        return Math.min(Math.max(numericValue, limits.min), limits.max).toString();
    };

    const handleSave = () => {
        const nextValue = value.trim();
        if (nextValue) {
            setValue(clampWeight(nextValue));
            setIsEditing(false);
        }
    };

    return (
        <View className={"rounded-2xl border border-studio-border p-4 bg-studio-card shadow-sm shadow-studio-border " + className}>
            <Text className="text-studio-muted font-medium">{title}</Text>
            <View className="my-3 h-px bg-studio-border" />

            {isEditing ? (
                <View className="gap-2">
                    <TextInput
                        value={value}
                        onChangeText={setValue}
                        keyboardType="numeric"
                        placeholder="Enter value"
                        className="rounded-lg border border-studio-border bg-studio-cream px-3 py-2 text-base text-studio-main"
                    />
                    <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={handleSave}
                        className="rounded-lg bg-studio-primary px-3 py-2"
                    >
                        <Text className="text-center font-semibold text-white">Save</Text>
                    </TouchableOpacity>
                </View>
            ) : (
                <View className="flex-row items-center justify-between gap-2 bg-studio-card">
                    <Text className="flex-1 text-xl font-bold text-studio-primary">
                        {value} {unit}
                    </Text>
                    <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setIsEditing(true)}
                        className="rounded-full bg-studio-soft px-3 py-1"
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${title}`}
                    >
                        <Text className="text-sm font-semibold text-studio-primary">Edit</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}
