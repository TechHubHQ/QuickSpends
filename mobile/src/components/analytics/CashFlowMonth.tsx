import { format, startOfMonth } from "date-fns";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Animated, { FadeIn, FadeInUp, LinearTransition, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle, Line, Polyline } from "react-native-svg";
import { CashFlowData, useAnalytics } from "../../hooks/useAnalytics";
import { useTheme } from "../../theme/ThemeContext";
import { cashFlowDayAtPosition, summarizeCashFlow } from "../../utils/analyticsInsights";
import { formatCurrency } from "../../utils/format";
import { CashFlowCalendar } from "./CashFlowCalendar";

const AnimatedLine = Animated.createAnimatedComponent(Line);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const graphEntrance = FadeInUp.duration(300);
const graphLayout = LinearTransition.duration(220);
const detailEntrance = FadeIn.duration(180);

export function CashFlowMonth({ userId, rangeStart, rangeEnd }: { userId: string; rangeStart: Date; rangeEnd: Date }) {
  const { theme } = useTheme();
  const { getDailyCashFlowForRange } = useAnalytics();
  const [month, setMonth] = useState(() => startOfMonth(rangeEnd));
  const [retryKey, setRetryKey] = useState(0);
  const [result, setResult] = useState<{ key: string; days: CashFlowData[]; error: boolean } | null>(null);
  const requestKey = `${userId}-${rangeStart.toISOString()}-${rangeEnd.toISOString()}-${retryKey}`;
  const selectedMonth = month < startOfMonth(rangeStart) || month > startOfMonth(rangeEnd) ? startOfMonth(rangeEnd) : month;

  useFocusEffect(useCallback(() => {
    let active = true;
    setResult(null);
    getDailyCashFlowForRange(userId, rangeStart, rangeEnd)
      .then((days) => {
        if (active) setResult({ key: requestKey, days, error: false });
      })
      .catch(() => {
        if (active) setResult({ key: requestKey, days: [], error: true });
      });
    return () => { active = false; };
  }, [getDailyCashFlowForRange, userId, rangeStart, rangeEnd, requestKey]));

  const loading = result?.key !== requestKey;
  const error = !loading && result.error;
  const days = !loading ? result.days : [];
  const highestIncome = Math.max(0, ...days.map((day) => day.income));
  const highestExpense = Math.max(0, ...days.map((day) => day.expense));
  const averageNet = days.length ? days.reduce((sum, day) => sum + day.income - day.expense, 0) / days.length : 0;
  const metrics = !loading && !error ? summarizeCashFlow(days, []) : null;

  return <>
    <View style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 20, padding: 16, gap: 12 }}>
      <Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Cash flow summary</Text>
      <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>{format(rangeStart, "d MMM yyyy")} – {format(rangeEnd, "d MMM yyyy")} · average includes every day</Text>
      {loading ? <ActivityIndicator color={theme.colors.primary} /> : error ?
        <Pressable onPress={() => setRetryKey((key) => key + 1)} accessibilityRole="button"><Text style={{ color: theme.colors.error, fontSize: 12 }}>Could not load cash flow. Tap to retry.</Text></Pressable> :
        <View style={{ flexDirection: "row", gap: 7 }}>
          {[
            { label: "Highest income", value: highestIncome, color: theme.colors.success },
            { label: "Highest expense", value: highestExpense, color: theme.colors.error },
            { label: "Avg daily net", value: averageNet, color: averageNet < 0 ? theme.colors.error : theme.colors.primary },
          ].map((item) => <View key={item.label} style={{ flex: 1, minWidth: 0, borderRadius: 12, backgroundColor: theme.colors.backgroundSecondary, padding: 8 }}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{item.label}</Text>
            <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: item.color, fontSize: 12, fontWeight: "700", marginTop: 4 }}>{formatCurrency(item.value)}</Text>
          </View>)}
        </View>}
    </View>
    {metrics && <Animated.View entering={graphEntrance} layout={graphLayout} style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 20, padding: 16, gap: 12 }}>
      <Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>Cumulative cash flow</Text>
      <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>Running totals since {format(rangeStart, "d MMM yyyy")} · tap the chart</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {[{ label: "Income", color: theme.colors.success }, { label: "Expenses", color: theme.colors.secondary }, { label: "Net", color: theme.colors.primary }].map((item) =>
          <View key={item.label} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: item.color }} /><Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>{item.label}</Text></View>)}
      </View>
      {metrics.income > 0 || metrics.expense > 0 ? <CumulativeChart data={metrics.cumulative} days={days} start={rangeStart} end={rangeEnd} /> : <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>No income or expenses in this period yet.</Text>}
      <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>Income {formatCurrency(metrics.income)} · Expenses {formatCurrency(metrics.expense)} · Net {formatCurrency(metrics.income - metrics.expense)}</Text>
    </Animated.View>}
    <CashFlowCalendar monthData={days} loading={loading} error={error} currentMonth={selectedMonth} onMonthChange={setMonth} rangeStart={rangeStart} rangeEnd={rangeEnd} />
  </>;
}

function CumulativeChart({ data, days, start, end }: { data: { income: number; expense: number; net: number }[]; days: CashFlowData[]; start: Date; end: Date }) {
  const { theme } = useTheme();
  const [chartWidth, setChartWidth] = useState(0);
  const [selection, setSelection] = useState<{ key: string; index: number } | null>(null);
  const rangeKey = `${start.toISOString()}-${end.toISOString()}`;
  const selectedIndex = selection?.key === rangeKey ? Math.min(selection.index, days.length - 1) : days.length - 1;
  const values = data.flatMap((point) => [point.income, point.expense, point.net]);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const span = max - min || 1;
  const y = (value: number) => 12 + (max - value) / span * 100;
  const points = (key: "income" | "expense" | "net") => data.map((point, index) => `${4 + index * 292 / (data.length - 1)},${y(point[key])}`).join(" ");
  const point = data[selectedIndex + 1];
  const x = 4 + (selectedIndex + 1) * 292 / days.length;
  const selectedIncomeY = y(point.income);
  const selectedExpenseY = y(point.expense);
  const selectedNetY = y(point.net);
  const cursorX = useSharedValue(x);
  const incomeY = useSharedValue(selectedIncomeY);
  const expenseY = useSharedValue(selectedExpenseY);
  const netY = useSharedValue(selectedNetY);
  useEffect(() => {
    cursorX.value = withTiming(x, { duration: 200 });
    incomeY.value = withTiming(selectedIncomeY, { duration: 200 });
    expenseY.value = withTiming(selectedExpenseY, { duration: 200 });
    netY.value = withTiming(selectedNetY, { duration: 200 });
  }, [cursorX, incomeY, expenseY, netY, x, selectedIncomeY, selectedExpenseY, selectedNetY]);
  const cursorProps = useAnimatedProps(() => ({ x1: cursorX.value, x2: cursorX.value }));
  const incomeProps = useAnimatedProps(() => ({ cx: cursorX.value, cy: incomeY.value }));
  const expenseProps = useAnimatedProps(() => ({ cx: cursorX.value, cy: expenseY.value }));
  const netProps = useAnimatedProps(() => ({ cx: cursorX.value, cy: netY.value }));
  const select = (index: number) => setSelection({ key: rangeKey, index: Math.max(0, Math.min(days.length - 1, index)) });
  const date = format(new Date(days[selectedIndex].fullDate), "d MMM yyyy");

  return <View>
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>High {formatCurrency(max)}</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>Low {formatCurrency(min)}</Text></View>
    <View onLayout={(event) => setChartWidth(event.nativeEvent.layout.width)}>
      <Svg width="100%" height={132} viewBox="0 0 300 125" preserveAspectRatio="none">
        <Line x1="4" x2="296" y1={y(0)} y2={y(0)} stroke={theme.colors.border} strokeWidth="1" strokeDasharray="3 4" />
        <Polyline points={points("income")} fill="none" stroke={theme.colors.success} strokeWidth="2" />
        <Polyline points={points("expense")} fill="none" stroke={theme.colors.secondary} strokeWidth="2" />
        <Polyline points={points("net")} fill="none" stroke={theme.colors.primary} strokeWidth="2" />
        <AnimatedLine animatedProps={cursorProps} y1="8" y2="116" stroke={theme.colors.textSecondary} strokeWidth="1" strokeDasharray="3 4" />
        <AnimatedCircle animatedProps={incomeProps} r="3" fill={theme.colors.success} />
        <AnimatedCircle animatedProps={expenseProps} r="3" fill={theme.colors.secondary} />
        <AnimatedCircle animatedProps={netProps} r="3" fill={theme.colors.primary} />
      </Svg>
      <Pressable
        style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        onPress={(event) => { if (chartWidth > 0) select(cashFlowDayAtPosition(event.nativeEvent.locationX, chartWidth, days.length)); }}
        accessibilityRole="adjustable"
        accessibilityLabel="Cumulative cash flow by day"
        accessibilityHint="Use increment and decrement to select a day."
        accessibilityValue={{ text: `${date}, income ${formatCurrency(point.income)}, expenses ${formatCurrency(point.expense)}, net ${formatCurrency(point.net)}` }}
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(event) => {
          if (event.nativeEvent.actionName === "increment") select(selectedIndex + 1);
          if (event.nativeEvent.actionName === "decrement") select(selectedIndex - 1);
        }}
      />
    </View>
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{format(start, "d MMM")}</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 10 }}>{format(end, "d MMM yyyy")}</Text></View>
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
      <Pressable onPress={() => select(selectedIndex - 1)} disabled={selectedIndex === 0} accessibilityRole="button" accessibilityLabel="Previous day" accessibilityState={{ disabled: selectedIndex === 0 }} style={{ paddingVertical: 8, paddingRight: 12, opacity: selectedIndex === 0 ? 0.4 : 1 }}><Text style={{ color: theme.colors.primary, fontSize: 12 }}>Previous</Text></Pressable>
      <Text style={{ color: theme.colors.text, fontSize: 11, fontWeight: "700" }}>{date}</Text>
      <Pressable onPress={() => select(selectedIndex + 1)} disabled={selectedIndex === days.length - 1} accessibilityRole="button" accessibilityLabel="Next day" accessibilityState={{ disabled: selectedIndex === days.length - 1 }} style={{ paddingVertical: 8, paddingLeft: 12, opacity: selectedIndex === days.length - 1 ? 0.4 : 1 }}><Text style={{ color: theme.colors.primary, fontSize: 12 }}>Next</Text></Pressable>
    </View>
    <Animated.Text key={selectedIndex} entering={detailEntrance} accessibilityLiveRegion="polite" style={{ color: theme.colors.textSecondary, fontSize: 11 }}>Through {date}: income {formatCurrency(point.income)} · expenses {formatCurrency(point.expense)} · net {formatCurrency(point.net)}</Animated.Text>
  </View>;
}
