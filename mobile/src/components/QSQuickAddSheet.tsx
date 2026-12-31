import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { QSBottomSheet } from "./QSBottomSheet";
import { useTheme } from "../theme/ThemeContext";

export function QSQuickAddSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const router = useRouter();
  const { theme } = useTheme();

  const openRoute = (route: "/add-transaction" | "/setup-account") => {
    onClose();
    setTimeout(() => router.push(route), 220);
  };

  const actions = [
    { label: "Add transaction", detail: "Record income, spending, or a transfer", icon: "receipt-text-plus", route: "/add-transaction" as const, color: theme.colors.primary },
    { label: "Add account", detail: "Add a bank, card, wallet, or shared account", icon: "bank-plus", route: "/setup-account" as const, color: theme.colors.success },
  ];

  return (
    <QSBottomSheet visible={visible} onClose={onClose} title="Create new" variant="bottom">
      <View style={{ gap: 6, paddingBottom: 4 }}>
        {actions.map((action) => (
          <Pressable
            key={action.route}
            onPress={() => openRoute(action.route)}
            accessibilityRole="button"
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 10,
              paddingHorizontal: 11,
              paddingVertical: 9,
              borderRadius: 13,
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.border,
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <View style={{ width: 34, height: 34, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: `${action.color}18` }}>
              <MaterialCommunityIcons name={action.icon as never} size={18} color={action.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.colors.text, fontSize: 13, fontWeight: "700" }}>{action.label}</Text>
              <Text numberOfLines={1} style={{ color: theme.colors.textSecondary, fontSize: 10, marginTop: 2 }}>{action.detail}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={18} color={theme.colors.textTertiary} />
          </Pressable>
        ))}
      </View>
    </QSBottomSheet>
  );
}
