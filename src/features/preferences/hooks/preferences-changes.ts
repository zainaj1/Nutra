import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

let saveCount = 0;

export function notePreferencesSaved(): void {
    saveCount += 1;
}

/** Call `onChange` when the user returns to this screen after saving their food preferences on another one. */
export function usePreferencesChange(onChange: () => void): void {
    const seenSaveCount = useRef(saveCount);
    const onChangeRef = useRef(onChange);
    useEffect(() => { onChangeRef.current = onChange; }, [onChange]);

    useFocusEffect(useCallback(() => {
        if (seenSaveCount.current === saveCount) return;
        seenSaveCount.current = saveCount;
        onChangeRef.current();
    }, []));
}
