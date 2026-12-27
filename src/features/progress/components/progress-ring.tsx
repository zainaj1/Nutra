import colors from '@/constants/studio-colors.json';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

const SIZE = 64;
const WIDTH = 6;

/**
 * A ring filled clockwise from the top; `share` runs from 0 to 1. Each half of the ring shows part of a turning
 * half-circle, which draws an arc without an SVG library.
 */
export function ProgressRing({ share, children }: { share: number; children: ReactNode }) {
    const rightTurn = Math.min(share, 0.5) * 360 - 180;
    const leftTurn = Math.max(share - 0.5, 0) * 360;
    return (
        <View style={styles.ring}>
            <View style={[styles.circle, styles.track]} />
            {share > 0 && (
                <>
                    <View style={[styles.half, styles.rightHalf]}><Arc turn={rightTurn} offset={-SIZE / 2} /></View>
                    <View style={[styles.half, styles.leftHalf]}><Arc turn={leftTurn} offset={0} /></View>
                </>
            )}
            {children}
        </View>
    );
}

/** The right half of the ring, turned clockwise by some degrees. */
function Arc({ turn, offset }: { turn: number; offset: number }) {
    // The top and right borders cover the half that starts 45 degrees before the top.
    return <View style={[styles.circle, styles.arc, { left: offset, transform: [{ rotate: `${turn + 45}deg` }] }]} />;
}

const styles = StyleSheet.create({
    ring: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
    circle: { position: 'absolute', top: 0, left: 0, width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: WIDTH },
    track: { borderColor: colors.onPrimaryTrack },
    arc: { borderColor: 'transparent', borderTopColor: colors.protein, borderRightColor: colors.protein },
    half: { position: 'absolute', top: 0, width: SIZE / 2, height: SIZE, overflow: 'hidden' },
    rightHalf: { left: SIZE / 2 },
    leftHalf: { left: 0 },
});
