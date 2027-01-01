import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  Text,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  FadeInRight,
  FadeInUp,
} from "react-native-reanimated";
import { QSHeader } from "../components/QSHeader";
import { QSInfoSheet } from "../components/QSInfoSheet";
import { QSTabbedSection } from "../components/QSTabbedSection";
import { QSTransactionIndicators } from "../components/QSTransactionIndicators";
import { useAuth } from "../context/AuthContext";
import { useAccounts } from "../hooks/useAccounts";
import { Budget, useBudgets } from "../hooks/useBudgets";
import { useNotifications } from "../hooks/useNotifications";
import { useTransactions } from "../hooks/useTransactions";
import { Trip, useTrips } from "../hooks/useTrips";
import { useTags } from "../hooks/useTags";
import { createStyles } from "../styles/QSHome.styles";
import { useTheme } from "../theme/ThemeContext";
import { getBudgetStatus } from "../utils/budgetPeriod";
import { getEventImageSource } from "../utils/eventImages";
import { getSafeIconName } from "../utils/iconMapping";
import { getTripFallbackImage } from "../utils/tripImages";

export default function QSHomeScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const isDark = theme.isDark;
  const styles = createStyles(theme);
  const { user } = useAuth();
  const { getAccountsByUser } = useAccounts();
  const { getRecentTransactions, getBalanceTrend } = useTransactions();
  const { getBudgetsWithSpending } = useBudgets();
  const { getTripsByUser } = useTrips();
  const { getAllTagsWithSpending, ensureSystemTags } = useTags();

  const [isBalanceVisible, setIsBalanceVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showBalanceInfo, setShowBalanceInfo] = useState(false);
  const HOME_TABS = [
    { key: "budgets", label: "Budgets" },
    { key: "trips", label: "Trips" },
    { key: "events", label: "Events" },
  ];

  const [activeTab, setActiveTab] = useState<"budgets" | "trips" | "events">("budgets");
  const [unreadCount, setUnreadCount] = useState(0);
  const { getUnreadCount } = useNotifications();
  const [totalBalance, setTotalBalance] = useState(0);
  const [balanceTrend, setBalanceTrend] = useState({
    percentage: 0,
    trend: "up" as "up" | "down",
  });
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]); // Added accounts state
  const [transactions, setTransactions] = useState<any[]>([]);
  const [upiReviewCount, setUpiReviewCount] = useState(3);
  const [activeEvents, setActiveEvents] = useState<any[]>([]);
  useEffect(() => {
    if (accounts.length > 0) {
      let availableBalance = 0;

      accounts.forEach((acc: any) => {
        // Skip linked accounts (children of shared cards) to avoid double counting
        if (acc.linked_account_id) return;

        // Only include liquid assets: Bank, Cash, Debit Card
        const isLiquid =
          acc.type === "bank" ||
          acc.type === "cash" ||
          (acc.type === "card" && acc.card_type === "debit");
        if (isLiquid) {
          availableBalance += acc.balance;
        }
      });

      setTotalBalance(availableBalance);

      if (user?.id) {
        getBalanceTrend(user.id, availableBalance).then(setBalanceTrend);
      }
    }
  }, [accounts, user, getBalanceTrend]);

  const fetchData = useCallback(async () => {
    if (!user) return;

    setRefreshing(true);
    try {
      ensureSystemTags(user.id);
      const [
        accountsData,
        transactionsData,
        budgetsData,
        tripsData,
      ] = await Promise.all([
        getAccountsByUser(user.id),
        getRecentTransactions(user.id, 5),
        getBudgetsWithSpending(user.id),
        getTripsByUser(user.id),
      ]);

      setAccounts(accountsData);

      // Calculate initial balance using Liquid Assets logic
      let availableBalance = 0;

      accountsData.forEach((acc: any) => {
        // Skip linked accounts (children of shared cards) to avoid double counting
        if (acc.linked_account_id) return;

        // Only include liquid assets: Bank, Cash, Debit Card
        const isLiquid =
          acc.type === "bank" ||
          acc.type === "cash" ||
          (acc.type === "card" && acc.card_type === "debit");

        if (isLiquid) {
          availableBalance += acc.balance;
        }
      });

      setTotalBalance(availableBalance);

      const trendData = await getBalanceTrend(user.id, availableBalance);
      setBalanceTrend(trendData);

      setTransactions(transactionsData);
      setBudgets(budgetsData);
      setTrips(tripsData);

      // Fetch active events (events with future dates and budgets)
      const allTagSpending = await getAllTagsWithSpending(user.id);
      const events = allTagSpending
        .filter((t: any) => t.is_event && t.event_date)
        .sort((a: any, b: any) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
      setActiveEvents(events);
    } catch (error) {
    } finally {
      setRefreshing(false);
    }
  }, [
    user,
    getAccountsByUser,
    getRecentTransactions,
    getBudgetsWithSpending,
    getTripsByUser,
    getBalanceTrend,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (!user) return;
    getUnreadCount(user.id).then(setUnreadCount);
    const interval = setInterval(async () => {
      const count = await getUnreadCount(user.id);
      setUnreadCount(count);
    }, 10000);
    return () => clearInterval(interval);
  }, [user, getUnreadCount]);

  useFocusEffect(
    useCallback(() => {
      fetchData();
      AsyncStorage.getItem("quickspends_upi_review_v1").then((raw) => {
        if (raw) setUpiReviewCount(JSON.parse(raw).length);
      });
    }, [fetchData]),
  );

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const upiReviewCard = (
    <Pressable
      onPress={() => router.push("/upi-review")}
      accessibilityRole="button"
      accessibilityLabel={`${upiReviewCount} UPI payments need review`}
      style={({ pressed }) => ({
        marginHorizontal: theme.spacing.l, marginTop: 8, marginBottom: 4, padding: 12,
        borderRadius: 18, backgroundColor: theme.isDark ? "#211E19" : "#FFF9ED",
        borderWidth: 1, borderColor: theme.isDark ? "#5D4828" : "#F3DCA9", flexDirection: "row",
        alignItems: "center", gap: 11, opacity: pressed ? 0.82 : 1,
      })}
    >
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: theme.isDark ? "#46351B" : "#FDECC8", alignItems: "center", justifyContent: "center" }}>
        <MaterialCommunityIcons name="bank-transfer-in" size={22} color={theme.colors.warning} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
          <Text style={{ color: theme.colors.text, fontSize: 14, fontWeight: "700" }}>Payments to review</Text>
          <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: theme.isDark ? "#46351B" : "#FDECC8" }}>
            <Text style={{ color: theme.isDark ? "#FCD58A" : "#8A5A09", fontSize: 9, fontWeight: "800", letterSpacing: 0.45 }}>UPI</Text>
          </View>
        </View>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 11, marginTop: 3 }}>{upiReviewCount} detected · Add details before saving</Text>
      </View>
      <View style={{ alignItems: "center", gap: 2 }}>
        <View style={{ minWidth: 27, height: 27, paddingHorizontal: 7, borderRadius: 14, backgroundColor: theme.colors.warning, alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#1C1917", fontSize: 12, fontWeight: "800" }}>{upiReviewCount}</Text></View>
        <MaterialCommunityIcons name="chevron-right" size={17} color={theme.isDark ? "#D3B371" : "#9A6B16"} />
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={fetchData}
            tintColor={theme.colors.primary}
          />
        }
      >
        <QSHeader
          rightElement={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Pressable
                onPress={() => router.push('/monthly-planner')}
                style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              >
                <MaterialCommunityIcons name="calendar-month-outline" size={24} color={theme.colors.text} />
              </Pressable>
              <View>
                <Pressable
                  onPress={() => router.push('/notifications')}
                  style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
                >
                  <MaterialCommunityIcons name="bell-outline" size={24} color={theme.colors.text} />
                </Pressable>
                {unreadCount > 0 && (
                  <View style={{
                    position: 'absolute', top: -2, right: -3,
                    width: 8, height: 8, borderRadius: 4,
                    backgroundColor: theme.colors.error,
                    borderWidth: 1.5, borderColor: theme.colors.background,
                  }} />
                )}
              </View>
            </View>
          }
        />
        {/* Balance Card */}
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <LinearGradient
            colors={
              theme.isDark ? ["#0F1D33", "#12213A"] : ["#FFFFFF", "#F1F5F9"]
            }
            start={{ x: 1, y: 0 }} // Start top right (Darker)
            end={{ x: 0, y: 1 }} // End bottom left (Lighter)
            style={styles.balanceCard}
          >
            <View style={styles.balanceDecoration} />
            <View style={styles.balanceLabelRow}>
              <View style={styles.balanceLabel}>
                <Text style={styles.balanceLabelText}>Total Balance</Text>
                <Pressable
                  onPress={() => setIsBalanceVisible(!isBalanceVisible)}
                  style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
                >
                  <MaterialCommunityIcons
                    name={isBalanceVisible ? "eye" : "eye-off"}
                    size={18}
                    color={isDark ? "#9FB3C8" : "#64748B"}
                  />
                </Pressable>
                <Pressable
                  onPress={() => setShowBalanceInfo(true)}
                  style={({ pressed }) => [{ marginLeft: 4 }, { opacity: pressed ? 0.7 : 1 }]}
                >
                  <MaterialCommunityIcons
                    name="information-outline"
                    size={16}
                    color={isDark ? "#9FB3C8" : "#64748B"}
                  />
                </Pressable>
              </View>
            </View>

            <Text style={styles.balanceAmount}>
              {isBalanceVisible ? formatCurrency(totalBalance) : "••••••••"}
            </Text>

            <View style={styles.balanceActions}>
              <Pressable
                style={({ pressed }) => [styles.addMoneyButton, { opacity: pressed ? 0.7 : 1 }]}
                onPress={() => {
                  // @ts-ignore
                  router.push({
                    pathname: "/add-transaction",
                    params: { initialType: "income" },
                  });
                }}
              >
                <MaterialCommunityIcons
                  name="plus"
                  size={20}
                  color={theme.colors.onPrimary}
                />
                <Text style={styles.addMoneyText}>Add Money</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.transferButton, { opacity: pressed ? 0.7 : 1 }]}
                onPress={() => {
                  // @ts-ignore
                  router.push({
                    pathname: "/add-transaction",
                    params: { initialType: "transfer" },
                  });
                }}
              >
                <MaterialCommunityIcons
                  name="swap-horizontal"
                  size={20}
                  color={theme.colors.text}
                />
                <Text style={styles.transferText}>Transfer</Text>
              </Pressable>
            </View>
          </LinearGradient>
        </Animated.View>
        {upiReviewCount > 0 && upiReviewCard}
        <View style={[styles.sectionHeader, { paddingRight: 0, marginTop: theme.spacing.m, marginBottom: 6 }]}>
          <QSTabbedSection
            tabs={HOME_TABS}
            activeTab={activeTab}
            onTabChange={(key) => setActiveTab(key as typeof activeTab)}
            variant="pill"
            fillWidth
          />
          {activeTab === "budgets" && (
            <Pressable
              onPress={() => router.push("/budgets")}
              style={({ pressed }) => ({
                paddingHorizontal: 9, paddingVertical: 7, borderRadius: 12,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "700" }}>See all</Text>
            </Pressable>
          )}
          {activeTab === "trips" && (
            <Pressable
              onPress={() => router.push("/trips")}
              style={({ pressed }) => ({
                paddingHorizontal: 9, paddingVertical: 7, borderRadius: 12,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "700" }}>See all</Text>
            </Pressable>
          )}
          {activeTab === "events" && (
            <Pressable
              onPress={() => router.push('/events')}
              style={({ pressed }) => ({
                paddingHorizontal: 9, paddingVertical: 7, borderRadius: 12,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "700" }}>See all</Text>
            </Pressable>
          )}
        </View>

        {activeTab === "budgets" ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.budgetScroll}
            snapToInterval={296}
            decelerationRate="fast"
          >
            {budgets.length > 0 ? (
              budgets.map((budget, index) => {
                const percentage = Math.max(0, Math.min(
                  budget.amount > 0 ? Math.floor((budget.spent / budget.amount) * 100) : 0,
                  100,
                ));
                const remaining = Math.max(0, budget.amount - budget.spent);
                const categoryColor = budget.category_color || theme.colors.primary;
                const status = getBudgetStatus(budget.amount, budget.spent);
                const statusColor = status === "No budget" ? theme.colors.textSecondary
                  : status === "Over budget" || status === "Limit reached" ? theme.colors.error
                    : status === "Near limit" ? theme.colors.warning : theme.colors.success;
                const periodLabel = budget.period === "yearly"
                  ? `Yearly · ${new Date().getFullYear()}`
                  : `Monthly · ${new Date().toLocaleDateString(undefined, { month: "short", year: "numeric" })}`;

                return (
                  <Animated.View
                    key={budget.id}
                    entering={FadeInRight.delay(200 + index * 50).springify()}
                  >
                    <Pressable
                      style={({ pressed }) => [styles.budgetCard, { opacity: pressed ? 0.7 : 1 }]}
                      onPress={() => {
                        // @ts-ignore
                        router.push({
                          pathname: `/budget-details/[id]`,
                          params: { id: budget.id },
                        });
                      }}
                    >
                      <LinearGradient
                        pointerEvents="none"
                        colors={[`${categoryColor}22`, theme.colors.card]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.budgetBackground}
                      />
                      <View pointerEvents="none" style={styles.budgetWatermark}>
                        <MaterialCommunityIcons name={getSafeIconName(budget.category_icon)} size={100} color={categoryColor} />
                      </View>
                      <View
                        style={{
                          flexDirection: "row",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <View style={styles.budgetHeaderLeft}>
                          <View
                            style={[
                              styles.budgetIconWrapper,
                              { backgroundColor: categoryColor + "20" },
                            ]}
                          >
                            <MaterialCommunityIcons
                              name={getSafeIconName(budget.category_icon)}
                              size={20}
                              color={categoryColor}
                            />
                          </View>
                          <Text style={styles.budgetName} numberOfLines={2}>
                            {budget.category_name}
                          </Text>
                        </View>
                        <View style={styles.budgetPercentageWrapper}>
                          <Text style={styles.budgetPercentage}>
                            {percentage}%
                          </Text>
                        </View>
                      </View>
                      <View style={styles.budgetMeta}>
                        <Text style={styles.budgetPeriod} numberOfLines={1}>{periodLabel}</Text>
                        <View style={[styles.budgetStatus, { backgroundColor: `${statusColor}20` }]}>
                          <Text style={[styles.budgetStatusText, { color: statusColor }]}>{status}</Text>
                        </View>
                      </View>
                      <View style={styles.tripFooter}>
                        <Text style={[styles.tripAmount, { color: theme.colors.text }]} numberOfLines={1}>
                          {budget.amount > 0 ? `${formatCurrency(remaining)} left` : "No budget"}
                        </Text>
                        <View style={styles.tripBudgetInfo}>
                          <Text style={[styles.tripBudgetText, { color: theme.colors.textSecondary }]}>
                            {formatCurrency(budget.spent)} / {formatCurrency(budget.amount)}
                          </Text>
                          <View style={[styles.tripProgressBar, { backgroundColor: categoryColor + "20" }]}>
                            <View
                              style={[
                                styles.tripProgressBarFill,
                                { backgroundColor: categoryColor, width: `${percentage}%` },
                              ]}
                            />
                          </View>
                        </View>
                      </View>
                    </Pressable>
                  </Animated.View>
                );
              })
            ) : (
              <View
                style={[
                  styles.budgetCard,
                  { justifyContent: "center" },
                ]}
              >
                <Text style={[styles.budgetName, { textAlign: "center" }]}>
                  No budgets set up yet
                </Text>
              </View>
            )}
          </ScrollView>
        ) : activeTab === "trips" ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tripScroll}
            snapToInterval={296}
            decelerationRate="fast"
          >
            {trips.length > 0 ? (
              trips.map((trip, index) => {
                const percentage = Math.min(
                  trip.budget > 0 ? Math.round((trip.totalSpent / trip.budget) * 100) : 0,
                  100,
                );
                const isActive = trip.status === "active";

                return (
                  <Animated.View
                    key={trip.id}
                    entering={FadeInRight.delay(200 + index * 50).springify()}
                  >
                    <Pressable
                      style={({ pressed }) => [
                        styles.tripCard,
                        isActive && styles.tripActiveBorder,
                        { opacity: pressed ? 0.7 : 1 }
                      ]}
                      onPress={() => {
                        // @ts-ignore
                        router.push({
                          pathname: `/trip/[id]`,
                          params: { id: trip.id },
                        });
                      }}
                    >
                      <Image
                        source={trip.image ? { uri: trip.image } : getTripFallbackImage(trip.id)}
                        style={styles.tripImage}
                        contentFit="cover"
                        transition={300}
                      />
                      <View style={styles.tripOverlay}>
                        <View style={styles.tripHeader}>
                          <View style={styles.tripHeaderLeft}>
                            <View style={styles.tripTypeIcon}>
                              <MaterialCommunityIcons
                                name="account"
                                size={14}
                                color="#FFFFFF"
                              />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text
                                style={styles.tripName}
                                numberOfLines={2}
                                ellipsizeMode="tail"
                              >
                                {trip.name}
                              </Text>
                              <Text style={styles.tripDate}>
                                {new Date(trip.startDate).toLocaleDateString(
                                  undefined,
                                  { month: "short", day: "numeric" },
                                )}{" "}
                                -{" "}
                                {new Date(trip.endDate).toLocaleDateString(
                                  undefined,
                                  { month: "short", day: "numeric" },
                                )}
                              </Text>
                            </View>
                          </View>
                          <View
                            style={[
                              styles.tripStatusBadge,
                              trip.status === "active"
                                ? styles.activeBadge
                                : trip.status === "upcoming"
                                  ? styles.upcomingBadge
                                  : styles.completedBadge,
                            ]}
                          >
                            <Text
                              style={[
                                styles.tripStatusText,
                                trip.status === "active"
                                  ? styles.activeStatusText
                                  : trip.status === "upcoming"
                                    ? styles.upcomingStatusText
                                    : styles.completedStatusText,
                              ]}
                            >
                              {trip.status}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.tripFooter}>
                          <Text style={styles.tripAmount} numberOfLines={1}>
                            {trip.budget > 0 ? `${formatCurrency(Math.max(0, trip.budget - trip.totalSpent))} left` : "No budget"}
                          </Text>
                          <View style={styles.tripBudgetInfo}>
                            <Text style={styles.tripBudgetText}>
                              {formatCurrency(trip.totalSpent)} / {formatCurrency(trip.budget)}
                            </Text>
                            <View style={styles.tripProgressBar}>
                              <View
                                style={[
                                  styles.tripProgressBarFill,
                                  { width: `${percentage}%` },
                                ]}
                              />
                            </View>
                          </View>
                        </View>
                      </View>
                    </Pressable>
                  </Animated.View>
                );
              })
            ) : (
              <View
                style={[
                  styles.tripCard,
                  { justifyContent: "center" },
                ]}
              >
                <Text
                  style={[
                    styles.tripName,
                    { textAlign: "center", color: theme.colors.text },
                  ]}
                >
                  No trips recorded yet
                </Text>
              </View>
            )}
          </ScrollView>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.eventsScroll}
            snapToInterval={296}
            decelerationRate="fast"
          >
            {activeEvents.length > 0 ? (
              activeEvents
                .filter((e: any) => new Date(e.event_date).getTime() > Date.now() - 86400000)
                .map((event: any, index: number) => {
                  const progressPercent = event.budget > 0 ? Math.min((event.spent / event.budget) * 100, 100) : 0;
                  const daysLeft = Math.ceil((new Date(event.event_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                  const eventIcon = (() => {
                    switch (event.event_type) {
                      case 'birthday': return 'cake-variant';
                      case 'marriage': return 'ring';
                      case 'anniversary': return 'heart-circle';
                      case 'festival': return 'party-popper';
                      case 'travel': return 'airplane';
                      default: return 'calendar-star';
                    }
                  })();
                  const eventAccent = (() => {
                    switch (event.event_type) {
                      case 'birthday': return '#FF6B6B';
                      case 'marriage': return '#A29BFE';
                      case 'anniversary': return '#F59E0B';
                      case 'festival': return '#10B981';
                      case 'travel': return '#3B82F6';
                      default: return theme.colors.primary;
                    }
                  })();

                  return (
                    <Animated.View key={event.id} entering={FadeInRight.delay(200 + index * 50).springify()}>
                      <Pressable
                        style={({ pressed }) => [styles.eventCard, { opacity: pressed ? 0.85 : 1 }]}
                        // @ts-ignore
                        onPress={() => router.push({ pathname: `/tag-details/[id]`, params: { id: event.id } })}
                      >
                        <Image
                          source={getEventImageSource(event.event_type)}
                          style={styles.eventCardImage}
                          contentFit="cover"
                          transition={300}
                        />
                        <View style={styles.tripOverlay}>
                          <View style={styles.tripHeader}>
                            <View style={styles.tripHeaderLeft}>
                              <View style={[styles.tripTypeIcon, { backgroundColor: `${eventAccent}AA` }]}>
                                <MaterialCommunityIcons name={eventIcon as any} size={14} color="#FFFFFF" />
                              </View>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.tripName} numberOfLines={1}>{event.name}</Text>
                                <Text style={styles.tripDate}>
                                  {(event.event_type || "Event")} · {new Date(event.event_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                                </Text>
                              </View>
                            </View>
                            <View style={[styles.tripStatusBadge, { borderColor: eventAccent, backgroundColor: `${eventAccent}33` }]}>
                              <Text style={[styles.tripStatusText, { color: "#FFFFFF" }]}>
                                {daysLeft > 0 ? `${daysLeft}d left` : daysLeft === 0 ? "Today!" : "Past"}
                              </Text>
                            </View>
                          </View>
                          <View style={styles.tripFooter}>
                            <Text style={styles.tripAmount} numberOfLines={1}>
                              {event.budget > 0 ? `${formatCurrency(Math.max(0, event.budget - event.spent))} left` : "No budget"}
                            </Text>
                            {event.budget > 0 && (
                              <View style={styles.tripBudgetInfo}>
                                <Text style={styles.tripBudgetText}>
                                  {formatCurrency(event.spent)} / {formatCurrency(event.budget)}
                                </Text>
                                <View style={styles.tripProgressBar}>
                                  <View
                                    style={[
                                      styles.tripProgressBarFill,
                                      { width: `${progressPercent}%`, backgroundColor: eventAccent },
                                    ]}
                                  />
                                </View>
                              </View>
                            )}
                          </View>
                        </View>
                      </Pressable>
                    </Animated.View>
                  );
                })
            ) : (
              <View style={[styles.budgetCard, { width: 280, height: 160, justifyContent: 'center', alignItems: 'center' }]}>
                <MaterialCommunityIcons name="calendar-star" size={32} color={theme.colors.textTertiary} />
                <Text style={[styles.budgetName, { textAlign: 'center', marginTop: 12 }]}>No active events</Text>
                <Text style={[styles.budgetRemaining, { textAlign: 'center', marginTop: 4 }]}>Tap + to create one</Text>
              </View>
            )}
          </ScrollView>
        )}

        {/* Recent Transactions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Transactions</Text>
          <Pressable
            onPress={() => router.push("/transactions")}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={styles.seeAllButton}>View All</Text>
          </Pressable>
        </View>

        <View style={styles.transactionList}>
          {transactions.length > 0 ? (
            transactions.map((item, index) => (
              <Animated.View
                key={item.id}
                entering={FadeInUp.delay(500 + index * 50).springify()}
              >
                <Pressable
                  style={({ pressed }) => [styles.transactionItem, { opacity: pressed ? 0.7 : 1 }]}
                  onPress={() => {
                    // @ts-ignore - Expo Router types
                    router.push({
                      pathname: "/transaction-details",
                      params: { transaction: JSON.stringify(item) },
                    });
                  }}
                >
                  <View style={styles.transactionLeft}>
                    <View style={styles.transactionIconBox}>
                      <MaterialCommunityIcons
                        name={
                          item.type === "transfer"
                            ? getSafeIconName(
                              item.category_icon || "swap-horizontal",
                            )
                            : item.name === "Opening Balance"
                              ? "wallet-plus"
                              : getSafeIconName(item.category_icon || "receipt")
                        }
                        size={24}
                        color={
                          item.category_color ||
                          (item.type === "transfer"
                            ? "#8B5CF6"
                            : item.name === "Opening Balance"
                              ? theme.colors.primary
                              : theme.colors.text)
                        }
                      />
                      {item.type === "transfer" && (
                        <View
                          style={{
                            position: "absolute",
                            bottom: -2,
                            right: -2,
                            backgroundColor: theme.colors.background,
                            borderRadius: 8,
                            borderWidth: 1,
                            borderColor: theme.colors.border,
                            padding: 1,
                          }}
                        >
                          <MaterialCommunityIcons
                            name="swap-horizontal"
                            size={10}
                            color={theme.colors.textSecondary}
                          />
                        </View>
                      )}
                    </View>
                    <View>
                      <Text style={styles.transactionName}>{item.name}</Text>
                      <View style={styles.transactionMeta}>
                        <Text style={styles.transactionTime}>
                          {new Date(item.date).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                          })}
                        </Text>
                        <QSTransactionIndicators
                          tripId={item.trip_id}
                          savingsId={item.savings_id}
                          loanId={item.loan_id}
                          tags={item.tags}
                        />
                      </View>
                      {item.tags && item.tags.length > 0 && (
                        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                          {item.tags.map((tag: any, i: number) => (
                            <Text key={i} style={{ fontSize: 10, color: tag.color, fontWeight: '500' }}>
                              {tag.name}{i < item.tags.length - 1 ? ', ' : ''}
                            </Text>
                          ))}
                        </View>
                      )}
                    </View>
                  </View>
                  <Text
                    style={[
                      styles.transactionAmount,
                      {
                        color:
                          item.type === "income"
                            ? "#48BB78"
                            : item.type === "expense"
                              ? "#F56565"
                              : theme.colors.text,
                      },
                    ]}
                  >
                    {item.type === "expense" ? "-" : "+"}
                    {formatCurrency(Math.abs(item.amount))}
                  </Text>
                </Pressable>
              </Animated.View>
            ))
          ) : (
            <View style={{ paddingVertical: 20, alignItems: "center" }}>
              <Text style={styles.transactionTime}>No recent transactions</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <QSInfoSheet
        visible={showBalanceInfo}
        onClose={() => setShowBalanceInfo(false)}
        title="Total Balance Ratio"
      >
        <View>
          <Text
            style={{
              fontSize: 16,
              fontWeight: "600",
              color: theme.colors.text,
              marginBottom: 4,
            }}
          >
            Available Liquid Funds
          </Text>
          <Text
            style={{
              fontSize: 14,
              color: theme.colors.textSecondary,
              lineHeight: 20,
            }}
          >
            This balance represents your immediately available funds for
            spending.
          </Text>
          <View
            style={{
              marginTop: 12,
              padding: 12,
              backgroundColor: theme.colors.card,
              borderRadius: 12,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <MaterialCommunityIcons
                name="check-circle"
                size={16}
                color={theme.colors.success}
                style={{ marginRight: 8 }}
              />
              <Text style={{ color: theme.colors.text, fontWeight: "500" }}>
                Includes: Bank Accounts, Cash, Debit Cards
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <MaterialCommunityIcons
                name="minus-circle"
                size={16}
                color={theme.colors.error}
                style={{ marginRight: 8 }}
              />
              <Text style={{ color: theme.colors.text, fontWeight: "500" }}>
                Excludes: Credit Cards, Loans
              </Text>
            </View>
          </View>
        </View>
      </QSInfoSheet>
    </View>
  );
}
