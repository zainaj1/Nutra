import { useUnits } from '@/src/lib/units';
import { Text, View } from 'react-native';
import { ESTIMATE_DISCLAIMER } from '../domain/health-copy';
import { formatPace, WEIGHT_FORMS } from '../domain/body-units';
import { describeRange, findPaceBand, PACE_BANDS } from '../domain/pace-bands';
import { PACE_LIMITS } from '../domain/setup-limits';
import { InfoSheet } from './info-sheet';

type PaceSheetProps = { pace: number; isWeightLoss: boolean; onClose: () => void };

export function PaceSheet({ pace, isWeightLoss, onClose }: PaceSheetProps) {
    const units = useUnits();
    const { unit } = WEIGHT_FORMS[units];
    const current = findPaceBand(pace);
    return (
        <InfoSheet title="Compare paces" onClose={onClose}>
            <Text className="mb-4 text-sm leading-5 text-studio-muted">
                Weekly {isWeightLoss ? 'loss' : 'gain'} in {unit}. Nutra starts at {formatPace(PACE_LIMITS.min, units)} {unit} a week and adjusts in steps
                of {formatPace(PACE_LIMITS.step, units)}.
            </Text>
            {PACE_BANDS.map(band => {
                const isCurrent = band === current;
                return (
                    <View key={band.name} accessible accessibilityState={{ selected: isCurrent }}
                        className={'mb-3 rounded-2xl border p-4 ' + (isCurrent ? 'border-studio-soft bg-studio-soft' : 'border-studio-border bg-studio-card')}>
                        <Text className="mb-1 text-base font-bold text-studio-main">
                            {describeRange(band, units)} · {band.name}{isCurrent && ' (your pace)'}
                        </Text>
                        <Text className="text-sm leading-5 text-studio-main">{isWeightLoss ? band.loss : band.gain}</Text>
                    </View>
                );
            })}
            <Text className="mb-4 text-sm leading-5 text-studio-muted">{ESTIMATE_DISCLAIMER}</Text>
        </InfoSheet>
    );
}
