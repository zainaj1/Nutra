import { Linking, Text, View } from 'react-native';
import { formatWhole } from '@/src/lib/format-whole';
import { useUnits } from '@/src/lib/units';
import { formatPace, WEIGHT_FORMS } from '../domain/body-units';
import { ESTIMATE_DISCLAIMER } from '../domain/health-copy';
import { findAdultBmis, LOW_DAILY_CALORIES, MIN_ADULT_BMI, VERY_LOW_DAILY_CALORIES } from '../domain/plan-eligibility';
import { PACE_LIMITS } from '../domain/setup-limits';
import type { User, UserGoal } from '../domain/user';
import { InfoSheet } from './info-sheet';

const SOURCES = [
    {
        name: 'Health Canada',
        url: 'https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/healthy-weights/'
            + 'canadian-guidelines-body-weight-classification-adults/questions-answers-public.html',
    },
    { name: 'CDC', url: 'https://www.cdc.gov/healthy-weight-growth/losing-weight/' },
    { name: 'NIDDK', url: 'https://www.niddk.nih.gov/bwp' },
    { name: 'NICE', url: 'https://www.nice.org.uk/guidance/ng246/chapter/Physical-activity-and-diet' },
    { name: 'NHS', url: 'https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/healthy-ways-to-gain-weight/' },
];
const HEADING = 'mb-1 text-base font-bold text-studio-main';
const TEXT = 'mb-4 text-sm leading-5 text-studio-main';

/** Complete without its links, which need a connection. The dietitian has still to review the text (D3). */
export function HealthRangesSheet({ user, goal, onClose }: { user: User; goal: UserGoal; onClose: () => void }) {
    const units = useUnits();
    const { unit } = WEIGHT_FORMS[units];
    const bmis = findAdultBmis(user, goal);
    const [veryLow, low] = [VERY_LOW_DAILY_CALORIES, LOW_DAILY_CALORIES].map(formatWhole);
    return (
        <InfoSheet title="Health ranges" onClose={onClose}>
            {bmis && (
                <View className="mb-4 rounded-2xl bg-studio-soft p-4">
                    <Text className="text-sm text-studio-primary">
                        {`Current BMI ${bmis.current.toFixed(1)} · Goal BMI ${bmis.goal.toFixed(1)}`}
                    </Text>
                </View>
            )}
            <Text accessibilityRole="header" className={HEADING}>Adult BMI screening</Text>
            <Text className={TEXT}>
                Below {MIN_ADULT_BMI} is underweight, {MIN_ADULT_BMI} to below 25 is the usual reference range, 25 to below 30 is overweight
                and 30 or above is obesity. BMI is only a screening tool. Age, muscle and other factors matter.
            </Text>
            <Text accessibilityRole="header" className={HEADING}>Pace and calorie limits</Text>
            <Text className={TEXT}>
                The CDC describes about {units === 'metric' ? '0.5–1' : '1–2'} {unit} a week as gradual adult weight loss. Slower can be
                appropriate too. Nutra stops at {formatPace(PACE_LIMITS.max, units)}. For gradual gain, NHS guidance suggests roughly 300–500 extra kcal a day for adults.
            </Text>
            <Text className={TEXT}>
                Nutra withholds estimates below {veryLow} kcal a day, or for a current or goal BMI below {MIN_ADULT_BMI}. Estimates
                from {veryLow} to {low} kcal a day need clinical review. Even higher intakes can be too low for you.
            </Text>
            <View className="mb-4 rounded-2xl bg-studio-warningFill p-4">
                <Text className="text-sm leading-5 text-studio-warningText">{ESTIMATE_DISCLAIMER}</Text>
            </View>
            <Text className="mb-4 text-sm leading-5 text-studio-muted">
                Adults only. Skip this during pregnancy or breastfeeding. If you have a history of disordered eating, seek individual care.
                You can always plan meals without targets.
            </Text>
            <View className="mb-3 flex-row flex-wrap items-center gap-x-4">
                <Text className="text-sm text-studio-main">Sources</Text>
                {SOURCES.map(({ name, url }) => (
                    <Text key={name} accessibilityRole="link" className="py-3 text-sm text-studio-link underline"
                        // With no browser to open, the text above still says it all.
                        onPress={() => { Linking.openURL(url).catch(() => {}); }}>
                        {name}
                    </Text>
                ))}
            </View>
        </InfoSheet>
    );
}
