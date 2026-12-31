import { MaterialCommunityIcons } from "@expo/vector-icons";
import { format } from "date-fns";
import { Image } from "expo-image";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { QSHeader } from "../components/QSHeader";
import { useAuth } from "../context/AuthContext";
import { TagWithSpending, useTags } from "../hooks/useTags";
import { Trip, useTrips } from "../hooks/useTrips";
import { useTheme } from "../theme/ThemeContext";

type CollectionKind = "trips" | "events";
const tripFallbacks = [require("../../assets/stitch/coorg.png"), require("../../assets/stitch/jaipur.png"), require("../../assets/stitch/goa.png")];
const eventFallbacks = [require("../../assets/stitch/dinner.png"), require("../../assets/stitch/wedding.png"), require("../../assets/stitch/diwali.png")];

export default function QSCollectionScreen({ kind }: { kind: CollectionKind }) {
  const { theme } = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { getTripsByUser } = useTrips();
  const { getAllTagsWithSpending } = useTags();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [events, setEvents] = useState<TagWithSpending[]>([]);
  const [loading, setLoading] = useState(false);
  const isTrips = kind === "trips";
  const title = isTrips ? "Trips" : "Events";
  const accent = theme.colors.primary;

  const load = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      if (isTrips) setTrips(await getTripsByUser(user.id));
      else setEvents((await getAllTagsWithSpending(user.id)).filter((tag) => tag.is_event && !!tag.event_date));
    } finally {
      setLoading(false);
    }
  }, [user?.id, isTrips, getTripsByUser, getAllTagsWithSpending]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const rows = useMemo(() => (isTrips ? trips : events).slice(), [isTrips, trips, events]);
  const activeRows = isTrips ? trips.filter((trip) => trip.status !== "completed") : events.filter((event) => new Date(event.event_date || 0).getTime() >= Date.now() - 86400000);
  const pastRows = isTrips ? trips.filter((trip) => trip.status === "completed") : events.filter((event) => new Date(event.event_date || 0).getTime() < Date.now() - 86400000);
  const totalSpent = isTrips ? activeRows.reduce((sum, trip) => sum + (trip as Trip).totalSpent, 0) : activeRows.reduce((sum, event) => sum + (event as TagWithSpending).spent, 0);
  const goTo = (id?: string | null) => {
    if (isTrips && id) router.push({ pathname: "/trip/[id]", params: { id } });
    else if (id) router.push({ pathname: "/event/[id]", params: { id } });
  };

  const renderCard = (item: Trip | TagWithSpending, index: number, past = false) => {
    const isTrip = isTrips;
    const name = isTrip ? (item as Trip).name : (item as TagWithSpending).name;
    const spent = isTrip ? (item as Trip).totalSpent : (item as TagWithSpending).spent;
    const budget = Number(isTrip ? (item as Trip).budget : (item as TagWithSpending).budget) || 0;
    const when = isTrip
      ? `${format(new Date((item as Trip).startDate), "MMM d")} – ${format(new Date((item as Trip).endDate), "MMM d")}`
      : format(new Date((item as TagWithSpending).event_date || Date.now()), "MMM d");
    const status = isTrip ? (item as Trip).status : (past ? "past" : new Date((item as TagWithSpending).event_date || 0).toDateString() === new Date().toDateString() ? "today" : "upcoming");
    const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
    const image = isTrip ? (item as Trip).image : "";
    const source = image ? { uri: image } : (isTrip ? tripFallbacks[index % tripFallbacks.length] : eventFallbacks[index % eventFallbacks.length]);
    const left = Math.max(0, budget - spent);
    return <Pressable key={item.id} onPress={() => goTo(item.id)} style={({ pressed }) => ({ backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 20, overflow: "hidden", marginBottom: 14, opacity: pressed ? 0.86 : 1 })}>
      <View style={{ height: 126 }}><Image source={source} contentFit="cover" style={{ width: "100%", height: "100%" }} /><View style={{ position: "absolute", top: 12, right: 12, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: status === "active" || status === "today" ? "#064E3B" : "#1E3A8A" }}><Text style={{ color: "#D1FAE5", fontSize: 11, fontWeight: "700", textTransform: "capitalize" }}>{status}</Text></View></View>
      <View style={{ padding: 16, gap: 7 }}>
        <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: "700" }}>{name}</Text>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{when} · {isTrip ? `${(item as Trip).locations?.join(" · ") || "Trip"}` : (item as TagWithSpending).event_type || "Event"}</Text>
        {budget > 0 && <><View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 5 }}><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>{`Spent ₹${spent.toLocaleString("en-IN")} of ₹${budget.toLocaleString("en-IN")}`}</Text><Text style={{ color: accent, fontSize: 12, fontWeight: "700" }}>₹{left.toLocaleString("en-IN")} left</Text></View><View style={{ height: 7, backgroundColor: "#1E3353", borderRadius: 99, overflow: "hidden" }}><View style={{ width: `${pct}%`, height: "100%", borderRadius: 99, backgroundColor: accent }} /></View></>}
        {budget <= 0 && <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>₹{spent.toLocaleString("en-IN")} tracked · Open details</Text>}
      </View>
    </Pressable>;
  };

  const action = <Pressable accessibilityRole="button" accessibilityLabel={isTrips ? "Create trip" : "Create event"} onPress={() => router.push(isTrips ? "/create-trip" : "/tags-management" as never)} style={{ height: 40, paddingHorizontal: 13, borderRadius: 999, backgroundColor: accent, flexDirection: "row", alignItems: "center", gap: 5 }}><MaterialCommunityIcons name="plus" size={18} color={theme.colors.onPrimary} /><Text style={{ color: theme.colors.onPrimary, fontSize: 12, fontWeight: "700" }}>New {isTrips ? "trip" : "event"}</Text></Pressable>;

  return <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 130 }}>
      <QSHeader title={title} showBack onBackPress={() => router.back()} rightElement={action} style={{ marginHorizontal: -20 }} />
      <View style={{ backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderWidth: 1, borderRadius: 20, padding: 16, marginTop: 4, marginBottom: 24, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Active {isTrips ? "trip" : "event"} spend</Text><Text style={{ color: theme.colors.text, fontSize: 28, fontWeight: "700", marginTop: 2 }}>₹{totalSpent.toLocaleString("en-IN")}</Text></View>
        <View style={{ alignItems: "flex-end" }}><Text style={{ color: theme.colors.success, fontSize: 12, fontWeight: "700" }}>{activeRows.length} active</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 4 }}>{pastRows.length} past</Text></View>
      </View>
      {loading && rows.length === 0 ? <ActivityIndicator color={accent} style={{ marginTop: 42 }} /> : <>
        <Text style={{ color: theme.colors.text, fontSize: 16, fontWeight: "700", marginBottom: 12 }}>Active & upcoming</Text>
        {activeRows.length ? activeRows.map((item, index) => renderCard(item, index)) : <EmptyCollection kind={kind} onCreate={() => router.push(isTrips ? "/create-trip" : "/tags-management" as never)} />}
        {pastRows.length > 0 && <><Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 14, marginBottom: 12 }}>{isTrips ? "Past trips" : "Past events"}</Text>{pastRows.map((item, index) => renderCard(item, index, true))}</>}
      </>}
    </ScrollView>
  </View>;
}

function EmptyCollection({ kind, onCreate }: { kind: CollectionKind; onCreate: () => void }) {
  const { theme } = useTheme();
  return <Pressable onPress={onCreate} style={{ minHeight: 150, padding: 20, alignItems: "center", justifyContent: "center", borderRadius: 20, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, gap: 8 }}><MaterialCommunityIcons name={(kind === "trips" ? "airplane-outline" : "calendar-star") as never} size={32} color={theme.colors.primary} /><Text style={{ color: theme.colors.text, fontSize: 15, fontWeight: "700" }}>{kind === "trips" ? "No trips planned yet" : "No active events"}</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>Tap to create one</Text></Pressable>;
}
