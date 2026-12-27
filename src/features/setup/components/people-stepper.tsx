import { PEOPLE_LIMITS } from '../domain/setup-limits';
import { CountStepper } from '@/components/design/count-stepper';

export function PeopleStepper({ people, onAdd, onRemove }: { people: number; onAdd: () => void; onRemove: () => void }) {
    return (
        <CountStepper title="How many people?" description="We’ll adjust the serving sizes." unit="people"
            count={people} limits={PEOPLE_LIMITS} onAdd={onAdd} onRemove={onRemove} />
    );
}
