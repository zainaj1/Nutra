import { formatGreeting } from '../../src/features/recipes/domain/greeting';

it.each([
    [0, 'Good morning, Sam!'], [11, 'Good morning, Sam!'], [12, 'Good afternoon, Sam!'], [17, 'Good afternoon, Sam!'],
    [18, 'Good evening, Sam!'], [23, 'Good evening, Sam!'],
])('greets by the hour on the device: %s', (hour, greeting) => {
    expect(formatGreeting(new Date(2026, 0, 13, hour, 30), 'Sam')).toBe(greeting);
});

it.each([undefined, null, '', '  '])('leaves out a missing name: %p', name => {
    expect(formatGreeting(new Date(2026, 0, 13, 9), name)).toBe('Good morning!');
});
