import { firstParam } from '@/src/lib/route-params';
import { Redirect, useLocalSearchParams } from 'expo-router';

// Keep existing shared grocery links working after moving groceries into Plan.
export default function PantryRedirect() {
    const { generationId } = useLocalSearchParams<{ generationId?: string | string[] }>();
    const planId = firstParam(generationId);
    return <Redirect href={{ pathname: '/(app)/(tabs)/plan', params: planId ? { generationId: planId } : {} }} />;
}
