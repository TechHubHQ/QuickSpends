import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { QSHeader } from "../components/QSHeader";
import { useAuth } from "../context/AuthContext";
import { SavingsGoal, useSavings } from "../hooks/useSavings";
import { Transaction, useTransactions } from "../hooks/useTransactions";
import { useTheme } from "../theme/ThemeContext";

const money = (value: number) => `₹${Math.round(Number(value) || 0).toLocaleString("en-IN")}`;

export default function QSSavingsInvestmentsScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { getSavingsGoals, getSavingsProgress } = useSavings();
  const { getTransactionsBySaving } = useTransactions();
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [contributions, setContributions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const data = await getSavingsGoals(user.id);
      setGoals(data || []);
      const nested = await Promise.all((data || []).map((goal) => getTransactionsBySaving(goal.id)));
      setContributions(nested.flat().sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6));
    } finally { setLoading(false); }
  }, [user?.id, getSavingsGoals, getTransactionsBySaving]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const savings = useMemo(() => goals.filter((goal) => !goal.is_investment), [goals]);
  const investments = useMemo(() => goals.filter((goal) => goal.is_investment), [goals]);
  const totalInvested = investments.reduce((sum, goal) => sum + Number(goal.current_amount || 0), 0);
  const card = { backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 20 } as const;

  const goalCard = (goal: SavingsGoal, investment = false) => {
    const progress = getSavingsProgress(goal);
    return <View key={goal.id} style={[card, { padding: 16, marginBottom: 12 }]}>
      <Pressable onPress={() => router.push({ pathname: "/saving-details/[id]", params: { id: goal.id } })} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <View style={{ flex: 1 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{investment ? (goal.investment_type?.replaceAll("_", " ") || "Investment") : (goal.target_date ? `Target ${new Date(goal.target_date).toLocaleDateString("en-IN", { month: "short", year: "numeric" })}` : "Savings goal")}</Text><Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: "700", marginTop: 3 }}>{goal.name}</Text></View>
        <Text style={{ color: theme.colors.text, fontSize: 13, fontWeight: "700" }}>{Math.round(progress)}%</Text>
      </Pressable>
      <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 14 }}><Text style={{ color: theme.colors.text, fontSize: 24, fontWeight: "700" }}>{money(goal.current_amount)}</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>of {money(goal.target_amount)}</Text></View>
      <View style={{ height: 7, borderRadius: 99, overflow: "hidden", backgroundColor: "#1E3353", marginTop: 10 }}><View style={{ height: "100%", width: `${progress}%`, backgroundColor: investment ? theme.colors.success : theme.colors.primary, borderRadius: 99 }} /></View>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}><Pressable onPress={() => router.push({ pathname: "/add-transaction", params: { initialType: "income", savingsId: goal.id, initialName: investment ? `Contribution · ${goal.name}` : `Transfer · ${goal.name}` } })} style={{ flex: 1, backgroundColor: theme.colors.primary, borderRadius: 999, alignItems: "center", paddingVertical: 11 }}><Text style={{ color: theme.colors.onPrimary, fontSize: 13, fontWeight: "700" }}>Add contribution</Text></Pressable><Pressable onPress={() => router.push({ pathname: "/saving-details/[id]", params: { id: goal.id } })} style={{ paddingHorizontal: 16, borderRadius: 999, borderWidth: 1, borderColor: theme.colors.border, alignItems: "center", justifyContent: "center" }}><Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>Edit</Text></Pressable></View>
    </View>;
  };

  return <View style={{ flex: 1, backgroundColor: theme.colors.background }}><ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 130 }}><QSHeader title="Savings & investments" showBack onBackPress={() => router.back()} />
    {loading && goals.length === 0 ? <ActivityIndicator color={theme.colors.primary} style={{ marginTop: 50 }} /> : <>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4, marginBottom: 12 }}><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Savings goals</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{savings.length} active {savings.length === 1 ? "goal" : "goals"}</Text></View>
      {savings.length ? savings.map((goal) => goalCard(goal)) : <EmptyGoals investment={false} onPress={() => router.push("/add-saving")} />}
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12, marginBottom: 12 }}><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Investments</Text><Text style={{ color: theme.colors.success, fontSize: 12, fontWeight: "700" }}>{money(totalInvested)} total</Text></View>
      {investments.length ? investments.map((goal) => goalCard(goal, true)) : <EmptyGoals investment onPress={() => router.push({ pathname: "/add-saving", params: { investment: "true" } })} />}
      {contributions.length > 0 && <><Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 14, marginBottom: 10 }}>Recent contributions</Text><View style={[card, { overflow: "hidden" }]}>{contributions.map((tx, index) => <Pressable key={tx.id} onPress={() => router.push({ pathname: "/transaction-details", params: { transaction: JSON.stringify(tx) } })} style={{ paddingHorizontal: 15, paddingVertical: 13, borderBottomWidth: index === contributions.length - 1 ? 0 : 1, borderBottomColor: theme.colors.border, flexDirection: "row", alignItems: "center", gap: 10 }}><View style={{ flex: 1 }}><Text numberOfLines={1} style={{ color: theme.colors.text, fontSize: 13, fontWeight: "600" }}>{tx.name}</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 4 }}>{tx.account_name || "Account"} · {new Date(tx.date).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}</Text></View><Text style={{ color: theme.colors.info, fontWeight: "700", fontSize: 13 }}>{money(tx.amount)}</Text></Pressable>)}</View></>}
    </>}
  </ScrollView></View>;
}

function EmptyGoals({ investment, onPress }: { investment: boolean; onPress: () => void }) { const { theme } = useTheme(); return <Pressable onPress={onPress} style={{ minHeight: 112, padding: 18, marginBottom: 10, borderRadius: 20, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surface, alignItems: "center", justifyContent: "center", gap: 7 }}><MaterialCommunityIcons name={investment ? "chart-line" : "piggy-bank-outline"} size={25} color={theme.colors.primary} /><Text style={{ color: theme.colors.text, fontSize: 14, fontWeight: "700" }}>{investment ? "Add your first investment" : "Create a savings goal"}</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Track the balance and progress here</Text></Pressable>; }
