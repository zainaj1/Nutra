import type { Units } from '@/src/lib/units';
import { formatPace } from './body-units';

type PaceBand = {
    /** The slowest and fastest pace in the band, in tenths of a pound a week. */
    minTenths: number;
    maxTenths: number;
    name: string;
    loss: string;
    gain: string;
};

/** The dietitian has still to review this text (D3). */
export const PACE_BANDS: PaceBand[] = [
    {
        minTenths: 1, maxTenths: 5, name: 'Gradual',
        loss: 'A small daily change may fit your routine more easily. Progress takes longer and can be hard to see week to week.',
        gain: 'Smaller additions to meals may feel manageable. Weight changes may be hard to see at first.',
    },
    {
        minTenths: 6, maxTenths: 10, name: 'Steady',
        loss: 'A more noticeable weekly change with some flexibility. It takes consistent planning across the week.',
        gain: 'A steady surplus may be easier to plan. Extra meals or snacks can still feel filling.',
    },
    {
        minTenths: 11, maxTenths: 15, name: 'Faster',
        loss: 'A shorter estimated timeline, with less room to adjust meals. A bigger deficit can make hunger harder to manage.',
        gain: 'The projected timeline is shorter. This surplus exceeds 500 kcal a day and can be uncomfortable. Ask a dietitian first.',
    },
    {
        minTenths: 16, maxTenths: 20, name: 'Fastest',
        loss: 'The shortest estimate here. A large deficit can make it harder to get enough nutrients. Review this pace with your doctor.',
        gain: 'The shortest projection requires a large surplus. It can be hard to tolerate and may add more fat than intended. '
            + 'Consult your doctor first.',
    },
];

export function findPaceBand(pace: number): PaceBand {
    // The slider adds tenths, so 1.0 can arrive as 0.9999999999999999 or 1.0000000000000002.
    const tenths = Math.round(pace * 10);
    return PACE_BANDS.find(band => tenths <= band.maxTenths) ?? PACE_BANDS[PACE_BANDS.length - 1];
}

/** "0.6–1.0", without the unit. */
export function describeRange({ minTenths, maxTenths }: PaceBand, units: Units): string {
    return `${formatPace(minTenths / 10, units)}–${formatPace(maxTenths / 10, units)}`;
}
