import { MaterialCommunityIcons } from "@expo/vector-icons";
import { format as dateFnsFormat, startOfMonth } from "date-fns";
import { useCallback, useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
} from "react-native";
import { Calendar, DateData } from "react-native-calendars";
import { useTheme } from "../../theme/ThemeContext";
import { formatCurrency } from "../../utils/format";

interface DayData {
  income: number;
  expense: number;
}

interface CashFlowCalendarProps {
  monthData: { date: string; fullDate: string; income: number; expense: number }[];
  loading?: boolean;
  error?: boolean;
  currentMonth: Date;
  onMonthChange: (month: Date) => void;
  rangeStart: Date;
  rangeEnd: Date;
}

export const CashFlowCalendar = ({
  monthData,
  loading,
  error,
  currentMonth,
  onMonthChange,
  rangeStart,
  rangeEnd,
}: CashFlowCalendarProps) => {
  const { theme } = useTheme();

  const dataMap = useMemo(() => {
    const map: Record<string, DayData> = {};
    for (const d of monthData) {
      const key = dateFnsFormat(new Date(d.fullDate), "yyyy-MM-dd");
      map[key] = { income: d.income, expense: d.expense };
    }
    return map;
  }, [monthData]);

  const goToPrevMonth = () =>
    onMonthChange(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1));

  const goToNextMonth = () =>
    onMonthChange(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));

  const monthLabel = dateFnsFormat(currentMonth, "MMMM yyyy");
  const canGoBack = currentMonth > startOfMonth(rangeStart);
  const canGoForward = currentMonth < startOfMonth(rangeEnd);
  const firstDay = dateFnsFormat(rangeStart, "yyyy-MM-dd");
  const lastDay = dateFnsFormat(rangeEnd, "yyyy-MM-dd");

  const renderDay = useCallback(
    ({ date, state }: { date?: DateData; state?: string }) => {
      if (!date) return null;
      const data = dataMap[date.dateString];
      const isToday = state === "today";
      const isDisabled = date.dateString < firstDay || date.dateString > lastDay;

      return (
        <View
          accessible
          accessibilityLabel={isDisabled ? `${dateFnsFormat(new Date(date.year, date.month - 1, date.day), "MMMM d")}, outside selected period` : `${dateFnsFormat(new Date(date.year, date.month - 1, date.day), "MMMM d")}, income ${formatCurrency(data?.income ?? 0)}, expense ${formatCurrency(data?.expense ?? 0)}`}
          style={{
            width: "100%",
            minHeight: 44,
            justifyContent: "flex-start",
            alignItems: "center",
            paddingTop: 2,
            opacity: isDisabled ? 0.3 : 1,
            backgroundColor: isToday ? theme.colors.primary + "12" : "transparent",
            borderRadius: 8,
          }}
        >
          <Text
            style={{
              fontSize: 13,
              fontWeight: isToday ? "800" : "600",
              color: isToday ? theme.colors.primary : theme.colors.text,
              marginBottom: 1,
            }}
          >
            {date.day}
          </Text>
          {data && (
            <View style={{ width: "100%", alignItems: "center", gap: 0 }}>
              <Text
                style={{
                  fontSize: 8,
                  fontWeight: "700",
                  color: theme.colors.success,
                  lineHeight: 10,
                }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                +{formatCurrency(data.income)}
              </Text>
              <Text
                style={{
                  fontSize: 8,
                  fontWeight: "700",
                  color: theme.colors.error,
                  lineHeight: 10,
                }}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                -{formatCurrency(data.expense)}
              </Text>
            </View>
          )}
        </View>
      );
    },
    [dataMap, theme, firstDay, lastDay],
  );

  return (
    <View
      style={{
        padding: 16,
        borderRadius: 20,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
      }}
    >
      <View
        style={{
          gap: 10,
          marginBottom: 12,
        }}
      >
        <Text
          style={{
            fontSize: 18,
            fontWeight: "700",
            color: theme.colors.text,
          }}
        >
          Cash flow calendar
        </Text>

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 }}>
          <Pressable
            onPress={goToPrevMonth}
            disabled={!canGoBack}
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            accessibilityState={{ disabled: !canGoBack }}
            style={({ pressed }) => ({
              opacity: !canGoBack ? 0.35 : pressed ? 0.6 : 1,
              padding: 6,
              backgroundColor: theme.colors.backgroundSecondary,
              borderRadius: 8,
            })}
          >
            <MaterialCommunityIcons
              name="chevron-left"
              size={20}
              color={theme.colors.text}
            />
          </Pressable>

          <Text
            style={{
              fontSize: 15,
              fontWeight: "700",
              color: theme.colors.text,
              minWidth: 140,
              textAlign: "center",
            }}
          >
            {monthLabel}
          </Text>

          <Pressable
            onPress={goToNextMonth}
            disabled={!canGoForward}
            accessibilityRole="button"
            accessibilityLabel="Next month"
            accessibilityState={{ disabled: !canGoForward }}
            style={({ pressed }) => ({
              opacity: !canGoForward ? 0.35 : pressed ? 0.6 : 1,
              padding: 6,
              backgroundColor: theme.colors.backgroundSecondary,
              borderRadius: 8,
            })}
          >
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={theme.colors.text}
            />
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={{ height: 260, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
        </View>
      ) : error ? (
        <Text style={{ color: theme.colors.textSecondary, textAlign: "center", paddingVertical: 24 }}>Calendar unavailable. Retry above.</Text>
      ) : (
        <Calendar
          initialDate={dateFnsFormat(currentMonth, "yyyy-MM-dd")}
          hideExtraDays
          hideArrows
          renderHeader={() => null}
          disableMonthChange
          showSixWeeks={false}
          firstDay={1}
          dayComponent={renderDay}
          theme={{
            backgroundColor: "transparent",
            calendarBackground: "transparent",
            weekVerticalMargin: 0,
            todayTextColor: theme.colors.primary,
            textSectionTitleColor: theme.colors.textSecondary,
            textDayHeaderFontSize: 11,
          }}
        />
      )}

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          marginTop: 12,
          paddingTop: 12,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border + "40",
        }}
      >
        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: theme.colors.success,
          }}
        >
          Income
        </Text>
        <Text
          style={{
            fontSize: 13,
            fontWeight: "600",
            color: theme.colors.error,
          }}
        >
          Expense
        </Text>
      </View>
    </View>
  );
};
