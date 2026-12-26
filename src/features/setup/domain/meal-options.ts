export const COOKING_DAYS = [
    { name: 'Monday', letter: 'M' },
    { name: 'Tuesday', letter: 'T' },
    { name: 'Wednesday', letter: 'W' },
    { name: 'Thursday', letter: 'T' },
    { name: 'Friday', letter: 'F' },
    { name: 'Saturday', letter: 'S' },
    { name: 'Sunday', letter: 'S' },
];

export const MEAL_OPTIONS = [
    { name: 'breakfast', icon: 'sunny-outline', description: 'A good start to your day' },
    { name: 'lunch', icon: 'partly-sunny-outline', description: 'A little midday fuel' },
    { name: 'dinner', icon: 'moon-outline', description: 'Something to look forward to' },
    { name: 'dessert', icon: 'ice-cream-outline', description: 'Room for a little sweetness' },
] as const;
