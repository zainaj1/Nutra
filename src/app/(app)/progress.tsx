import { BackHeader } from '@/components/design/back-header';
import { WeeklyProgress } from '@/src/features/progress';
import { isCalendarDay } from '@/src/lib/calendar-day';
import { firstParam } from '@/src/lib/route-params';
import { useToday } from '@/src/lib/use-today';
import { useAuth } from '@clerk/expo';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Progress() {
    const router = useRouter();
    const { userId } = useAuth();
    const today = useToday();
    const day = firstParam(useLocalSearchParams<{ day?: string | string[] }>().day);
    return (
        <SafeAreaView className="flex-1 bg-studio-cream">
            <BackHeader />
            <ScrollView contentContainerClassName="px-5 pt-3 pb-10 w-full max-w-3xl self-center">
                <WeeklyProgress key={JSON.stringify([userId, day])} initialDay={isCalendarDay(day) ? day : today} today={today}
                    onEditTargets={() => router.push('/(app)/(tabs)/(setup)/user-metrics')} />
            </ScrollView>
        </SafeAreaView>
    );
}
