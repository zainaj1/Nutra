import type { ComponentProps } from 'react';
import { View } from 'react-native';
import type { ActivityLevel } from '../domain/user';
import { ActivityButton } from './activity-button';

type ActivityOption = {
    value: ActivityLevel;
    label: string;
    description: string;
    icon: ComponentProps<typeof ActivityButton>['icon'];
};

const OPTIONS: ActivityOption[] = [
    { value: 'SEDENTARY', label: 'Sedentary', description: 'Little or no exercise', icon: 'bed-outline' },
    { value: 'LIGHTLY_ACTIVE', label: 'Lightly Active', description: '1-3 days/week', icon: 'flame-outline' },
    { value: 'MODERATELY_ACTIVE', label: 'Active', description: '3-5 days/week', icon: 'flash-outline' },
    { value: 'VERY_ACTIVE', label: 'Very Active', description: '6-7 days/week', icon: 'bicycle-outline' },
];

export function ActivitySelector({ value, onChange }: { value: ActivityLevel; onChange: (level: ActivityLevel) => void }) {
    return (
        <View className="flex-row flex-wrap items-start justify-between gap-y-3">
            {OPTIONS.map(option => (
                <ActivityButton key={option.value} label={option.label} secondaryLabel={option.description} icon={option.icon}
                    selected={value === option.value} onPress={() => onChange(option.value)} />
            ))}
        </View>
    );
}
