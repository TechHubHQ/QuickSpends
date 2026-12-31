import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createStyles } from "../styles/components/QSTabBar.styles";
import { useTheme } from "../theme/ThemeContext";
import { QSQuickAddSheet } from "./QSQuickAddSheet";

const TAB_BAR_HEIGHT = 70;

export default function CustomTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
    const { theme } = useTheme();
    const isDark = theme.isDark;
    const insets = useSafeAreaInsets();
    const styles = createStyles(theme.colors, isDark);
    const [showQuickAdd, setShowQuickAdd] = useState(false);

    const bottomOffset = Math.max(insets.bottom, 8) + 10;

    const visibleRoutes = state.routes.filter(r => r.name !== 'accounts');

    return (
        <View style={[styles.container, { height: TAB_BAR_HEIGHT, bottom: bottomOffset }]}>
            <View style={styles.tabsContainer}>
                {visibleRoutes.map((route, index) => {
                    const { options } = descriptors[route.key];
                    const label = options.tabBarLabel !== undefined
                        ? options.tabBarLabel
                        : options.title !== undefined
                            ? options.title
                            : route.name;

                    const isFocused = state.routes[state.index]?.key === route.key;
                    const displayLabel = label;

                    const onPress = () => {
                        const event = emitter.emit({
                            type: 'tabPress',
                            target: route.key,
                            canPreventDefault: true,
                        });

                        if (!isFocused && !event.defaultPrevented) {
                            navigateToTab(route.key);
                        }
                    };

                    const getIcon = (name: string) => {
                        switch (name.toLowerCase()) {
                            case 'home': return "home";
                            case 'analytics': return "chart-bar";
                            case 'portfolio': return "briefcase-variant-outline";
                            case 'settings': return "cog";
                            default: return "circle";
                        }
                    };

                    const tab = (
                        <Pressable
                            key={route.key}
                            onPress={onPress}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: isFocused }}
                            accessibilityLabel={String(displayLabel)}
                            style={({ pressed }) => [
                                styles.tabItem,
                                pressed && { opacity: 0.7 }
                            ]}
                        >
                            <MaterialCommunityIcons
                                name={getIcon(route.name) as any}
                                size={24}
                                color={isFocused ? theme.colors.primary : (isDark ? "#9FB3C8" : "#64748B")}
                            />
                            <Text style={[
                                styles.tabLabel,
                                { color: isFocused ? theme.colors.primary : (isDark ? "#9FB3C8" : "#64748B") }
                            ]}>
                                {displayLabel as string}
                            </Text>
                        </Pressable>
                    );

                    return index === 1 ? <React.Fragment key={route.key}>{tab}<Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Add"
                        style={({ pressed }) => [styles.fab, { backgroundColor: theme.colors.primary }, pressed && { opacity: 0.85 }]}
                        onPress={() => setShowQuickAdd(true)}
                    ><MaterialCommunityIcons name="plus" size={25} color={theme.colors.onPrimary} /></Pressable></React.Fragment> : tab;
                })}
            </View>
            <QSQuickAddSheet visible={showQuickAdd} onClose={() => setShowQuickAdd(false)} />
        </View>
    );
}


