import colors from '@/constants/studio-colors.json';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TAB_BAR_HEIGHT = 60;

export default function Layout() {
    const insets = useSafeAreaInsets();
    return (
        // A page can open one in another tab, such as the plan from Recipes. Going back then returns to the tab it came from.
        <Tabs backBehavior="history" screenOptions={{
            headerShown: false,
            tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: TAB_BAR_HEIGHT + insets.bottom },
            tabBarLabel: TabLabel,
        }}>
            <Tabs.Screen name="home" options={{ title: 'Today', tabBarIcon: tabIcon('home-outline') }} />
            <Tabs.Screen name="recipes" options={{ title: 'Recipes', tabBarIcon: tabIcon('book-outline') }} />
            <Tabs.Screen name="(setup)" options={{ title: 'Prep', tabBarIcon: tabIcon('calendar-outline') }} />
            <Tabs.Screen name="plan" options={{
                title: 'Groceries',
                // A tab press opens the current saved plan, even after viewing an older linked plan.
                href: { pathname: '/(app)/(tabs)/plan', params: { generationId: '' } },
                tabBarIcon: tabIcon('bag-outline'),
            }} />
            <Tabs.Screen name="index" options={{ href: null }} />
        </Tabs>
    );
}

const tabColor = (focused: boolean) => focused ? colors.primary : colors.textMuted;

function tabIcon(name: ComponentProps<typeof Ionicons>['name']) {
    return function TabIcon({ focused }: { focused: boolean }) {
        return (
            <View className={`w-14 h-7 rounded-full items-center justify-center ${focused ? 'bg-studio-soft' : ''}`}>
                <Ionicons name={name} size={22} color={tabColor(focused)} />
            </View>
        );
    };
}

function TabLabel({ focused, children }: { focused: boolean; children: string }) {
    return <Text style={{ color: tabColor(focused), fontSize: 12, lineHeight: 16, fontWeight: focused ? '700' : '500' }}>{children}</Text>;
}
