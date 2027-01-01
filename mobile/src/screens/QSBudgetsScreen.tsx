import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { QSHeader } from "../components/QSHeader";
import { useAuth } from "../context/AuthContext";
import { Budget, useBudgets } from "../hooks/useBudgets";
import { useTheme } from "../theme/ThemeContext";
import { getSafeIconName } from "../utils/iconMapping";

const formatCurrency = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

export default function QSBudgetsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { user } = useAuth();
  const { getBudgetsWithSpending, error } = useBudgets();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBudgets = useCallback(async () => {
    if (!user?.id) {
      setBudgets([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      setBudgets(await getBudgetsWithSpending(user.id));
    } finally {
      setLoading(false);
    }
  }, [getBudgetsWithSpending, user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadBudgets();
    }, [loadBudgets]),
  );

  const newBudgetAction = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Create budget"
      onPress={() => router.push("/budget-creation")}
      style={({ pressed }) => ({
        height: 40,
        paddingHorizontal: 13,
        borderRadius: 999,
        backgroundColor: theme.colors.primary,
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      <MaterialCommunityIcons name="plus" size={18} color={theme.colors.onPrimary} />
      <Text style={{ color: theme.colors.onPrimary, fontSize: 12, fontWeight: "700" }}>New</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 130 }}>
        <QSHeader
          title="Budgets"
          showBack
          onBackPress={() => router.back()}
          rightElement={newBudgetAction}
          style={{ marginHorizontal: -20 }}
        />

        <Text style={{ color: theme.colors.textSecondary, fontSize: 13, marginTop: 8, marginBottom: 16 }}>
          {budgets.length} {budgets.length === 1 ? "budget" : "budgets"}
        </Text>

        {loading && budgets.length === 0 ? (
          <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 42 }} />
        ) : error ? (
          <View style={{ padding: 18, alignItems: "center", borderRadius: 16, backgroundColor: theme.colors.surface }}>
            <MaterialCommunityIcons name="alert-circle-outline" size={28} color={theme.colors.error} />
            <Text style={{ color: theme.colors.text, fontSize: 14, fontWeight: "600", marginTop: 8 }}>Could not load budgets</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12, textAlign: "center", marginTop: 4 }}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={loadBudgets} style={{ marginTop: 12, padding: 8 }}>
              <Text style={{ color: theme.colors.primary, fontSize: 13, fontWeight: "700" }}>Try again</Text>
            </Pressable>
          </View>
        ) : budgets.length === 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/budget-creation")}
            style={{
              minHeight: 170,
              padding: 20,
              alignItems: "center",
              justifyContent: "center",
              borderRadius: 20,
              backgroundColor: theme.colors.surface,
              borderWidth: 1,
              borderColor: theme.colors.border,
            }}
          >
            <MaterialCommunityIcons name="wallet-plus-outline" size={32} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700", marginTop: 10 }}>No budgets yet</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 4 }}>Tap to create your first budget</Text>
          </Pressable>
        ) : (
          budgets.map((budget) => {
            const amount = Number(budget.amount) || 0;
            const spent = Number(budget.spent) || 0;
            const overBudget = spent > amount;
            const progress = amount > 0 ? Math.min(100, Math.round((spent / amount) * 100)) : 0;
            const categoryColor = budget.category_color || theme.colors.primary;

            return (
              <Pressable
                key={budget.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/budget-details/[id]", params: { id: budget.id } })}
                style={({ pressed }) => ({
                  padding: 16,
                  marginBottom: 12,
                  borderRadius: 18,
                  backgroundColor: theme.colors.surface,
                  borderWidth: 1,
                  borderColor: theme.colors.border,
                  opacity: pressed ? 0.86 : 1,
                })}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <View style={{ width: 42, height: 42, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: `${categoryColor}20` }}>
                    <MaterialCommunityIcons name={getSafeIconName(budget.category_icon)} size={21} color={categoryColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>{budget.category_name}</Text>
                    <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                      {budget.period === "yearly" ? "Yearly" : "Monthly"} budget
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={22} color={theme.colors.textTertiary} />
                </View>

                <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 16 }}>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{formatCurrency(spent)} spent</Text>
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>of {formatCurrency(amount)}</Text>
                </View>
                <View style={{ height: 7, marginTop: 8, borderRadius: 99, overflow: "hidden", backgroundColor: `${categoryColor}20` }}>
                  <View style={{ width: `${progress}%`, height: "100%", borderRadius: 99, backgroundColor: overBudget ? theme.colors.error : categoryColor }} />
                </View>
                <Text style={{ color: overBudget ? theme.colors.error : theme.colors.textSecondary, fontSize: 12, marginTop: 8 }}>
                  {overBudget ? `${formatCurrency(spent - amount)} over budget` : `${formatCurrency(amount - spent)} remaining`}
                </Text>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}
