import { format, isSameDay, startOfDay, subDays } from "date-fns";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StatusBar, Text, View, useWindowDimensions } from "react-native";
import Animated, { FadeIn, FadeInUp, useReducedMotion } from "react-native-reanimated";
import Svg, { Circle, Polyline, Rect, Text as SvgText } from "react-native-svg";
import { PieChart } from "react-native-gifted-charts";
import { useAuth } from "../context/AuthContext";
import { QSHeader } from "../components/QSHeader";
import { CashFlowData, CategorySpending, MerchantSpending, NeedsWantsSavingsData, NetWorthData, useAnalytics } from "../hooks/useAnalytics";
import { useTheme } from "../theme/ThemeContext";
import { QSTabbedSection } from "../components/QSTabbedSection";
import { CashFlowMonth } from "../components/analytics/CashFlowMonth";
import { AnalyticsInsights } from "../components/analytics/AnalyticsInsights";

const money = (value: number) => `\u20B9${Math.round(value || 0).toLocaleString("en-IN")}`;
const graphEntrance = FadeInUp.duration(300);
const detailEntrance = FadeIn.duration(180);

export default function QSAnalyticsDashboardScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const userId = user?.id;
  const reduceMotion = useReducedMotion();
  const { width } = useWindowDimensions();
  const { getNetWorth, getCashFlow, getSpendingByCategory, getNeedsWantsSavings, getMerchantSpending } = useAnalytics();
  const [rangeDays, setRangeDays] = useState(7);
  const [rangeAnchor, setRangeAnchor] = useState(() => new Date());
  const [activeSection, setActiveSection] = useState("spending");
  const [selectedSpendingSlice, setSelectedSpendingSlice] = useState<number | null>(null);
  const [selectedFlowIndex, setSelectedFlowIndex] = useState<number | null>(null);
  const [selectedSpendMonthIndex, setSelectedSpendMonthIndex] = useState<number | null>(null);
  const [selectedNetWorthIndex, setSelectedNetWorthIndex] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadedRangeKey, setLoadedRangeKey] = useState<string | null>(null);
  const [failedRangeKey, setFailedRangeKey] = useState<string | null>(null);
  const requestId = useRef(0);
  const [flow, setFlow] = useState<CashFlowData[]>([]);
  const [netWorth, setNetWorth] = useState<NetWorthData | null>(null);
  const [categories, setCategories] = useState<CategorySpending[]>([]);
  const [nws, setNws] = useState<NeedsWantsSavingsData | null>(null);
  const [merchants, setMerchants] = useState<MerchantSpending[]>([]);
  const options = useMemo(() => ({
    type: "days" as const,
    days: rangeDays,
    startDate: startOfDay(subDays(rangeAnchor, rangeDays - 1)),
    endDate: rangeAnchor,
  }), [rangeAnchor, rangeDays]);
  const rangeKey = `${userId}-${rangeDays}-${format(rangeAnchor, "yyyy-MM-dd")}`;

  const load = useCallback(async () => {
    if (!userId) return;
    const currentRequest = ++requestId.current;
    setRefreshing(true);
    setFailedRangeKey(null);
    try {
      const [net, cashFlow, spending, needsWants, merchantSpending] = await Promise.all([
        getNetWorth(userId, options),
        getCashFlow(userId, options), getSpendingByCategory(userId, options),
        getNeedsWantsSavings(userId, options), getMerchantSpending(userId, options),
      ]);
      if (currentRequest !== requestId.current) return;
      setNetWorth(net);
      setFlow(cashFlow || []);
      setCategories(spending || []);
      setNws(needsWants);
      setMerchants(merchantSpending);
      setLoadedRangeKey(rangeKey);
    } catch (error) {
      if (currentRequest === requestId.current) {
        console.error("Could not load analytics", error);
        setFailedRangeKey(rangeKey);
      }
    } finally { if (currentRequest === requestId.current) setRefreshing(false); }
  }, [userId, options, rangeKey, getNetWorth, getCashFlow, getSpendingByCategory, getNeedsWantsSavings, getMerchantSpending]);
  useFocusEffect(useCallback(() => {
    setRangeAnchor((previous) => isSameDay(previous, new Date()) ? previous : new Date());
    load();
    return () => { requestId.current += 1; };
  }, [load]));

  const visibleFlow = flow;
  const totalSpent = categories.reduce((sum, category) => sum + category.total, 0);
  const totalIncome = flow.reduce((sum, item) => sum + item.income, 0);
  const periodLabel = rangeDays === 7 ? "Past 7 days" : rangeDays === 30 ? "Past month" : rangeDays === 90 ? "Past 3 months" : rangeDays === 365 ? "Past year" : "Past 6 months";
  const cashflowExpense = flow.reduce((sum, item) => sum + item.expense, 0);
  const netCashflow = totalIncome - cashflowExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 100) : 0;
  const savedPercent = totalIncome > 0 ? Math.max(0, Math.round(((totalIncome - totalSpent) / totalIncome) * 100)) : 0;
  const maxBar = Math.max(1, ...visibleFlow.flatMap((item) => [item.income, item.expense]));
  const spendingTrend = flow;
  const maxMonthlySpend = Math.max(1, ...spendingTrend.map((item) => item.expense));
  const graphWidth = Math.max(230, Math.min(width - 80, 500));
  const flowChartWidth = Math.max(graphWidth, visibleFlow.length * 52);
  const spendingChartWidth = Math.max(graphWidth, spendingTrend.length * 52);
  const netWorthHistory = netWorth?.history || [];
  const netWorthValues = netWorthHistory.map((point) => point.value);
  const netWorthMin = Math.min(...netWorthValues, 0);
  const netWorthMax = Math.max(...netWorthValues, netWorthMin + 1);
  const netWorthPoints = netWorthHistory.map((point, index) => ({
    x: 44 + (index * (graphWidth - 52)) / Math.max(netWorthHistory.length - 1, 1),
    y: 76 - ((point.value - netWorthMin) / Math.max(netWorthMax - netWorthMin, 1)) * 58,
  }));
  const netWorthLine = netWorthPoints.map((point) => `${point.x},${point.y}`).join(" ");
  const flowGraphKey = `${rangeKey}-${flow.map((point) => `${point.fullDate}:${point.income}:${point.expense}`).join("|")}`;
  const netWorthGraphKey = `${rangeKey}-${netWorthHistory.map((point) => `${point.date}:${point.value}`).join("|")}`;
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
  const card = { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 20 } as const;
  const analyticsTabs = [
    { key: "spending", label: "Spending" },
    { key: "cashflow", label: "Cash flow" },
    { key: "insights", label: "Insights" },
  ];

  return <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
    <StatusBar barStyle={theme.isDark ? "light-content" : "dark-content"} />
    <QSHeader
      title="Analytics"
      subtitle="Spending overview"
    />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 130, gap: 16 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => setRangeAnchor(new Date())} tintColor={theme.colors.primary} />}>
      <View style={{ gap: 6 }}>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Analytics period</Text>
        <View style={{ flexDirection: "row", gap: 5, padding: 4, borderRadius: 13, backgroundColor: theme.colors.backgroundSecondary }}>
          {[{ days: 7, label: "7D" }, { days: 30, label: "1M" }, { days: 90, label: "3M" }, { days: 180, label: "6M" }, { days: 365, label: "1Y" }].map((range) => {
            const selected = rangeDays === range.days;
            return <Pressable key={range.days} onPress={() => { setRangeDays(range.days); setRangeAnchor(new Date()); setSelectedFlowIndex(null); setSelectedSpendMonthIndex(null); setSelectedNetWorthIndex(null); setSelectedSpendingSlice(null); }} accessibilityRole="button" accessibilityState={{ selected }} style={{ flex: 1, alignItems: "center", paddingVertical: 6, borderRadius: 10, backgroundColor: selected ? theme.colors.primary : "transparent" }}><Text style={{ color: selected ? theme.colors.onPrimary : theme.colors.textSecondary, fontSize: 10, fontWeight: "700" }}>{range.label}</Text></Pressable>;
          })}
        </View>
      </View>
      {failedRangeKey === rangeKey ? <Pressable onPress={() => setRangeAnchor(new Date())} accessibilityRole="button"><Text style={{ color: theme.colors.error, textAlign: "center" }}>Could not load analytics. Tap to retry.</Text></Pressable> : user?.id && loadedRangeKey !== rangeKey ? <ActivityIndicator color={theme.colors.primary} /> : <>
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
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1, borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>Assets</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.success, fontSize: 13, fontWeight: "700", marginTop: 2 }}>{money(netWorth?.totalAssets || 0)}</Text></View>
          <View style={{ flex: 1, borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 10, paddingVertical: 8 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>Liabilities</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.error, fontSize: 13, fontWeight: "700", marginTop: 2 }}>{money(netWorth?.totalLiabilities || 0)}</Text></View>
        </View>
        {netWorthPoints.length > 1 ? <Animated.View key={netWorthGraphKey} entering={graphEntrance}><Svg width={graphWidth} height={112}>
          {[0, 1, 2].map((step) => {
            const value = netWorthMax - ((netWorthMax - netWorthMin) * step) / 2;
            const y = 18 + step * 29;
            return <React.Fragment key={step}>
              <Polyline points={`42,${y} ${graphWidth - 4},${y}`} stroke={theme.colors.border} strokeWidth="1" strokeDasharray="3 5" />
              <SvgText x="38" y={y + 3} fill={theme.colors.textSecondary} fontSize="8" textAnchor="end">{money(value)}</SvgText>
            </React.Fragment>;
          })}
          <Polyline points={netWorthLine} fill="none" stroke={theme.colors.primary} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {netWorthPoints.map((point, index) => <Circle key={index} cx={point.x} cy={point.y} r={selectedNetWorthIndex === index ? 5 : index === netWorthPoints.length - 1 ? 4 : 2.5} fill={selectedNetWorthIndex === index ? theme.colors.success : theme.colors.primary} stroke={theme.colors.surface} strokeWidth="2" />)}
          {[0, Math.floor((netWorthHistory.length - 1) / 2), netWorthHistory.length - 1].filter((index, position, indices) => indices.indexOf(index) === position).map((index) => <SvgText key={`axis-${index}`} x={netWorthPoints[index]?.x || 44} y="106" fill={theme.colors.textSecondary} fontSize="9" textAnchor={index === 0 ? "start" : index === netWorthHistory.length - 1 ? "end" : "middle"}>{netWorthHistory[index]?.label || ""}</SvgText>)}
          {netWorthPoints.map((point, index) => {
            const left = index === 0 ? 42 : (netWorthPoints[index - 1].x + point.x) / 2;
            const right = index === netWorthPoints.length - 1 ? graphWidth : (point.x + netWorthPoints[index + 1].x) / 2;
            return <Rect key={`hit-${index}`} x={left} y="4" width={right - left} height="85" fill="transparent" onPress={() => setSelectedNetWorthIndex(index)} accessible accessibilityLabel={`${format(new Date(netWorthHistory[index].date), "d MMM yyyy")}, net worth ${money(netWorthHistory[index].value)}`} />;
          })}
        </Svg></Animated.View> : <Text style={{ color: theme.colors.textSecondary, fontSize: 11, textAlign: "center", paddingVertical: 10 }}>Add accounts and transactions to build your net worth trend.</Text>}
        {netWorthPoints.length > 1 && <Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>Tap the graph to inspect a point.</Text>}
        {selectedNetWorthIndex !== null && netWorthHistory[selectedNetWorthIndex] && <Animated.View key={`net-detail-${selectedNetWorthIndex}`} entering={detailEntrance} style={{ flexDirection: "row", justifyContent: "space-between", borderRadius: 11, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 10, paddingVertical: 7 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{format(new Date(netWorthHistory[selectedNetWorthIndex].date), "d MMM yyyy")}</Text><Text accessibilityLiveRegion="polite" style={{ color: theme.colors.text, fontSize: 11, fontWeight: "700" }}>{money(netWorthHistory[selectedNetWorthIndex].value)}</Text></Animated.View>}
      </View>
      <QSTabbedSection tabs={analyticsTabs} activeTab={activeSection} onTabChange={setActiveSection} variant="pill" fillWidth />

      {activeSection === "spending" && <View style={[card, { padding: 16, flexDirection: "row", gap: 14 }]}>
        <View style={{ flex: 1 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Total spent</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.secondary, fontSize: 25, fontWeight: "700", marginTop: 2 }}>{money(totalSpent)}</Text><Text style={{ color: theme.colors.success, fontSize: 11, marginTop: 3 }}>{periodLabel}</Text></View>
        <View style={{ width: 1, backgroundColor: theme.colors.border }} />
        <View style={{ flex: 1 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Total income</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.success, fontSize: 25, fontWeight: "700", marginTop: 2 }}>{money(totalIncome)}</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 3 }}>Saved {savedPercent}%</Text></View>
      </View>}

      {activeSection === "spending" && <View style={[card, { padding: 16, gap: 12 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Spending breakdown</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 2 }}>Where your money went</Text></View>
          <Pressable onPress={() => setActiveSection("insights")} accessibilityRole="button"><Text style={{ color: theme.colors.primary, fontSize: 11, fontWeight: "700" }}>Details</Text></Pressable>
        </View>
        {spendingBreakdown.length ? <Animated.View key={`${rangeKey}-${spendingBreakdown.map((item) => `${item.label}:${item.value}`).join("|")}`} entering={graphEntrance} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <PieChart
            data={spendingBreakdown}
            donut
            radius={62}
            innerRadius={44}
            innerCircleColor={theme.colors.surface}
            isAnimated={!reduceMotion}
            animationDuration={450}
            focusOnPress
            toggleFocusOnPress={false}
            focusedPieIndex={selectedSpendingSlice ?? undefined}
            onPress={(_item: { label: string; value: number }, index: number) => setSelectedSpendingSlice(index)}
            centerLabelComponent={() => {
              const item = selectedSpendingSlice === null ? null : spendingBreakdown[selectedSpendingSlice];
              return <View style={{ alignItems: "center", maxWidth: 74 }}><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.text, fontSize: 12, fontWeight: "700" }}>{money(item?.value ?? totalSpent)}</Text><Text numberOfLines={1} style={{ color: theme.colors.textSecondary, fontSize: 9 }}>{item?.label || "spent"}</Text></View>;
            }}
          />
          <View style={{ flex: 1, gap: 9 }}>
            {spendingBreakdown.map((item, index) => <Pressable key={item.label} onPress={() => setSelectedSpendingSlice(index)} accessibilityRole="button" accessibilityState={{ selected: selectedSpendingSlice === index }} accessibilityLabel={`${item.label}, ${money(item.value)}, ${Math.round(item.value / Math.max(totalSpent, 1) * 100)} percent`} style={{ flexDirection: "row", alignItems: "center", gap: 7, minHeight: 44, opacity: selectedSpendingSlice === null || selectedSpendingSlice === index ? 1 : 0.55 }}>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.color }} />
              <Text numberOfLines={1} style={{ flex: 1, color: theme.colors.textSecondary, fontSize: 11 }}>{item.label}</Text>
              <Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: "600" }}>{Math.round(item.value / Math.max(totalSpent, 1) * 100)}%</Text>
            </Pressable>)}
          </View>
        </Animated.View> : <Text style={{ color: theme.colors.textSecondary, textAlign: "center", paddingVertical: 16 }}>Add expenses to see your spending breakdown.</Text>}
        {spendingBreakdown.length > 0 && <Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>Tap a slice or category to inspect it.</Text>}
      </View>}

      {activeSection === "spending" && <View style={[card, { padding: 16, gap: 10 }]}>
        <View><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Spending trend</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 2 }}>Expense totals for the selected period · tap a bar</Text></View>
        {spendingTrend.length ? <ScrollView horizontal showsHorizontalScrollIndicator><Animated.View key={`spend-${flowGraphKey}`} entering={graphEntrance}><Svg width={spendingChartWidth} height={126}>
          {spendingTrend.map((item, index) => {
            const groupWidth = spendingChartWidth / spendingTrend.length;
            const barWidth = Math.min(28, groupWidth * 0.48);
            const barHeight = Math.max(3, (item.expense / maxMonthlySpend) * 82);
            const x = groupWidth * index + (groupWidth - barWidth) / 2;
            const selected = selectedSpendMonthIndex === index;
            return <React.Fragment key={item.fullDate}>
              <Rect x={x} y={98 - barHeight} width={barWidth} height={barHeight} rx={barWidth / 2} fill={selected ? theme.colors.success : theme.colors.primary} />
              <SvgText x={groupWidth * index + groupWidth / 2} y={117} fill={selected ? theme.colors.text : theme.colors.textSecondary} fontSize="10" textAnchor="middle">{item.date}</SvgText>
              <Rect x={groupWidth * index} y="0" width={groupWidth} height="126" fill="transparent" onPress={() => setSelectedSpendMonthIndex(index)} accessible accessibilityLabel={`${item.date}, ${money(item.expense)} spent`} />
            </React.Fragment>;
          })}
        </Svg></Animated.View></ScrollView> : <Text style={{ color: theme.colors.textSecondary, fontSize: 12, textAlign: "center", paddingVertical: 16 }}>Spending will appear as transactions are added.</Text>}
        <Animated.View key={`spend-detail-${selectedSpendMonthIndex}`} entering={detailEntrance} style={{ borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 11, paddingVertical: 9 }}>
          <Text accessibilityLiveRegion="polite" style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
            {selectedSpendMonthIndex !== null && spendingTrend[selectedSpendMonthIndex]
              ? `${spendingTrend[selectedSpendMonthIndex].date}: ${money(spendingTrend[selectedSpendMonthIndex].expense)} spent`
              : categories[0]
                ? `Top category: ${categories[0].category_name} at ${Math.round(categories[0].percentage)}% of spending.`
                : "Add expenses to see monthly and category insights."}
          </Text>
        </Animated.View>
      </View>}

      {activeSection === "cashflow" && <View style={[card, { padding: 16, gap: 14 }]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Cash flow</Text><View style={{ flexDirection: "row", gap: 12 }}><Legend label="Income" color={theme.colors.success} /><Legend label="Spent" color={theme.colors.secondary} /></View></View>
        <View style={{ flexDirection: "row", gap: 7 }}>
          {[{ label: "Income", value: totalIncome, color: theme.colors.success }, { label: "Expenses", value: cashflowExpense, color: theme.colors.secondary }, { label: "Net", value: netCashflow, color: netCashflow >= 0 ? theme.colors.primary : theme.colors.error }].map((item) => <View key={item.label} style={{ flex: 1, minWidth: 0, borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 9, paddingVertical: 8 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{item.label}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={{ color: item.color, fontSize: 12, fontWeight: "700", marginTop: 3 }}>{money(item.value)}</Text></View>)}
        </View>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>{netCashflow >= 0 ? `Net cash flow is positive; ${savingsRate}% of recorded income remains after expenses.` : `Recorded expenses exceed income by ${money(Math.abs(netCashflow))} for this period.`}</Text>
        {visibleFlow.length ? <ScrollView horizontal showsHorizontalScrollIndicator><Animated.View key={`flow-${flowGraphKey}`} entering={graphEntrance}><Svg width={flowChartWidth} height={128}>
          {visibleFlow.map((item, index) => { const groupWidth = flowChartWidth / visibleFlow.length; const barWidth = Math.min(16, groupWidth * 0.24); const incomeHeight = (item.income / maxBar) * 92; const expenseHeight = (item.expense / maxBar) * 92; const baseY = 107; const x = groupWidth * index + groupWidth / 2 - barWidth - 2; const opacity = selectedFlowIndex === null || selectedFlowIndex === index ? 1 : 0.42; return <React.Fragment key={item.fullDate}><Rect x={x} y={baseY - incomeHeight} width={barWidth} height={Math.max(2, incomeHeight)} rx={barWidth / 2} fill={theme.colors.success} opacity={opacity} /><Rect x={x + barWidth + 4} y={baseY - expenseHeight} width={barWidth} height={Math.max(2, expenseHeight)} rx={barWidth / 2} fill={theme.colors.secondary} opacity={opacity} /><SvgText x={groupWidth * index + groupWidth / 2} y={125} fill={selectedFlowIndex === index ? theme.colors.text : theme.colors.textSecondary} fontSize="11" textAnchor="middle">{item.date}</SvgText><Rect x={groupWidth * index} y="0" width={groupWidth} height="128" fill="transparent" onPress={() => setSelectedFlowIndex(index)} accessible accessibilityLabel={`${item.date}, income ${money(item.income)}, expenses ${money(item.expense)}`} /></React.Fragment>; })}
        </Svg></Animated.View></ScrollView> : <Text style={{ color: theme.colors.textSecondary, textAlign: "center", paddingVertical: 24 }}>Cash flow will appear as transactions are added.</Text>}
        {visibleFlow.length > 0 && <Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>Tap a bar to inspect its income and expenses.</Text>}
        {selectedFlowIndex !== null && visibleFlow[selectedFlowIndex] && <Animated.View key={`flow-detail-${selectedFlowIndex}`} entering={detailEntrance} style={{ flexDirection: "row", justifyContent: "space-between", borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, paddingHorizontal: 11, paddingVertical: 8 }}><Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: "600" }}>{visibleFlow[selectedFlowIndex].date}</Text><Text style={{ color: theme.colors.success, fontSize: 11, fontWeight: "600" }}>In {money(visibleFlow[selectedFlowIndex].income)}</Text><Text style={{ color: theme.colors.secondary, fontSize: 11, fontWeight: "600" }}>Out {money(visibleFlow[selectedFlowIndex].expense)}</Text></Animated.View>}
        <View style={{ height: 1, backgroundColor: theme.colors.border }} />
      </View>}

      {activeSection === "cashflow" && user?.id && <CashFlowMonth userId={user.id} rangeStart={options.startDate} rangeEnd={options.endDate} />}

      {activeSection === "insights" && userId && <AnalyticsInsights
        userId={userId}
        rangeStart={options.startDate}
        rangeEnd={options.endDate}
        rangeDays={rangeDays}
        merchants={merchants}
        categories={categories}
        needsWantsSavings={nws}
      />}

      </>}
    </ScrollView>
  </View>;
}

function Legend({ label, color }: { label: string; color: string }) { const { theme } = useTheme(); return <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} /><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{label}</Text></View>; }
