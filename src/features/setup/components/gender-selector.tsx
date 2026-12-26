import type { ComponentProps } from 'react';
import { View } from 'react-native';
import type { Gender } from '../domain/user';
import { GenderButton } from './gender-button';

const OPTIONS: { value: Gender; label: string; icon: ComponentProps<typeof GenderButton>['icon'] }[] = [
    { value: 'FEMALE', label: 'Female', icon: 'woman-outline' },
    { value: 'MALE', label: 'Male', icon: 'man-outline' },
    { value: 'OTHER', label: 'Prefer not to say', icon: 'person-outline' },
];

export function GenderSelector({ value, onChange }: { value: Gender; onChange: (gender: Gender) => void }) {
    return (
        <View className="flex-row items-center justify-between gap-2">
            {OPTIONS.map(option => (
                <GenderButton key={option.value} label={option.label} icon={option.icon}
                    selected={value === option.value} onPress={() => onChange(option.value)} />
            ))}
        </View>
    );
}
