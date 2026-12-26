import { useState } from 'react';
import { INCHES_PER_FOOT, METRICS_DEFAULTS } from '../domain/setup-limits';
import type { ActivityLevel, Gender, User } from '../domain/user';

export function useUserMetricsForm() {
    const [gender, setGender] = useState<Gender>('OTHER');
    const [activityLevel, setActivityLevel] = useState<ActivityLevel>('SEDENTARY');
    const [heightFeet, setHeightFeet] = useState(METRICS_DEFAULTS.heightFeet);
    const [heightInches, setHeightInches] = useState(METRICS_DEFAULTS.heightInches);
    const [weight, setWeight] = useState(METRICS_DEFAULTS.weight);
    const [age, setAge] = useState(METRICS_DEFAULTS.age);

    const user: User = {
        activityLevel,
        // The picker's values read "160 lb".
        weight: Number(weight.split(' ')[0]),
        height: Number(heightFeet) * INCHES_PER_FOOT + Number(heightInches),
        gender,
        age: Number(age),
    };

    return {
        user,
        canContinue: [weight, age, heightFeet, heightInches].every(value => value !== ''),
        weight, setWeight,
        age, setAge,
        heightFeet, setHeightFeet,
        heightInches, setHeightInches,
        setGender,
        setActivityLevel,
    };
}
