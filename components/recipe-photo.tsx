import colors from '@/constants/studio-colors.json';
import { imageUrl, isBackendImage } from '@/src/lib/api-client';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

type RecipePhotoProps = {
    image?: string;
    recipeName: string;
    /** Sets the size and corners. */
    style: StyleProp<ViewStyle>;
    iconSize: number;
    /** Say on the photo that it is not of the real dish. Leave out where the text would not fit. */
    captioned?: boolean;
};

/** A new photo is usually ready in ten seconds. After the last wait, the placeholder stays. */
const RETRY_DELAYS_MS = [4_000, 4_000, 6_000, 15_000, 30_000];

/** A recipe's generated photo, over a neutral placeholder that shows until it loads. */
export function RecipePhoto({ image, recipeName, style, iconSize, captioned = false }: RecipePhotoProps) {
    const source = image?.trim();
    return (
        <View style={[styles.placeholder, style]}>
            <Ionicons name="restaurant-outline" size={iconSize} color={colors.primary} />
            {source ? <LoadedPhoto key={source} image={source} recipeName={recipeName} captioned={captioned} /> : null}
        </View>
    );
}

function LoadedPhoto({ image, recipeName, captioned }: { image: string; recipeName: string; captioned: boolean }) {
    const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading');
    const [attempt, setAttempt] = useState(0);
    const retryDelay = isBackendImage(image) ? RETRY_DELAYS_MS[attempt] : undefined;

    useEffect(() => {
        if (state !== 'failed' || retryDelay === undefined) return;
        const timer = setTimeout(() => {
            setAttempt(attempt + 1);
            setState('loading');
        }, retryDelay);
        return () => clearTimeout(timer);
    }, [state, attempt, retryDelay]);

    if (state === 'failed') return null;
    return (
        <>
            <Image source={{ uri: imageUrl(image) }} accessibilityLabel={`Illustration of ${recipeName}`} style={styles.photo}
                onLoad={() => setState('loaded')} onError={() => setState('failed')} />
            {captioned && state === 'loaded' ? (
                // The photo's own label already says this to a screen reader.
                <View style={styles.caption} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <Text className="text-caption font-semibold text-studio-main">AI illustration</Text>
                </View>
            ) : null}
        </>
    );
}

const styles = StyleSheet.create({
    placeholder: { backgroundColor: colors.soft, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
    photo: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
    caption: { position: 'absolute', right: 12, bottom: 12, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: colors.card },
});
