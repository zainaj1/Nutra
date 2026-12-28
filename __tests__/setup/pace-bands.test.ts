import { findPaceBand } from '../../src/features/setup/domain/pace-bands';

it.each([
    [0.5, 'Gradual'], [0.6, 'Steady'], [1, 'Steady'], [1.1, 'Faster'], [1.5, 'Faster'], [1.6, 'Fastest'], [2, 'Fastest'],
    // What repeated steps of a tenth really add up to.
    [0.5 + 0.1 + 0.1 + 0.1 + 0.1 + 0.1, 'Steady'], [1.5000000000000004, 'Faster'],
])('puts %s lb a week in the %s band', (pace, name) => {
    expect(findPaceBand(pace).name).toBe(name);
});
