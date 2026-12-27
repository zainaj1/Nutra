import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import type { Decision } from '../api/plan-api';

/** Drag distance at which the stamp is solid, a little before the swipe decides. */
const SOLID_AT = 67;

const STAMPS = {
    accept: { label: 'Accept', icon: 'checkmark', color: colors.primary, direction: 1 },
    reject: { label: 'Skip', icon: 'close', color: colors.error, direction: -1 },
} as const;

/** Names what letting go would do, in the words of the buttons. Screen readers use the buttons instead. */
export function SwipeStamp({ decision, offsetX }: { decision: Decision; offsetX: SharedValue<number> }) {
    const { label, icon, color, direction } = STAMPS[decision];
    const fadeStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (offsetX.get() * direction) / SOLID_AT)) }));
    return (
        <Animated.View aria-hidden pointerEvents="none" style={[styles.stamp, styles[decision], fadeStyle]}>
            <Ionicons name={icon} size={22} color={color} />
            <Text style={[styles.label, { color }]}>{label}</Text>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    stamp: { position: 'absolute', top: 40, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, paddingHorizontal: 15, paddingVertical: 9 },
    accept: { left: 22, backgroundColor: colors.protein, transform: [{ rotate: '-10deg' }] },
    reject: { right: 22, backgroundColor: colors.warningFill, transform: [{ rotate: '10deg' }] },
    label: { fontSize: 21, fontWeight: '700' },
});
