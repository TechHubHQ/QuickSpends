import { MaterialCommunityIcons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../theme/ThemeContext";
import { QSQuickAddSheet } from "./QSQuickAddSheet";

const NAV_PATHS = new Set(["/transactions", "/trips", "/events", "/analytics-net-worth"]);

export default function QSRouteBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  if (!NAV_PATHS.has(pathname)) return null;
  const selectedTab = pathname === "/analytics-net-worth" ? "analytics" : pathname === "/transactions" || pathname === "/trips" || pathname === "/events" ? "home" : pathname.split("/").pop();
  const tabs = [
    { title: "Home", icon: "home", route: "/(tabs)/home" },
    { title: "Analytics", icon: "chart-bar", route: "/(tabs)/analytics" },
    { title: "Portfolio", icon: "briefcase-variant-outline", route: "/(tabs)/portfolio" },
    { title: "Settings", icon: "cog", route: "/(tabs)/settings" },
  ] as const;
  const go = (route: string) => router.push(route as never);
  return <>
    <View style={{ position: "absolute", left: 16, right: 16, bottom: Math.max(insets.bottom, 8) + 10, height: 70, flexDirection: "row", alignItems: "center", paddingHorizontal: 8, backgroundColor: theme.isDark ? "rgba(15,29,51,0.96)" : "rgba(255,255,255,0.97)", borderWidth: 1, borderColor: theme.isDark ? "#38578A" : theme.colors.border, borderRadius: 24, zIndex: 30, elevation: 12, shadowColor: "#020817", shadowOffset: { width: 0, height: 8 }, shadowOpacity: theme.isDark ? 0.32 : 0.14, shadowRadius: 18 }}>
      {tabs.slice(0, 2).map((tab) => <Pressable key={tab.title} onPress={() => go(tab.route)} accessibilityRole="tab" accessibilityLabel={tab.title} style={{ flex: 1, alignItems: "center", justifyContent: "center", height: 70, gap: 3 }}><MaterialCommunityIcons name={tab.icon as never} size={22} color={selectedTab === tab.title.toLowerCase() ? theme.colors.primary : theme.colors.textSecondary} /><Text style={{ color: selectedTab === tab.title.toLowerCase() ? theme.colors.primary : theme.colors.textSecondary, fontSize: 10, fontWeight: "600" }}>{tab.title}</Text></Pressable>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Add" onPress={() => setShowQuickAdd(true)} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: theme.colors.primary, alignItems: "center", justifyContent: "center" }}><MaterialCommunityIcons name="plus" size={25} color={theme.colors.onPrimary} /></View></Pressable>
      {tabs.slice(2).map((tab) => <Pressable key={tab.title} onPress={() => go(tab.route)} accessibilityRole="tab" accessibilityLabel={tab.title} style={{ flex: 1, alignItems: "center", justifyContent: "center", height: 70, gap: 3 }}><MaterialCommunityIcons name={tab.icon as never} size={22} color={selectedTab === tab.title.toLowerCase() ? theme.colors.primary : theme.colors.textSecondary} /><Text style={{ color: selectedTab === tab.title.toLowerCase() ? theme.colors.primary : theme.colors.textSecondary, fontSize: 10, fontWeight: "600" }}>{tab.title}</Text></Pressable>)}
    </View>
    <QSQuickAddSheet visible={showQuickAdd} onClose={() => setShowQuickAdd(false)} />
  </>;
}
