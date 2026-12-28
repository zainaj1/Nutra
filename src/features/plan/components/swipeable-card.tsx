import { useEffect, useRef, type PropsWithChildren } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Decision } from '../api/plan-api';
import { decisionForSwipe } from '../domain/swipe-decision';
import { SwipeStamp } from './swipe-stamp';

const RETURN_MS = 180;
const THROW_MS = 210;
const DEGREES_PER_POINT = 0.048;
const VERTICAL_FOLLOW = 0.14;
/** Sideways travel before the card moves, and vertical travel that leaves the drag to the page's scrolling. */
const START_OFFSET = 12;
const SCROLL_OFFSET = 12;
/** Long enough for the page to replace the card first. */
const RECOVER_DELAY_MS = 300;

type SwipeableCardProps = PropsWithChildren<{
    onAccept: () => void;
    onSkip: () => void;
    /** Otherwise the card returns to its place after a swipe to the left. */
    canSkip: boolean;
}>;

/** Lets a card be swiped right to accept or left to skip. A shortcut only: the page must also show buttons. */
export function SwipeableCard({ onAccept, onSkip, canSkip, children }: SwipeableCardProps) {
    const { width } = useWindowDimensions();
    const isMotionReduced = useReducedMotion();
    const offsetX = useSharedValue(0);
    const offsetY = useSharedValue(0);
    const isThrown = useSharedValue(false);
    const isMounted = useRef(false);

    useEffect(() => {
        isMounted.current = true;
        return () => { isMounted.current = false; };
    }, []);

    function decide(decision: Decision) {
        // A button pressed while the card flew away has already decided, and the page has replaced this card.
        if (!isMounted.current) return;
        if (decision === 'accept') onAccept();
        else onSkip();
        // Brings the card back if the request failed so fast that the page never replaced it.
        offsetX.set(withDelay(RECOVER_DELAY_MS, withTiming(0, { duration: RETURN_MS })));
        offsetY.set(0);
        isThrown.set(false);
    }

    function release(x: number, y: number, isCanceled: boolean) {
        const decision = isCanceled ? undefined : decisionForSwipe(x, y);
        if (!decision || (decision === 'reject' && !canSkip)) {
            offsetX.set(withTiming(0, { duration: RETURN_MS }));
            offsetY.set(withTiming(0, { duration: RETURN_MS }));
            return;
        }
        if (isMotionReduced) {
            decide(decision);
            return;
        }
        isThrown.set(true);
        const target = decision === 'accept' ? width * 1.4 : -width * 1.4;
        offsetX.set(withTiming(target, { duration: THROW_MS }, () => {
            'worklet';
            scheduleOnRN(decide, decision);
        }));
    }

    const pan = usePanGesture({
        // Lets a finger on the card scroll the page in a browser. It belongs on `GestureDetector`, but
        // react-native-gesture-handler 3.3.0 forgets it there whenever the gesture changes.
        // @ts-expect-error The gesture reads this setting, but its types leave it out.
        touchAction: 'pan-y',
        testID: 'recipe-swipe',
        activeOffsetX: [-START_OFFSET, START_OFFSET],
        failOffsetY: [-SCROLL_OFFSET, SCROLL_OFFSET],
        onUpdate: event => {
            'worklet';
            if (isThrown.get()) return;
            offsetX.set(event.translationX);
            offsetY.set(event.translationY);
        },
        onDeactivate: event => {
            'worklet';
            if (isThrown.get()) return;
            scheduleOnRN(release, event.translationX, event.translationY, event.canceled);
        },
    });

    const cardStyle = useAnimatedStyle(() => ({
        transform: isMotionReduced ? [] : [
            { translateX: offsetX.get() },
            { translateY: offsetY.get() * VERTICAL_FOLLOW },
            { rotate: `${offsetX.get() * DEGREES_PER_POINT}deg` },
        ],
    }));

    return (
        <GestureDetector gesture={pan}>
            <Animated.View style={[styles.card, cardStyle]}>
                {children}
                <SwipeStamp decision="accept" offsetX={offsetX} />
                {canSkip && <SwipeStamp decision="reject" offsetX={offsetX} />}
            </Animated.View>
        </GestureDetector>
    );
}

const styles = StyleSheet.create({ card: { width: '100%' } });
