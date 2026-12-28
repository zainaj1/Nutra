import { useState } from 'react';
import type { Units } from '@/src/lib/units';
import { DEFAULT_HEIGHT_CM, toInches, toPounds, WEIGHT_FORMS } from '../domain/body-units';
import { INCHES_PER_FOOT, METRICS_DEFAULTS } from '../domain/setup-limits';
import type { ActivityLevel, Gender, User } from '../domain/user';

/** Remount with a `key` when the units change: the answers are in the units on screen. */
export function useUserMetricsForm(units: Units) {
    const [gender, setGender] = useState<Gender>('OTHER');
    const [activityLevel, setActivityLevel] = useState<ActivityLevel>('SEDENTARY');
    const [heightFeet, setHeightFeet] = useState(METRICS_DEFAULTS.heightFeet);
    const [heightInches, setHeightInches] = useState(METRICS_DEFAULTS.heightInches);
    const [heightCm, setHeightCm] = useState(DEFAULT_HEIGHT_CM);
    const [weight, setWeight] = useState(`${WEIGHT_FORMS[units].defaultWeight} ${WEIGHT_FORMS[units].unit}`);
    const [age, setAge] = useState(METRICS_DEFAULTS.age);

    const user: User = {
        activityLevel,
        weight: toPounds(readPicked(weight), units),
        height: units === 'metric' ? toInches(readPicked(heightCm)) : Number(heightFeet) * INCHES_PER_FOOT + Number(heightInches),
        gender,
        age: Number(age),
    };

    return {
        user,
        canContinue: [weight, age, heightFeet, heightInches, heightCm].every(value => value !== ''),
        weight, setWeight,
        age, setAge,
        heightFeet, setHeightFeet,
        heightInches, setHeightInches,
        heightCm, setHeightCm,
        setGender,
        setActivityLevel,
    };
}

/** The picker's values read "160 lb". */
const readPicked = (value: string) => Number(value.split(' ')[0]);
