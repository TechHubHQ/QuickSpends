import { MaterialCommunityIcons } from "@expo/vector-icons";
import { format } from "date-fns";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInUp, LinearTransition, useReducedMotion } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { CashFlowData, CategorySpending, MerchantSpending, NeedsWantsSavingsData, useAnalytics } from "../../hooks/useAnalytics";
import { useTheme } from "../../theme/ThemeContext";
import { comparisonBarWidths, previousAnalyticsPeriod, ringSegmentAtPosition, summarizeCashFlow } from "../../utils/analyticsInsights";
import { formatCurrency } from "../../utils/format";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const weekdayLabels = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const ringRadius = 38;
const ringStroke = 12;
const ringCircumference = 2 * Math.PI * ringRadius;

type Props = {
  userId: string;
  rangeStart: Date;
  rangeEnd: Date;
  rangeDays: number;
  merchants: MerchantSpending[];
  categories: CategorySpending[];
  needsWantsSavings: NeedsWantsSavingsData | null;
};

export function AnalyticsInsights({ userId, rangeStart, rangeEnd, rangeDays, merchants, categories, needsWantsSavings }: Props) {
  const { theme } = useTheme();
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const { getDailyCashFlowForRange } = useAnalytics();
  const [retryKey, setRetryKey] = useState(0);
  const [selectedPeriod, setSelectedPeriod] = useState<{ key: string; index: number } | null>(null);
  const [selectedWeekday, setSelectedWeekday] = useState<{ key: string; index: number } | null>(null);
  const [selectedMerchant, setSelectedMerchant] = useState<{ key: string; name: string } | null>(null);
  const [selectedNeedsWants, setSelectedNeedsWants] = useState<{ key: string; index: number } | null>(null);
  const [result, setResult] = useState<{ key: string; current: CashFlowData[]; previous: CashFlowData[]; error: boolean } | null>(null);
  const requestKey = `${userId}-${rangeStart.toISOString()}-${rangeEnd.toISOString()}-${retryKey}`;
  const previous = previousAnalyticsPeriod(rangeStart, rangeEnd);
  const graphEntrance = reduceMotion ? undefined : FadeInUp.duration(300);
  const graphLayout = reduceMotion ? undefined : LinearTransition.duration(220);
  const detailEntrance = reduceMotion ? undefined : FadeIn.duration(180);

  useFocusEffect(useCallback(() => {
    let active = true;
    setResult(null);
    const previousPeriod = previousAnalyticsPeriod(rangeStart, rangeEnd);
    Promise.all([
      getDailyCashFlowForRange(userId, rangeStart, rangeEnd),
      getDailyCashFlowForRange(userId, previousPeriod.start, previousPeriod.end),
    ]).then(([current, previousDays]) => {
      if (active) setResult({ key: requestKey, current, previous: previousDays, error: false });
    }).catch(() => {
      if (active) setResult({ key: requestKey, current: [], previous: [], error: true });
    });
    return () => { active = false; };
  }, [getDailyCashFlowForRange, userId, rangeStart, rangeEnd, requestKey]));

  const loading = result?.key !== requestKey;
  const error = !loading && result.error;
  const metrics = !loading && !error ? summarizeCashFlow(result.current, result.previous) : null;
  const comparisonWidths = metrics ? comparisonBarWidths(metrics.expense, metrics.previousExpense) : [0, 0];
  const periodIndex = selectedPeriod?.key === requestKey ? selectedPeriod.index : null;
  const weekdayIndex = selectedWeekday?.key === requestKey ? selectedWeekday.index : null;
  const merchantSelection = selectedMerchant?.key === requestKey ? merchants.find((merchant) => merchant.merchant_name === selectedMerchant.name) : undefined;
  const needsWantsIndex = selectedNeedsWants?.key === requestKey ? selectedNeedsWants.index : null;
  const card = { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 20, padding: 16, gap: 12 } as const;
  const title = { color: theme.colors.text, fontSize: 15, fontWeight: "700" } as const;
  const subtitle = { color: theme.colors.textSecondary, fontSize: 12 } as const;
  const nwsTotal = needsWantsSavings
    ? needsWantsSavings.needs + needsWantsSavings.wants + needsWantsSavings.savings
    : 0;
  const nwsParts = [
    { label: "Needs", value: needsWantsSavings?.needs || 0, color: theme.colors.primary },
    { label: "Wants", value: needsWantsSavings?.wants || 0, color: theme.colors.secondary },
    { label: "Savings", value: needsWantsSavings?.savings || 0, color: theme.colors.success },
  ];
  const dominantNws = nwsParts.reduce<(typeof nwsParts)[number] | null>(
    (largest, item) => item.value > 0 && (!largest || item.value > largest.value) ? item : largest,
    null,
  );

  const openCategory = (categoryId: string) => router.push({
    pathname: "/transactions",
    params: { categoryId, dateDays: String(rangeDays) },
  });

  return <>
    {loading ? <ActivityIndicator color={theme.colors.primary} /> : error ?
      <Pressable onPress={() => setRetryKey((key) => key + 1)} accessibilityRole="button" style={card}><Text style={{ color: theme.colors.error, fontSize: 12 }}>Could not load insights. Tap to retry.</Text></Pressable> :
      metrics && <>
        <Animated.View entering={graphEntrance} layout={graphLayout} style={card}>
          <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={title}>Spending comparison</Text>
              <Text style={subtitle}>Selected period vs. the previous {rangeDays} days</Text>
            </View>
            {metrics.changePercent !== null && <View style={{
              paddingHorizontal: 9,
              paddingVertical: 6,
              borderRadius: 12,
              backgroundColor: (metrics.changePercent > 0 ? theme.colors.error : metrics.changePercent < 0 ? theme.colors.success : theme.colors.backgroundSecondary) + "18",
            }}>
              <Text style={{ color: metrics.changePercent > 0 ? theme.colors.error : metrics.changePercent < 0 ? theme.colors.success : theme.colors.textSecondary, fontSize: 12, fontWeight: "700" }}>
                {metrics.changePercent > 0 ? "↑ " : metrics.changePercent < 0 ? "↓ " : ""}{Math.abs(metrics.changePercent).toFixed(1)}%
              </Text>
            </View>}
          </View>
          <View style={{ flexDirection: "row", gap: 9 }}>
            {[
              { label: "Selected", dates: `${format(rangeStart, "d MMM")} – ${format(rangeEnd, "d MMM yyyy")}`, value: metrics.expense, color: theme.colors.secondary },
              { label: "Previous", dates: `${format(previous.start, "d MMM")} – ${format(previous.end, "d MMM yyyy")}`, value: metrics.previousExpense, color: theme.colors.primary },
            ].map((item, index) => {
              const selected = periodIndex === index;
              return <Pressable
                key={item.label}
                onPress={() => setSelectedPeriod({ key: requestKey, index })}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${item.label} period, ${item.dates}, ${formatCurrency(item.value)} spent`}
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 82,
                  justifyContent: "space-between",
                  padding: 11,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: selected ? item.color : theme.colors.border,
                  backgroundColor: selected ? item.color + "12" : theme.colors.backgroundSecondary,
                  gap: 4,
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: item.color }} />
                  <Text style={{ color: theme.colors.textSecondary, fontSize: 12, fontWeight: "600" }}>{item.label}</Text>
                </View>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: theme.colors.text, fontSize: 16, fontWeight: "700" }}>{formatCurrency(item.value)}</Text>
                <View style={{ height: 7, borderRadius: 4, overflow: "hidden", backgroundColor: theme.colors.border }}>
                  <Animated.View layout={graphLayout} style={{ width: `${comparisonWidths[index]}%`, height: "100%", borderRadius: 4, backgroundColor: item.color }} />
                </View>
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{item.dates}</Text>
              </Pressable>;
            })}
          </View>
          <Text style={subtitle}>Bars use the same scale.</Text>
          {periodIndex !== null && <Animated.Text key={`period-${periodIndex}`} entering={detailEntrance} accessibilityLiveRegion="polite" style={{ color: theme.colors.text, fontSize: 12, fontWeight: "600" }}>
            {periodIndex === 0 ? "Selected period" : "Previous period"}: {formatCurrency(periodIndex === 0 ? metrics.expense : metrics.previousExpense)} spent
          </Animated.Text>}
          <Text style={subtitle}>{metrics.changePercent === null
            ? metrics.expense > 0 ? "No spending in the previous period to compare." : "No spending in either period."
            : metrics.changePercent === 0 ? "Spending was unchanged from the previous period."
              : `${Math.abs(metrics.changePercent).toFixed(1)}% ${metrics.changePercent > 0 ? "more" : "less"} than the previous period.`}</Text>
          <Text style={subtitle}>Expenses exclude balance adjustments.</Text>
        </Animated.View>

        <Animated.View entering={graphEntrance} layout={graphLayout} style={card}>
          <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={title}>Weekday spending</Text>
              <Text style={subtitle}>A rhythm of your selected-period expenses</Text>
            </View>
            <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "700" }}>{formatCurrency(metrics.expense)}</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator
            nestedScrollEnabled
            contentContainerStyle={{ alignItems: "flex-end", gap: 3, paddingTop: 4, paddingBottom: 2 }}
          >
            {metrics.weekdayTotals.map((amount, index) => {
              const highest = Math.max(...metrics.weekdayTotals);
              const selected = weekdayIndex === index;
              const height = amount > 0 ? Math.max(7, amount / highest * 66) : 3;
              return <Pressable
                key={weekdays[index]}
                onPress={() => setSelectedWeekday({ key: requestKey, index })}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${weekdays[index]}, ${formatCurrency(amount)} spent`}
                style={{ width: 44, minWidth: 44, minHeight: 88, alignItems: "center", justifyContent: "flex-end", gap: 7, paddingHorizontal: 1, opacity: weekdayIndex === null || selected ? 1 : 0.55 }}
              >
                <View style={{ height: 67, width: "100%", justifyContent: "flex-end", alignItems: "center" }}>
                  <Animated.View layout={graphLayout} style={{ width: 18, height, borderRadius: 7, backgroundColor: selected ? theme.colors.primary : amount > 0 ? theme.colors.secondary : theme.colors.border }} />
                </View>
                <Text style={{ color: selected ? theme.colors.text : theme.colors.textSecondary, fontSize: 12, fontWeight: selected ? "700" : "500" }}>{weekdayLabels[index]}</Text>
              </Pressable>;
            })}
          </ScrollView>
          {windowWidth < 390 && <Text style={{ ...subtitle, textAlign: "right" }}>Swipe horizontally to see all seven days.</Text>}
          <Animated.Text key={`weekday-${weekdayIndex}`} entering={detailEntrance} accessibilityLiveRegion="polite" style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
            {weekdayIndex === null
              ? metrics.expense > 0
                ? `Highest total: ${weekdays[metrics.weekdayTotals.indexOf(Math.max(...metrics.weekdayTotals))]} · tap any day for its exact total.`
                : "No expenses in this period yet. Tap any day for its total."
              : `${weekdays[weekdayIndex]}: ${formatCurrency(metrics.weekdayTotals[weekdayIndex])} spent.`}
          </Animated.Text>
        </Animated.View>
      </>}

    <Animated.View entering={graphEntrance} layout={graphLayout} style={card}>
      <View style={{ gap: 4 }}>
        <Text style={title}>Top merchants</Text>
        <Text style={subtitle}>Ranked by spend · grouped by transaction-name prefix</Text>
      </View>
      {merchants.length ? <View style={{ gap: 3 }}>
        {merchants.map((merchant, index) => {
          const selected = merchantSelection?.merchant_name === merchant.merchant_name;
          return <Pressable
            key={merchant.merchant_name}
            onPress={() => setSelectedMerchant({ key: requestKey, name: merchant.merchant_name })}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${merchant.merchant_name}, rank ${index + 1}, ${formatCurrency(merchant.total)}, ${merchant.count} ${merchant.count === 1 ? "transaction" : "transactions"}, ${merchant.percentage.toFixed(1)} percent of expenses`}
            accessibilityHint="Groups transactions that share this name prefix."
            style={{ minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 7, backgroundColor: selected ? theme.colors.backgroundSecondary : "transparent" }}
          >
            <Text style={{ color: selected ? theme.colors.primary : theme.colors.textTertiary, width: 20, fontSize: 12, fontWeight: "700" }}>{String(index + 1).padStart(2, "0")}</Text>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text numberOfLines={1} style={{ color: theme.colors.text, fontSize: 12, fontWeight: "600" }}>{merchant.merchant_name}</Text>
              <Text style={subtitle}>{merchant.count} {merchant.count === 1 ? "transaction" : "transactions"}</Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 3 }}>
              <Text numberOfLines={1} style={{ color: theme.colors.text, fontSize: 12, fontWeight: "700" }}>{formatCurrency(merchant.total)}</Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{merchant.percentage.toFixed(1)}%</Text>
            </View>
          </Pressable>;
        })}
      </View> : <Text style={subtitle}>No merchant spending in this period yet.</Text>}
      {merchantSelection && <Animated.Text key={`merchant-${merchantSelection.merchant_name}`} entering={detailEntrance} accessibilityLiveRegion="polite" style={subtitle}>
        {merchantSelection.merchant_name}: {merchantSelection.percentage.toFixed(1)}% of expense spending.
      </Animated.Text>}
    </Animated.View>

    <Animated.View entering={graphEntrance} layout={graphLayout} style={card}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={title}>Spending by category</Text>
          <Text style={subtitle}>Top five · tap a category to see its transactions</Text>
        </View>
        <Pressable onPress={() => router.push("/transactions")} accessibilityRole="button" hitSlop={8} style={{ minHeight: 44, justifyContent: "center", paddingLeft: 8 }}>
          <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "700" }}>View all</Text>
        </Pressable>
      </View>
      <Text style={subtitle}>Categorized expenses only; totals may include balance adjustments.</Text>
      {categories.length ? <View style={{ gap: 3 }}>
        {categories.slice(0, 5).map((category, index) => <Pressable
          key={category.category_id}
          onPress={() => openCategory(category.category_id)}
          accessibilityRole="button"
          accessibilityLabel={`${category.category_name}, ${formatCurrency(category.total)}, ${category.percentage.toFixed(1)} percent of spending`}
          accessibilityHint="Opens transactions filtered to this category and period."
          style={{ minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 7, paddingHorizontal: 5, borderBottomWidth: index === Math.min(4, categories.length - 1) ? 0 : 1, borderBottomColor: theme.colors.border }}
        >
          <View style={{ width: 26, height: 26, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: (category.category_color || theme.colors.primary) + "20" }}>
            <Text style={{ color: category.category_color || theme.colors.primary, fontSize: 12, fontWeight: "700" }}>{index + 1}</Text>
          </View>
          <Text numberOfLines={1} style={{ color: theme.colors.text, flex: 1, minWidth: 0, fontSize: 12, fontWeight: "600" }}>{category.category_name}</Text>
          <View style={{ alignItems: "flex-end", gap: 3 }}>
            <Text numberOfLines={1} style={{ color: theme.colors.text, fontSize: 12, fontWeight: "700" }}>{formatCurrency(category.total)}</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{category.percentage.toFixed(1)}%</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={17} color={theme.colors.textSecondary} />
        </Pressable>)}
        {categories[0] && <Text style={{ color: theme.colors.textSecondary, fontSize: 12, paddingTop: 3 }}>
          {categories[0].category_name} is your largest category at {categories[0].percentage.toFixed(1)}% of recorded spending.
        </Text>}
      </View> : <Text style={{ ...subtitle, textAlign: "center", paddingVertical: 10 }}>No spending in this period yet.</Text>}
    </Animated.View>

    <Animated.View entering={graphEntrance} layout={graphLayout} style={card}>
      <View style={{ gap: 4 }}>
        <Text style={title}>Needs, wants & savings</Text>
        <Text style={subtitle}>How your money is classified this period</Text>
      </View>
      {nwsTotal > 0 ? <>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16, paddingVertical: 3 }}>
          <Pressable
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            onPress={(event) => {
              const index = ringSegmentAtPosition(event.nativeEvent.locationX, event.nativeEvent.locationY, nwsParts.map((part) => part.value));
              if (index !== null) setSelectedNeedsWants({ key: requestKey, index });
            }}
          >
            <Svg width={104} height={104} pointerEvents="none">
              <Circle cx="52" cy="52" r={ringRadius} fill="none" stroke={theme.colors.backgroundSecondary} strokeWidth={ringStroke} />
              {nwsParts.reduce<{ offset: number; circles: React.ReactNode[] }>((accumulator, part, index) => {
                const portion = part.value / nwsTotal;
                if (portion > 0) {
                  accumulator.circles.push(
                    <Circle
                      key={part.label}
                      cx="52"
                      cy="52"
                      r={ringRadius}
                      fill="none"
                      stroke={part.color}
                      strokeWidth={needsWantsIndex === index ? ringStroke + 4 : ringStroke}
                      opacity={needsWantsIndex === null || needsWantsIndex === index ? 1 : 0.45}
                      strokeDasharray={`${portion * ringCircumference} ${ringCircumference}`}
                      strokeDashoffset={-accumulator.offset * ringCircumference}
                      strokeLinecap="butt"
                      rotation="-90"
                      origin="52, 52"
                    />,
                  );
                }
                accumulator.offset += portion;
                return accumulator;
              }, { offset: 0, circles: [] }).circles}
              <Circle cx="52" cy="52" r="28" fill={theme.colors.surface} />
            </Svg>
          </Pressable>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Largest share</Text>
            <Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>{dominantNws?.label}</Text>
            <Text style={{ color: dominantNws?.color, fontSize: 12, fontWeight: "700" }}>
              {dominantNws ? `${formatCurrency(dominantNws.value)} · ${(dominantNws.value / nwsTotal * 100).toFixed(1)}%` : ""}
            </Text>
          </View>
        </View>
      </> : <Text style={{ ...subtitle, paddingVertical: 6 }}>Add categorized transactions to see your spending profile.</Text>}
      <View style={{ flexDirection: "row", gap: 6 }}>
        {nwsParts.map((part, index) => {
          const selected = needsWantsIndex === index;
          const percentage = nwsTotal > 0 ? part.value / nwsTotal * 100 : 0;
          return <Pressable
            key={part.label}
            onPress={() => setSelectedNeedsWants({ key: requestKey, index })}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${part.label}, ${formatCurrency(part.value)}, ${percentage.toFixed(1)} percent`}
            style={{ flex: 1, minWidth: 0, minHeight: 56, gap: 3, paddingHorizontal: 6, paddingVertical: 5, borderRadius: 11, backgroundColor: selected ? theme.colors.backgroundSecondary : "transparent" }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: part.color }} />
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, color: theme.colors.textSecondary, fontSize: 12, fontWeight: "600" }}>{part.label}</Text>
            </View>
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={{ color: theme.colors.text, fontSize: 12, fontWeight: "700" }}>{formatCurrency(part.value)}</Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{percentage.toFixed(1)}%</Text>
          </Pressable>;
        })}
      </View>
      {needsWantsIndex !== null && <Animated.Text key={`nws-${needsWantsIndex}`} entering={detailEntrance} accessibilityLiveRegion="polite" style={subtitle}>
        {nwsParts[needsWantsIndex].label}: {formatCurrency(nwsParts[needsWantsIndex].value)} · {(nwsTotal > 0 ? nwsParts[needsWantsIndex].value / nwsTotal * 100 : 0).toFixed(1)}%.
      </Animated.Text>}
      <View style={{ height: 1, backgroundColor: theme.colors.border }} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <Text numberOfLines={2} style={{ ...subtitle, flex: 1 }}>Inspect transactions behind your spending profile.</Text>
        <Pressable onPress={() => router.push("/transactions")} accessibilityRole="button" hitSlop={8} style={{ minHeight: 44, justifyContent: "center", paddingLeft: 8 }}>
          <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "700" }}>Inspect</Text>
        </Pressable>
      </View>
    </Animated.View>
  </>;
}
