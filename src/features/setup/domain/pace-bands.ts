type PaceBand = {
    /** The fastest pace in the band, in tenths of a pound a week. */
    maxTenths: number;
    range: string;
    name: string;
    loss: string;
    gain: string;
};

/** The dietitian has still to review this text (D3). */
export const PACE_BANDS: PaceBand[] = [
    {
        maxTenths: 5, range: '0.1–0.5', name: 'Gradual',
        loss: 'A small daily change may fit your routine more easily. Progress takes longer and can be hard to see week to week.',
        gain: 'Smaller additions to meals may feel manageable. Weight changes may be hard to see at first.',
    },
    {
        maxTenths: 10, range: '0.6–1.0', name: 'Steady',
        loss: 'A more noticeable weekly change with some flexibility. It takes consistent planning across the week.',
        gain: 'A steady surplus may be easier to plan. Extra meals or snacks can still feel filling.',
    },
    {
        maxTenths: 15, range: '1.1–1.5', name: 'Faster',
        loss: 'A shorter estimated timeline, with less room to adjust meals. A bigger deficit can make hunger harder to manage.',
        gain: 'The projected timeline is shorter. This surplus exceeds 500 kcal a day and can be uncomfortable. Ask a dietitian first.',
    },
    {
        maxTenths: 20, range: '1.6–2.0', name: 'Fastest',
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
