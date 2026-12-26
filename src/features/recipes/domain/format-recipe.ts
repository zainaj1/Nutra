export const formatNumber = (value: number) => Number(value.toFixed(1)).toLocaleString();

/** Turn a backend meal slot such as "late_night-snack" into words. */
export const mealLabel = (slot: string) => slot.replace(/[_-]/g, ' ');
