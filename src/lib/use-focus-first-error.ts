import { type RefObject, useEffect } from 'react';
import type { TextInputInstance } from 'react-native';

type CheckedInput = { message: string | null; input: RefObject<TextInputInstance | null> };

/** Moves the cursor to the first input with a problem, once per problem. */
export function useFocusFirstError(checkedInputs: CheckedInput[]) {
    const firstWrong = checkedInputs.find(({ message }) => message !== null);
    const message = firstWrong?.message;
    const input = firstWrong?.input;

    useEffect(() => {
        if (message) input?.current?.focus();
    }, [message, input]);
}
