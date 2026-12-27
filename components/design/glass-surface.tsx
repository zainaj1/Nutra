import colors from '@/constants/studio-colors.json';
import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

// Glass is reserved for controls and small floating surfaces, keeping body copy
// on solid cards. Unsupported devices retain a readable frosted surface.
export default function GlassSurface({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
    // This setting is only exposed by iOS. On other platforms, use the
    // platform-appropriate fallback below without calling the native API.
    const [reduceTransparency, setReduceTransparency] = useState(Platform.OS === 'ios');
    useEffect(() => {
        if (Platform.OS !== 'ios') return;

        let active = true;
        let subscription: ReturnType<typeof AccessibilityInfo.addEventListener> | undefined;

        try {
            void AccessibilityInfo.isReduceTransparencyEnabled().then(value => {
                if (active) setReduceTransparency(value);
            }).catch(() => { });
            subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduceTransparency);
        } catch {
            // Keep the safe, opaque fallback if the native method is unavailable.
        }

        return () => {
            active = false;
            subscription?.remove();
        };
    }, []);

    let nativeGlass = false;
    if (Platform.OS === 'ios' && !reduceTransparency) {
        try { nativeGlass = isGlassEffectAPIAvailable() && isLiquidGlassAvailable(); } catch { /* Older native build. */ }
    }
    return (
        <View style={[styles.surface, style]}>
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                <GlassBackground nativeGlass={nativeGlass} canBlur={!reduceTransparency && Platform.OS !== 'android'} />
            </View>
            {children}
        </View>
    );
}

function GlassBackground({ nativeGlass, canBlur }: { nativeGlass: boolean; canBlur: boolean }) {
    if (nativeGlass) {
        return <GlassView style={StyleSheet.absoluteFill} glassEffectStyle="regular" colorScheme="light" tintColor={`${colors.soft}33`} />;
    }
    if (canBlur) return <BlurView style={StyleSheet.absoluteFill} tint="light" intensity={48} />;
    return <View style={[StyleSheet.absoluteFill, styles.solid]} />;
}

const styles = StyleSheet.create({
    surface: { borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', backgroundColor: 'rgba(255,255,255,0.45)' },
    solid: { backgroundColor: colors.cream },
});
