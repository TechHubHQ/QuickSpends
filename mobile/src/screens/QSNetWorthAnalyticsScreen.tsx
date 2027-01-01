import { MaterialCommunityIcons } from "@expo/vector-icons";
import { format } from "date-fns";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StatusBar, Text, Pressable, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Polygon, Polyline } from "react-native-svg";
import { PieChart } from "react-native-gifted-charts";
import { useAccounts } from "../hooks/useAccounts";
import { CashFlowData, CategorySpending, NeedsWantsSavingsData, NetWorthData, useAnalytics } from "../hooks/useAnalytics";
import { useSavings } from "../hooks/useSavings";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../theme/ThemeContext";

type Point = { value: number; label?: string };
function TrendLine({ values, width, height, color, fill, grid, minValue, maxValue }: { values: Point[]; width: number; height: number; color: string; fill: string; grid: string; minValue?: number; maxValue?: number }) {
  const points = useMemo(() => {
    const nums = values.map((item) => Number(item.value) || 0);
    const min = minValue ?? Math.min(...nums, 0);
    const max = maxValue ?? Math.max(...nums, 1);
    const span = Math.max(max - min, 1);
    return nums.map((value, index) => ({
      x: 7 + (index * (width - 14)) / Math.max(nums.length - 1, 1),
      y: height - 13 - ((value - min) / span) * (height - 25),
    }));
  }, [values, width, height, minValue, maxValue]);
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = points.length ? `7,${height - 13} ${line} ${width - 7},${height - 13}` : "";
  return (
    <Svg width={width} height={height}>
      <Polyline points={`0,20 ${width},20`} stroke={grid} strokeWidth="1" strokeDasharray="3 5" />
      <Polyline points={`0,${height / 2} ${width},${height / 2}`} stroke={grid} strokeWidth="1" strokeDasharray="3 5" />
      <Polyline points={`0,${height - 13} ${width},${height - 13}`} stroke={grid} strokeWidth="1" />
      {points.length > 1 && <Polygon points={area} fill={fill} opacity={0.16} />}
      <Polyline points={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((point, index) => <Circle key={index} cx={point.x} cy={point.y} r={index === points.length - 1 ? 4 : 3} fill={color} stroke={grid} strokeWidth="2" />)}
    </Svg>
  );
}

export default function QSNetWorthAnalyticsScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { width: screenWidth } = useWindowDimensions();
  const { user } = useAuth();
  const userId = user?.id;
  const { getNetWorth, getCashFlow, getSpendingByCategory, getNeedsWantsSavings, getMerchantSpending } = useAnalytics();
  const { getAccountsByUser } = useAccounts();
  const { getSavingsGoals } = useSavings();
  const [rangeDays, setRangeDays] = useState(180);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [netWorth, setNetWorth] = useState<NetWorthData | null>(null);
  const [cashFlow, setCashFlow] = useState<CashFlowData[]>([]);
  const [categories, setCategories] = useState<CategorySpending[]>([]);
  const [nws, setNws] = useState<NeedsWantsSavingsData | null>(null);
  const [topMerchant, setTopMerchant] = useState<{ merchant_name: string; count: number } | null>(null);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [savings, setSavings] = useState<any[]>([]);

  const fetchData = useCallback(async () => {
    if (!userId) return;
    setRefreshing(true);
    setLoadError(false);
    const options = { type: "days" as const, days: rangeDays };
    try {
      const [net, flow, spending, needsWants, merchants, userAccounts, goals] = await Promise.all([
        getNetWorth(userId, options),
        getCashFlow(userId, options),
        getSpendingByCategory(userId, options),
        getNeedsWantsSavings(userId, options),
        getMerchantSpending(userId, options),
        getAccountsByUser(userId),
        getSavingsGoals(userId),
      ]);
      setNetWorth(net);
      setCashFlow(flow || []);
      setCategories(spending || []);
      setNws(needsWants);
      setTopMerchant(merchants?.[0] ? { merchant_name: merchants[0].merchant_name, count: merchants[0].count } : null);
      setAccounts(userAccounts || []);
      setSavings(goals || []);
    } catch (error) {
      console.error("Could not load analytics", error);
      setLoadError(true);
    } finally {
      setRefreshing(false);
    }
  }, [userId, rangeDays, getNetWorth, getCashFlow, getSpendingByCategory, getNeedsWantsSavings, getMerchantSpending, getAccountsByUser, getSavingsGoals]);

  useFocusEffect(useCallback(() => { fetchData(); }, [fetchData]));

  const colors = theme.isDark ? {
    background: "#060D1A", surface: "#0F1D33", surfaceLow: "#0B1526", border: "#253B5E",
    text: "#F1F5F9", secondary: "#94A3B8", primary: "#38BDF8", positive: "#34D399",
    expense: "#FDA4AF", tertiary: "#A5B4FC", pending: "#FBBF24", grid: "#253B5E",
  } : {
    background: "#F1F5F9", surface: "#FFFFFF", surfaceLow: "#E2E8F0", border: "#CBD5E1",
    text: "#0F172A", secondary: "#475569", primary: "#1D4ED8", positive: "#047857",
    expense: "#BE123C", tertiary: "#4338CA", pending: "#B45309", grid: "#CBD5E1",
  };
  const money = (value: number) => `₹${Math.round(value || 0).toLocaleString("en-IN")}`;
  const chartWidth = Math.max(250, Math.min(screenWidth - 76, 520));
  const income = cashFlow.reduce((sum, item) => sum + item.income, 0);
  const spent = cashFlow.reduce((sum, item) => sum + item.expense, 0);
  const netSaved = income - spent;
  const cashAssets = accounts.filter((account) => account.type === "bank" || account.type === "cash" || (account.type === "card" && account.card_type === "debit")).reduce((sum, account) => sum + Math.max(0, Number(account.balance) || 0), 0);
  const investmentAssets = savings.filter((goal) => goal.is_investment && goal.include_in_net_worth).reduce((sum, goal) => sum + (Number(goal.current_amount) || 0), 0);
  const otherAssets = Math.max(0, (netWorth?.totalAssets || 0) - cashAssets - investmentAssets);
  const assetMix = [
    { name: "Bank & cash", value: cashAssets, color: colors.primary },
    { name: "Investments", value: investmentAssets, color: colors.positive },
    { name: "Savings & other", value: otherAssets, color: colors.tertiary },
  ].filter((item) => item.value > 0);
  const totalAssetMix = assetMix.reduce((sum, item) => sum + item.value, 0) || 1;
  const nwsTotal = nws ? nws.needs + nws.wants + nws.savings : 0;
  const nwsValues = nwsTotal > 0 ? [nws!.needs / nwsTotal, nws!.wants / nwsTotal, nws!.savings / nwsTotal] : [0, 0, 0];
  const cardStyle = { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 20, padding: 16, gap: 13 } as const;
  const labelStyle = { color: colors.secondary, fontSize: 12 } as const;
  const titleStyle = { color: colors.text, fontSize: 16, fontWeight: "700" as const };

  const displayedCashFlow = cashFlow.slice(-12);
  const monthLabels = displayedCashFlow.map((item, index) => index % 2 === 0 || index === displayedCashFlow.length - 1 ? item.date : "");
  const netWorthSeries = netWorth?.history.slice(-13).map((item) => ({ value: item.value, label: item.label })) || [];
  const incomeSeries = displayedCashFlow.map((item) => ({ value: item.income }));
  const spentSeries = displayedCashFlow.map((item) => ({ value: item.expense }));
  const highestFlow = Math.max(1, ...incomeSeries.map((item) => item.value), ...spentSeries.map((item) => item.value));

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar barStyle={theme.isDark ? "light-content" : "dark-content"} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 128, paddingTop: 8, gap: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchData} tintColor={colors.primary} />}
      >
        <View style={{ paddingHorizontal: 20, paddingVertical: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surfaceLow, borderColor: colors.border, borderWidth: 1, alignItems: "center", justifyContent: "center" }}>
              <Text style={{ color: colors.primary, fontSize: 17, fontWeight: "700" }}>{user?.username?.slice(0, 1).toUpperCase() || "A"}</Text>
            </View>
            <View>
              <Text style={{ color: colors.secondary, fontSize: 12 }}>Insights</Text>
              <Text style={{ color: colors.text, fontSize: 24, fontWeight: "700", letterSpacing: -0.5 }}>Analytics</Text>
            </View>
          </View>
          <View style={{ backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 12, paddingVertical: 9, flexDirection: "row", alignItems: "center", gap: 7 }}>
            <Text style={{ color: colors.text, fontSize: 12, fontWeight: "600" }}>{format(new Date(), "MMM yyyy")}</Text>
            <MaterialCommunityIcons name="chevron-down" size={16} color={colors.secondary} />
          </View>
        </View>

        {loadError && <Pressable onPress={fetchData} accessibilityRole="button" style={{ marginHorizontal: 20 }}><Text style={{ color: colors.expense, textAlign: "center" }}>Could not load analytics. Tap to retry.</Text></Pressable>}

        <View style={[cardStyle, { marginHorizontal: 20 }]}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={labelStyle}>Net worth</Text>
              <Text style={{ color: colors.text, fontSize: 28, fontWeight: "700", letterSpacing: -0.8, marginTop: 2 }}>{money(netWorth?.netWorth || 0)}</Text>
            </View>
            <View style={{ backgroundColor: netWorth?.trend === "down" ? colors.expense + "22" : colors.positive + "22", borderRadius: 14, paddingHorizontal: 9, paddingVertical: 5 }}>
              <Text style={{ color: netWorth?.trend === "down" ? colors.expense : colors.positive, fontSize: 11, fontWeight: "700" }}>{netWorth?.trend === "down" ? "−" : "+"}{netWorth?.changePercentage.toFixed(1) || "0.0"}% ({Math.round(rangeDays / 30)}M)</Text>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: 7 }}>
            {[90, 180, 365].map((days) => {
              const active = rangeDays === days;
              return <Pressable key={days} onPress={() => setRangeDays(days)} style={{ backgroundColor: active ? colors.primary : colors.surfaceLow, borderWidth: 1, borderColor: active ? colors.primary : colors.border, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 5 }}><Text style={{ color: active ? (theme.isDark ? "#060D1A" : "#FFFFFF") : colors.secondary, fontSize: 11, fontWeight: "600" }}>{days === 90 ? "3M" : days === 180 ? "6M" : "1Y"}</Text></Pressable>;
            })}
          </View>
          {netWorthSeries.length > 1 ? <TrendLine values={netWorthSeries} width={chartWidth} height={112} color={colors.primary} fill={colors.primary} grid={colors.grid} /> : <Text style={[labelStyle, { paddingVertical: 20, textAlign: "center" }]}>Add accounts and transactions to build your net worth trend.</Text>}
          {netWorthSeries.length > 0 && <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: -8 }}>{netWorthSeries.map((point, index) => <Text key={`${point.label}-${index}`} style={{ color: index === netWorthSeries.length - 1 ? colors.text : colors.secondary, fontSize: 10 }}>{point.label}</Text>)}</View>}
        </View>

        <View style={[cardStyle, { marginHorizontal: 20 }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={titleStyle}>Cash flow</Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.positive }} /><Text style={labelStyle}>Income</Text></View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.expense }} /><Text style={labelStyle}>Spent</Text></View>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: 7 }}>
            {[{ label: "Inflow", value: income, color: colors.positive }, { label: "Outflow", value: spent, color: colors.expense }, { label: "Net saved", value: netSaved, color: colors.primary }].map((item) => (
              <View key={item.label} style={{ flex: 1, minWidth: 0, backgroundColor: colors.surfaceLow, borderRadius: 13, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 9, paddingVertical: 8 }}>
                <Text numberOfLines={1} style={{ color: colors.secondary, fontSize: 10 }}>{item.label}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: item.color, fontSize: 13, fontWeight: "700", marginTop: 3 }}>{item.value < 0 ? "−" : item.label === "Net saved" ? "+" : ""}{money(Math.abs(item.value))}</Text>
              </View>
            ))}
          </View>
          {cashFlow.length > 1 ? <View style={{ height: 116, justifyContent: "center" }}>
            <TrendLine values={incomeSeries} width={chartWidth} height={108} color={colors.positive} fill={colors.positive} grid={colors.grid} maxValue={highestFlow} />
            <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 4 }}><TrendLine values={spentSeries} width={chartWidth} height={108} color={colors.expense} fill={colors.expense} grid="transparent" maxValue={highestFlow} /></View>
          </View> : <Text style={[labelStyle, { paddingVertical: 14, textAlign: "center" }]}>Cash flow history will appear as transactions are added.</Text>}
          {monthLabels.length > 0 && <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: -8 }}>{monthLabels.map((label, index) => <Text key={`${label}-${index}`} style={{ color: index === monthLabels.length - 1 ? colors.text : colors.secondary, fontSize: 10 }}>{label}</Text>)}</View>}
        </View>

        <View style={[cardStyle, { marginHorizontal: 20 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={titleStyle}>Spending by category</Text>
            <Pressable onPress={() => router.push("/transactions")} hitSlop={8}><Text style={{ color: colors.primary, fontSize: 12, fontWeight: "600" }}>View all</Text></Pressable>
          </View>
          {categories.length > 0 ? <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ width: 120, alignItems: "center", justifyContent: "center" }}>
              <PieChart data={categories.slice(0, 6).map((category) => ({ value: category.total, color: category.category_color || colors.primary }))} donut radius={58} innerRadius={40} innerCircleColor={colors.surface} isAnimated animationDuration={500} centerLabelComponent={() => <View style={{ alignItems: "center" }}><Text style={{ color: colors.text, fontSize: 14, fontWeight: "700" }}>{money(categories.reduce((sum, category) => sum + category.total, 0))}</Text><Text style={{ color: colors.secondary, fontSize: 9 }}>Spent</Text></View>} />
            </View>
            <View style={{ flex: 1, gap: 8 }}>
              {categories.slice(0, 5).map((category) => <Pressable key={category.category_id} onPress={() => router.push({ pathname: "/transactions", params: { categoryId: category.category_id, dateDays: String(rangeDays) } })} style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: category.category_color || colors.primary }} />
                <Text numberOfLines={1} style={{ flex: 1, color: colors.text, fontSize: 12 }}>{category.category_name}</Text>
                <Text style={{ color: colors.secondary, fontSize: 11, fontWeight: "600" }}>{Math.round(category.percentage)}%</Text>
              </Pressable>)}
            </View>
          </View> : <Text style={[labelStyle, { textAlign: "center", paddingVertical: 15 }]}>No spending in this period yet.</Text>}
        </View>

        <View style={[cardStyle, { marginHorizontal: 20 }]}>
          <Text style={titleStyle}>Net worth mix</Text>
          <View style={{ flexDirection: "row", height: 10, borderRadius: 8, overflow: "hidden", backgroundColor: colors.surfaceLow }}>
            {assetMix.map((item) => <View key={item.name} style={{ width: `${(item.value / totalAssetMix) * 100}%`, backgroundColor: item.color }} />)}
          </View>
          <View style={{ gap: 8 }}>
            {assetMix.map((item) => <View key={item.name} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: item.color }} />
              <Text style={{ color: colors.text, fontSize: 12, flex: 1 }}>{item.name}</Text>
              <Text style={{ color: colors.text, fontSize: 12, fontWeight: "600" }}>{Math.round((item.value / totalAssetMix) * 100)}%</Text>
            </View>)}
          </View>
        </View>

        <Pressable onPress={() => router.push("/transactions")} style={[cardStyle, { marginHorizontal: 20 }]}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={titleStyle}>Needs · Wants · Savings</Text>
            <Text style={labelStyle}>{nwsValues.map((value) => `${Math.round(value * 100)}%`).join(" · ")}</Text>
          </View>
          <View style={{ height: 10, borderRadius: 8, overflow: "hidden", flexDirection: "row", backgroundColor: colors.surfaceLow, gap: 1 }}>
            <View style={{ width: `${nwsValues[0] * 100}%`, backgroundColor: colors.primary }} />
            <View style={{ width: `${nwsValues[1] * 100}%`, backgroundColor: colors.expense }} />
            <View style={{ width: `${nwsValues[2] * 100}%`, backgroundColor: colors.positive }} />
          </View>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text numberOfLines={1} style={{ ...labelStyle, flex: 1 }}>{topMerchant ? `Top merchant: ${topMerchant.merchant_name} (${topMerchant.count} visits)` : "Your spending pattern appears here."}</Text>
            <Text style={{ color: colors.primary, fontSize: 12, fontWeight: "600", marginLeft: 8 }}>Inspect</Text>
          </View>
        </Pressable>
      </ScrollView>
    </View>
  );
}
