import { PageHeader } from '@/components/design/page-header';
import { SettingsButton } from '@/components/settings-button';
import { formatGreeting } from '../domain/greeting';

type HomeHeaderProps = { firstName?: string | null; /** Greet the user instead of naming the page. */ isWelcome: boolean };

export function HomeHeader({ firstName, isWelcome }: HomeHeaderProps) {
    const now = new Date();
    return (
        <PageHeader
            title={isWelcome ? formatGreeting(now, firstName) : 'Today'}
            subtitle={now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            action={<SettingsButton />}
        />
    );
}
