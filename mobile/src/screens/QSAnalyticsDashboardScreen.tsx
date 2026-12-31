import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StatusBar, Text, View, useWindowDimensions } from "react-native";
import Svg, { Circle, Polyline, Rect, Text as SvgText } from "react-native-svg";
import { PieChart } from "react-native-gifted-charts";
import { useAuth } from "../context/AuthContext";
import { QSHeader } from "../components/QSHeader";
import { CashFlowData, CategorySpending, NeedsWantsSavingsData, NetWorthData, useAnalytics } from "../hooks/useAnalytics";
import { useTheme } from "../theme/ThemeContext";
import { QSTabbedSection } from "../components/QSTabbedSection";

const money = (value: number) => `\u20B9${Math.round(value || 0).toLocaleString("en-IN")}`;

export default function QSAnalyticsDashboardScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { width } = useWindowDimensions();
  const { getNetWorth, getCashFlow, getSpendingByCategory, getNeedsWantsSavings, getMerchantSpending } = useAnalytics();
  const [rangeDays, setRangeDays] = useState(180);
  const [activeSection, setActiveSection] = useState("spending");
  const [selectedSpendingSlice, setSelectedSpendingSlice] = useState<number | null>(null);
  const [selectedFlowIndex, setSelectedFlowIndex] = useState<number | null>(null);
  const [selectedSpendMonthIndex, setSelectedSpendMonthIndex] = useState<number | null>(null);
  const [selectedNwsIndex, setSelectedNwsIndex] = useState<number | null>(null);
  const [selectedNetWorthIndex, setSelectedNetWorthIndex] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [flow, setFlow] = useState<CashFlowData[]>([]);
  const [netWorth, setNetWorth] = useState<NetWorthData | null>(null);
  const [categories, setCategories] = useState<CategorySpending[]>([]);
  const [nws, setNws] = useState<NeedsWantsSavingsData | null>(null);
  const [topMerchant, setTopMerchant] = useState<{ name: string; count: number } | null>(null);

  const load = useCallback(async () => {
    if (!user?.id) return;
    setRefreshing(true);
    try {
      const options = { type: "days" as const, days: rangeDays };
      const [net, cashFlow, spending, needsWants, merchants] = await Promise.all([
        getNetWorth(user.id, options),
        getCashFlow(user.id, options), getSpendingByCategory(user.id, options),
        getNeedsWantsSavings(user.id, options), getMerchantSpending(user.id, options),
      ]);
      setNetWorth(net);
      setFlow(cashFlow || []);
      setCategories(spending || []);
      setNws(needsWants);
      setTopMerchant(merchants?.[0] ? { name: merchants[0].merchant_name, count: merchants[0].count } : null);
    } finally { setRefreshing(false); }
  }, [user?.id, rangeDays, getNetWorth, getCashFlow, getSpendingByCategory, getNeedsWantsSavings, getMerchantSpending]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const visibleFlow = useMemo(() => flow.slice(-4), [flow]);
  const totalSpent = categories.reduce((sum, category) => sum + category.total, 0);
  const totalIncome = flow.reduce((sum, item) => sum + item.income, 0);
  const periodLabel = rangeDays === 7 ? "Past 7 days" : rangeDays === 30 ? "Past month" : rangeDays === 90 ? "Past 3 months" : rangeDays === 365 ? "Past year" : "Past 6 months";
  const cashflowExpense = flow.reduce((sum, item) => sum + item.expense, 0);
  const netCashflow = totalIncome - cashflowExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 100) : 0;
  const savedPercent = totalIncome > 0 ? Math.max(0, Math.round(((totalIncome - totalSpent) / totalIncome) * 100)) : 0;
  const maxBar = Math.max(1, ...visibleFlow.flatMap((item) => [item.income, item.expense]));
  const spendingTrend = flow.slice(-6);
  const maxMonthlySpend = Math.max(1, ...spendingTrend.map((item) => item.expense));
  const graphWidth = Math.max(230, Math.min(width - 80, 500));
  const netWorthHistory = netWorth?.history.slice(-13) || [];
  const netWorthValues = netWorthHistory.map((point) => point.value);
  const netWorthMin = Math.min(...netWorthValues, 0);
  const netWorthMax = Math.max(...netWorthValues, netWorthMin + 1);
  const netWorthPoints = netWorthHistory.map((point, index) => ({
    x: 44 + (index * (graphWidth - 52)) / Math.max(netWorthHistory.length - 1, 1),
    y: 76 - ((point.value - netWorthMin) / Math.max(netWorthMax - netWorthMin, 1)) * 58,
  }));
  const netWorthLine = netWorthPoints.map((point) => `${point.x},${point.y}`).join(" ");
  const nwsTotal = nws ? nws.needs + nws.wants + nws.savings : 0;
  const breakdownPalette = [theme.colors.primary, theme.colors.success, theme.colors.secondary, "#A78BFA", "#F59E0B"];
  const topSpendingCategories = categories.slice(0, 4).map((category, index) => ({
    label: category.category_name,
    value: Number(category.total) || 0,
    color: category.category_color || breakdownPalette[index],
  }));
  const otherSpending = Math.max(0, totalSpent - topSpendingCategories.reduce((sum, item) => sum + item.value, 0));
  const spendingBreakdown = otherSpending > 0
    ? [...topSpendingCategories, { label: "Other", value: otherSpending, color: breakdownPalette[4] }]
    : topSpendingCategories;
  const nwsParts = nwsTotal > 0 ? [
    { label: "Needs", value: nws!.needs, color: theme.colors.primary },
    { label: "Wants", value: nws!.wants, color: theme.colors.secondary },
    { label: "Savings", value: nws!.savings, color: theme.colors.success },
  ] : [];
  const dominantNws = nwsParts.reduce<(typeof nwsParts)[number] | null>((largest, item) => !largest || item.value > largest.value ? item : largest, null);
  const card = { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 20 } as const;
  const analyticsTabs = [
    { key: "spending", label: "Spending" },
    { key: "cashflow", label: "Cash flow" },
    { key: "categories", label: "Categories" },
    { key: "habits", label: "Habits" },
  ];

  return <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
    <StatusBar barStyle={theme.isDark ? "light-content" : "dark-content"} />
    <QSHeader
      title="Analytics"
      subtitle="Spending overview"
    />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 130, gap: 16 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={theme.colors.primary} />}>
      <View style={[card, { padding: 15, gap: 10 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Net worth</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.text, fontSize: 24, fontWeight: "700", marginTop: 2 }}>{money(netWorth?.netWorth || 0)}</Text>
          </View>
          <View style={{ paddingHorizontal: 9, paddingVertical: 6, borderRadius: 13, backgroundColor: (netWorth?.trend === "down" ? theme.colors.error : theme.colors.success) + "18" }}>
            <Text style={{ color: netWorth?.trend === "down" ? theme.colors.error : theme.colors.success, fontSize: 11, fontWeight: "700" }}>{netWorth?.trend === "down" ? "-" : "+"}{(netWorth?.changePercentage || 0).toFixed(1)}% · {rangeDays === 7 ? "7D" : rangeDays === 30 ? "1M" : rangeDays === 90 ? "3M" : rangeDays === 365 ? "1Y" : "6M"}</Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 5, padding: 4, borderRadius: 13, backgroundColor: theme.colors.backgroundSecondary }}>
          {[{ days: 7, label: "7D" }, { days: 30, label: "1M" }, { days: 90, label: "3M" }, { days: 180, label: "6M" }, { days: 365, label: "1Y" }].map((range) => {
            const selected = rangeDays === range.days;
            return <Pressable key={range.days} onPress={() => setRangeDays(range.days)} accessibilityRole="button" accessibilityState={{ selected }} style={{ flex: 1, alignItems: "center", paddingVertical: 6, borderRadius: 10, backgroundColor: selected ? theme.colors.primary : "transparent" }}><Text style={{ color: selected ? theme.colors.onPrimary : theme.colors.textSecondary, fontSize: 10, fontWeight: "700" }}>{range.label}</Text></Pressable>;
          })}
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1, borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>Assets</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.success, fontSize: 13, fontWeight: "700", marginTop: 2 }}>{money(netWorth?.totalAssets || 0)}</Text></View>
          <View style={{ flex: 1, borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>Liabilities</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.error, fontSize: 13, fontWeight: "700", marginTop: 2 }}>{money(netWorth?.totalLiabilities || 0)}</Text></View>
        </View>
        {netWorthPoints.length > 1 ? <Svg width={graphWidth} height={112}>
          {[0, 1, 2].map((step) => {
            const value = netWorthMax - ((netWorthMax - netWorthMin) * step) / 2;
            const y = 18 + step * 29;
            return <React.Fragment key={step}>
              <Polyline points={`42,${y} ${graphWidth - 4},${y}`} stroke={theme.colors.border} strokeWidth="1" strokeDasharray="3 5" />
              <SvgText x="38" y={y + 3} fill={theme.colors.textSecondary} fontSize="8" textAnchor="end">{money(value)}</SvgText>
            </React.Fragment>;
          })}
          <Polyline points={netWorthLine} fill="none" stroke={theme.colors.primary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {netWorthPoints.map((point, index) => <Circle key={index} cx={point.x} cy={point.y} r={selectedNetWorthIndex === index ? 5 : index === netWorthPoints.length - 1 ? 4 : 2.5} fill={selectedNetWorthIndex === index ? theme.colors.success : theme.colors.primary} stroke={theme.colors.surface} strokeWidth="2" onPress={() => setSelectedNetWorthIndex(index)} />)}
          {[0, Math.floor((netWorthHistory.length - 1) / 2), netWorthHistory.length - 1].filter((index, position, indices) => indices.indexOf(index) === position).map((index) => <SvgText key={`axis-${index}`} x={netWorthPoints[index]?.x || 44} y="106" fill={theme.colors.textSecondary} fontSize="9" textAnchor={index === 0 ? "start" : index === netWorthHistory.length - 1 ? "end" : "middle"}>{netWorthHistory[index]?.label || ""}</SvgText>)}
        </Svg> : <Text style={{ color: theme.colors.textSecondary, fontSize: 11, textAlign: "center", paddingVertical: 10 }}>Add accounts and transactions to build your net worth trend.</Text>}
        {selectedNetWorthIndex !== null && netWorthHistory[selectedNetWorthIndex] && <View style={{ flexDirection: "row", justifyContent: "space-between", borderRadius: 11, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 10, paddingVertical: 7 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{netWorthHistory[selectedNetWorthIndex].label}</Text><Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: "700" }}>{money(netWorthHistory[selectedNetWorthIndex].value)}</Text></View>}
      </View>
      <QSTabbedSection tabs={analyticsTabs} activeTab={activeSection} onTabChange={setActiveSection} variant="pill" />

      {activeSection === "spending" && <View style={[card, { padding: 16, flexDirection: "row", gap: 14 }]}>
        <View style={{ flex: 1 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Total spent</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.secondary, fontSize: 25, fontWeight: "700", marginTop: 2 }}>{money(totalSpent)}</Text><Text style={{ color: theme.colors.success, fontSize: 11, marginTop: 3 }}>{periodLabel}</Text></View>
        <View style={{ width: 1, backgroundColor: theme.colors.border }} />
        <View style={{ flex: 1 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Total income</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.success, fontSize: 25, fontWeight: "700", marginTop: 2 }}>{money(totalIncome)}</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 3 }}>Saved {savedPercent}%</Text></View>
      </View>}

      {activeSection === "spending" && <View style={[card, { padding: 16, gap: 12 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Spending breakdown</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 2 }}>Where your money went</Text></View>
          <Pressable onPress={() => setActiveSection("categories")} accessibilityRole="button"><Text style={{ color: theme.colors.primary, fontSize: 11, fontWeight: "700" }}>Details</Text></Pressable>
        </View>
        {spendingBreakdown.length ? <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <PieChart
            data={spendingBreakdown}
            donut
            radius={62}
            innerRadius={44}
            innerCircleColor={theme.colors.surface}
            isAnimated
            animationDuration={450}
            focusOnPress
            selectedIndex={selectedSpendingSlice ?? undefined}
            onPress={(_item: { label: string; value: number }, index: number) => setSelectedSpendingSlice(index)}
            centerLabelComponent={() => {
              const item = selectedSpendingSlice === null ? null : spendingBreakdown[selectedSpendingSlice];
              return <View style={{ alignItems: "center", maxWidth: 74 }}><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.text, fontSize: 12, fontWeight: "700" }}>{money(item?.value ?? totalSpent)}</Text><Text numberOfLines={1} style={{ color: theme.colors.textSecondary, fontSize: 9 }}>{item?.label || "spent"}</Text></View>;
            }}
          />
          <View style={{ flex: 1, gap: 9 }}>
            {spendingBreakdown.map((item) => <View key={item.label} style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.color }} />
              <Text numberOfLines={1} style={{ flex: 1, color: theme.colors.textSecondary, fontSize: 11 }}>{item.label}</Text>
              <Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: "600" }}>{Math.round(item.value / Math.max(totalSpent, 1) * 100)}%</Text>
            </View>)}
          </View>
        </View> : <Text style={{ color: theme.colors.textSecondary, textAlign: "center", paddingVertical: 16 }}>Add expenses to see your spending breakdown.</Text>}
      </View>}

      {activeSection === "spending" && <View style={[card, { padding: 16, gap: 10 }]}>
        <View><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Monthly spending trend</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 2 }}>Expense totals across recent months</Text></View>
        {spendingTrend.length ? <Svg width={graphWidth} height={126}>
          {spendingTrend.map((item, index) => {
            const groupWidth = graphWidth / spendingTrend.length;
            const barWidth = Math.min(28, groupWidth * 0.48);
            const barHeight = Math.max(3, (item.expense / maxMonthlySpend) * 82);
            const x = groupWidth * index + (groupWidth - barWidth) / 2;
            const selected = selectedSpendMonthIndex === index;
            return <React.Fragment key={item.fullDate}>
              <Rect x={x} y={98 - barHeight} width={barWidth} height={barHeight} rx={barWidth / 2} fill={selected ? theme.colors.success : theme.colors.primary} onPress={() => setSelectedSpendMonthIndex(index)} />
              <SvgText x={groupWidth * index + groupWidth / 2} y={117} fill={selected ? theme.colors.text : theme.colors.textSecondary} fontSize="10" textAnchor="middle" onPress={() => setSelectedSpendMonthIndex(index)}>{item.date}</SvgText>
            </React.Fragment>;
          })}
        </Svg> : <Text style={{ color: theme.colors.textSecondary, fontSize: 12, textAlign: "center", paddingVertical: 16 }}>Monthly spending will appear as transactions are added.</Text>}
        <View style={{ borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 11, paddingVertical: 9 }}>
          <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
            {selectedSpendMonthIndex !== null && spendingTrend[selectedSpendMonthIndex]
              ? `${spendingTrend[selectedSpendMonthIndex].date}: ${money(spendingTrend[selectedSpendMonthIndex].expense)} spent`
              : categories[0]
                ? `Top category: ${categories[0].category_name} at ${Math.round(categories[0].percentage)}% of spending.`
                : "Add expenses to see monthly and category insights."}
          </Text>
        </View>
      </View>}

      {activeSection === "cashflow" && <View style={[card, { padding: 16, gap: 14 }]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Cash flow</Text><View style={{ flexDirection: "row", gap: 12 }}><Legend label="Income" color={theme.colors.success} /><Legend label="Spent" color={theme.colors.secondary} /></View></View>
        <View style={{ flexDirection: "row", gap: 7 }}>
          {[{ label: "Income", value: totalIncome, color: theme.colors.success }, { label: "Expenses", value: cashflowExpense, color: theme.colors.secondary }, { label: "Net", value: netCashflow, color: netCashflow >= 0 ? theme.colors.primary : theme.colors.error }].map((item) => <View key={item.label} style={{ flex: 1, minWidth: 0, borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 9, paddingVertical: 8 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{item.label}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: item.color, fontSize: 12, fontWeight: "700", marginTop: 3 }}>{money(item.value)}</Text></View>)}
        </View>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>{netCashflow >= 0 ? `Net cash flow is positive; ${savingsRate}% of recorded income remains after expenses.` : `Recorded expenses exceed income by ${money(Math.abs(netCashflow))} for this period.`}</Text>
        {visibleFlow.length ? <><Svg width={graphWidth} height={128}>
          {visibleFlow.map((item, index) => { const groupWidth = graphWidth / visibleFlow.length; const barWidth = Math.min(16, groupWidth * 0.24); const incomeHeight = (item.income / maxBar) * 92; const expenseHeight = (item.expense / maxBar) * 92; const baseY = 107; const x = groupWidth * index + groupWidth / 2 - barWidth - 2; const opacity = selectedFlowIndex === null || selectedFlowIndex === index ? 1 : 0.42; return <React.Fragment key={item.fullDate}><Rect x={x} y={baseY - incomeHeight} width={barWidth} height={Math.max(2, incomeHeight)} rx={barWidth / 2} fill={theme.colors.success} opacity={opacity} onPress={() => setSelectedFlowIndex(index)} /><Rect x={x + barWidth + 4} y={baseY - expenseHeight} width={barWidth} height={Math.max(2, expenseHeight)} rx={barWidth / 2} fill={theme.colors.secondary} opacity={opacity} onPress={() => setSelectedFlowIndex(index)} /><SvgText x={groupWidth * index + groupWidth / 2} y={125} fill={selectedFlowIndex === index ? theme.colors.text : theme.colors.textSecondary} fontSize="11" textAnchor="middle" onPress={() => setSelectedFlowIndex(index)}>{item.date}</SvgText></React.Fragment>; })}
        </Svg></> : <Text style={{ color: theme.colors.textSecondary, textAlign: "center", paddingVertical: 24 }}>Cash flow will appear as transactions are added.</Text>}
        {selectedFlowIndex !== null && visibleFlow[selectedFlowIndex] && <View style={{ flexDirection: "row", justifyContent: "space-between", borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 11, paddingVertical: 8 }}><Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: "600" }}>{visibleFlow[selectedFlowIndex].date}</Text><Text style={{ color: theme.colors.success, fontSize: 11, fontWeight: "600" }}>In {money(visibleFlow[selectedFlowIndex].income)}</Text><Text style={{ color: theme.colors.secondary, fontSize: 11, fontWeight: "600" }}>Out {money(visibleFlow[selectedFlowIndex].expense)}</Text></View>}
        <View style={{ height: 1, backgroundColor: theme.colors.border }} />
      </View>}

      {activeSection === "categories" && categories.length > 0 && <View style={[card, { padding: 16, gap: 11 }]}>
        <View><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Category comparison</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 2 }}>Tap a bar to view its transactions</Text></View>
        {categories.slice(0, 5).map((category) => {
          const maxCategorySpend = Math.max(1, ...categories.slice(0, 5).map((item) => item.total));
          return <Pressable key={category.category_id} accessibilityRole="button" onPress={() => router.push({ pathname: "/transactions", params: { categoryId: category.category_id, dateDays: String(rangeDays) } })} style={{ gap: 5 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text numberOfLines={1} style={{ color: theme.colors.text, fontSize: 11, flex: 1 }}>{category.category_name}</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{money(category.total)} · {Math.round(category.percentage)}%</Text></View>
            <View style={{ height: 7, borderRadius: 99, overflow: "hidden", backgroundColor: theme.colors.backgroundSecondary }}><View style={{ width: `${Math.max(3, category.total / maxCategorySpend * 100)}%`, height: "100%", borderRadius: 99, backgroundColor: category.category_color || theme.colors.primary }} /></View>
          </Pressable>;
        })}
        {categories[0] && <Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 2 }}>{categories[0].category_name} is your largest category at {Math.round(categories[0].percentage)}% of recorded spending.</Text>}
      </View>}

      {activeSection === "categories" && <View style={{ gap: 10 }}><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: "700" }}>Spending by category</Text><Pressable onPress={() => router.push("/transactions")}><Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "600" }}>View all</Text></Pressable></View>
        {categories.length ? <View style={[card, { overflow: "hidden" }]}>{categories.slice(0, 3).map((category, index) => <Pressable key={category.category_id} onPress={() => router.push({ pathname: "/transactions", params: { categoryId: category.category_id, dateDays: String(rangeDays) } })} style={{ paddingHorizontal: 15, paddingVertical: 13, borderBottomWidth: index === Math.min(2, categories.length - 1) ? 0 : 1, borderBottomColor: theme.colors.border, gap: 7 }}><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: theme.colors.text, fontSize: 13 }}>{category.category_name}</Text><View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Text style={{ color: theme.colors.text, fontSize: 13, fontWeight: "600" }}>{money(category.total)}</Text><MaterialCommunityIcons name="chevron-right" size={17} color={theme.colors.textSecondary} /></View></View><View style={{ height: 6, borderRadius: 99, backgroundColor: "#1E3353", overflow: "hidden" }}><View style={{ height: "100%", width: `${Math.min(100, category.percentage)}%`, backgroundColor: category.category_color || theme.colors.primary, borderRadius: 99 }} /></View></Pressable>)}</View> : <View style={[card, { padding: 18 }]}><Text style={{ color: theme.colors.textSecondary, textAlign: "center" }}>No spending in this period yet.</Text></View>}
      </View>}

      {activeSection === "habits" && <Pressable onPress={() => router.push("/transactions")} style={[card, { padding: 16, gap: 12 }]}><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Needs / Wants / Savings</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>{nwsTotal ? nwsParts.map((part) => `${Math.round(part.value / nwsTotal * 100)}%`).join(" / ") : "-"}</Text></View><View style={{ flexDirection: "row", height: 10, borderRadius: 99, overflow: "hidden", backgroundColor: "#1E3353" }}>{nwsParts.map((part) => <View key={part.label} style={{ width: `${nwsTotal ? part.value / nwsTotal * 100 : 0}%`, backgroundColor: part.color }} />)}</View><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text numberOfLines={1} style={{ color: theme.colors.textSecondary, fontSize: 12, flex: 1 }}>{topMerchant ? `Top merchant: ${topMerchant.name} (${topMerchant.count} visits)` : "Add transactions to see your spending pattern."}</Text><Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "600", marginLeft: 8 }}>Inspect</Text></View></Pressable>}

      {activeSection === "habits" && <View style={[card, { padding: 16, gap: 11 }]}>
        <Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Your spending profile</Text>
        <View style={{ flexDirection: "row", gap: 7 }}>
          {nwsParts.map((part) => <View key={part.label} style={{ flex: 1, minWidth: 0, borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, padding: 9, gap: 5 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: part.color }} />
            <Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{part.label}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.text, fontSize: 12, fontWeight: "700" }}>{money(part.value)}</Text>
            <Text style={{ color: part.color, fontSize: 10, fontWeight: "600" }}>{nwsTotal ? Math.round(part.value / nwsTotal * 100) : 0}%</Text>
          </View>)}
        </View>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
          {dominantNws ? `${dominantNws.label} is the largest part of your classified spending at ${Math.round(dominantNws.value / Math.max(nwsTotal, 1) * 100)}%.` : "Add categorized transactions to see your spending profile."}
        </Text>
      </View>}

    </ScrollView>
  </View>;
}

function Legend({ label, color }: { label: string; color: string }) { const { theme } = useTheme(); return <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} /><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{label}</Text></View>; }
