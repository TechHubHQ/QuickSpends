import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Transaction } from "../hooks/useTransactions";
import { useTheme } from "../theme/ThemeContext";
import { getSafeIconName } from "../utils/iconMapping";
import { QSTransactionIndicators } from "./QSTransactionIndicators";

interface QSDetailTransactionRowProps {
  transaction: Transaction;
  onPress?: () => void;
  hideTrip?: boolean;
  categoryFallback?: string;
  transferAsExpense?: boolean;
}

export function QSDetailTransactionRow({
  transaction,
  onPress,
  hideTrip = false,
  categoryFallback = "Transaction",
  transferAsExpense = false,
}: QSDetailTransactionRowProps) {
  const { theme } = useTheme();
  const isIncome = transaction.type === "income";
  const isExpense = transaction.type === "expense" || (transaction.type === "transfer" && transferAsExpense);
  const color = transaction.category_color || theme.colors.primary;
  const amount = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.abs(transaction.amount));
  const content = (
    <>
      <View style={styles.left}>
        <View style={[styles.icon, { backgroundColor: `${color}15` }]}>
          <MaterialCommunityIcons name={getSafeIconName(transaction.category_icon || "receipt")} size={22} color={color} />
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, { color: theme.colors.text }]} numberOfLines={1}>
            {transaction.name || transaction.description || transaction.category_name || "Transaction"}
          </Text>
          <View style={styles.metadata}>
            <Text style={[styles.date, { color: theme.colors.textSecondary }]} numberOfLines={1}>
              {transaction.category_name || categoryFallback} · {transaction.account_name || "Account"} · {new Date(transaction.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            </Text>
            <QSTransactionIndicators
              tripId={transaction.trip_id}
              savingsId={transaction.savings_id}
              loanId={transaction.loan_id}
              hideTrip={hideTrip}
            />
          </View>
        </View>
      </View>
      <Text style={[styles.amount, { color: isIncome ? theme.colors.success : isExpense ? theme.colors.error : theme.colors.text }]}>
        {isIncome ? "+" : isExpense ? "-" : ""}{amount}
      </Text>
    </>
  );

  if (!onPress) return <View style={styles.row}>{content}</View>;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8, paddingHorizontal: 4 },
  left: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, marginRight: 10 },
  icon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  info: { gap: 2, flex: 1, minWidth: 0 },
  name: { fontSize: 14, fontWeight: "600", marginRight: 8 },
  metadata: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 },
  date: { fontSize: 11, flexShrink: 1 },
  amount: { fontSize: 14, fontWeight: "700" },
});
