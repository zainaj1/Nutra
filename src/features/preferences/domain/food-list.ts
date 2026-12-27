// The backend's limits. It rejects the whole form if one entry breaks them.
const MAX_FOODS = 30;
const MAX_NAME_LENGTH = 40;
/** Anything other than digits, spaces and punctuation, so that names in every alphabet count. */
const HAS_LETTER = /[^\d\s!-/:-@[-`{-~]/;

/** Split "Chicken, berries" into names, without blanks or repeats. */
export function parseFoodList(text: string): string[] {
    const names = text.split(/[,;\n]/).map(name => name.trim()).filter(Boolean);
    return names.filter((name, index) => names.findIndex(other => other.toLowerCase() === name.toLowerCase()) === index);
}

export function formatFoodList(names: string[]): string {
    return names.join(', ');
}

/** Explain what to change in a typed list, or return null when it can be saved. */
export function findFoodListError(text: string): string | null {
    const names = parseFoodList(text);
    if (names.length > MAX_FOODS) return `Enter up to ${MAX_FOODS} items.`;
    const tooLong = names.find(name => name.length > MAX_NAME_LENGTH);
    if (tooLong) return `“${tooLong.slice(0, MAX_NAME_LENGTH)}…” is too long. Separate foods with commas.`;
    const unreadable = names.find(name => !HAS_LETTER.test(name));
    return unreadable ? `“${unreadable}” is not a food name.` : null;
}
