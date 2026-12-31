import { MaterialCommunityIcons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { QSHeader } from "../components/QSHeader";
import { UPI_REVIEW_KEY } from "../lib/upiReviewQueue";
import { useTheme } from "../theme/ThemeContext";
import { cleanUPIText, detectUPIDetails } from "../utils/upiDetection";

type DetectedPayment = { id: string; merchant: string; amount: number; date: string; upiId: string; app: string; transactionId?: string; accountLast4?: string; categoryId?: string; type?: "income" | "expense"; rawText?: string; name: string; description: string };
const seed: DetectedPayment[] = [
  { id: "upi-demo-1", merchant: "Blue Tokai Coffee", amount: 385, date: new Date(Date.now() - 1000 * 60 * 48).toISOString(), upiId: "bluetokai@okaxis", app: "Google Pay", transactionId: "GPay-240318-781204", accountLast4: "4821", categoryId: "cat-dining", type: "expense", rawText: "Google Pay: You paid INR 385.00 to Blue Tokai Coffee (bluetokai@okaxis). UPI transaction ID: GPay-240318-781204. Debited from account ending 4821.", name: "Blue Tokai Coffee", description: "Coffee with the team" },
  { id: "upi-demo-2", merchant: "Metro Mart", amount: 1240, date: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(), upiId: "metromart@paytm", app: "PhonePe", transactionId: "P240318162045938", accountLast4: "4821", categoryId: "cat-groceries", type: "expense", rawText: "PhonePe: INR 1,240 paid to Metro Mart (metromart@paytm). UPI txn ID: P240318162045938. A/c ending 4821.", name: "Metro Mart", description: "" },
  { id: "upi-demo-3", merchant: "Ravi Kumar", amount: 650, date: new Date(Date.now() - 1000 * 60 * 60 * 22).toISOString(), upiId: "ravikumar@oksbi", app: "BHIM", transactionId: "BHIM3187221049", accountLast4: "4821", categoryId: "cat-dining", type: "expense", rawText: "BHIM: You sent Rs. 650 to Ravi Kumar (ravikumar@oksbi). UTR: BHIM3187221049. A/c XX4821.", name: "Ravi Kumar", description: "Shared dinner" },
];

export default function QSUPIReviewScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [items, setItems] = useState<DetectedPayment[]>([]);
  const [ready, setReady] = useState(false);
  const [previewEmpty, setPreviewEmpty] = useState(false);

  const refresh = useCallback(async () => {
    const raw = await AsyncStorage.getItem(UPI_REVIEW_KEY);
    const cached = raw ? JSON.parse(raw) as DetectedPayment[] : seed;
    const data = cached.map((item) => {
      const defaults = seed.find((demo) => demo.id === item.id);
      const merged = { ...defaults, ...item } as DetectedPayment;
      const detected = detectUPIDetails(merged.rawText || "", merged);
      return {
        ...merged,
        ...detected,
        transactionId: detected.transactionId || defaults?.transactionId,
        name: cleanUPIText(item.name || detected.merchant || defaults?.merchant || "UPI payment") || "UPI payment",
        description: cleanUPIText(item.description || defaults?.description || "") || "",
      };
    });
    await AsyncStorage.setItem(UPI_REVIEW_KEY, JSON.stringify(data));
    setItems(data);
    setReady(true);
  }, []);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const save = async (next: DetectedPayment[]) => { setItems(next); await AsyncStorage.setItem(UPI_REVIEW_KEY, JSON.stringify(next)); };
  const displayedItems = previewEmpty ? [] : items;

  return <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
    <QSHeader title="Review detected payments" showBack onBackPress={() => router.back()} rightElement={<View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>{__DEV__ && items.length > 0 && <Pressable onPress={() => setPreviewEmpty((value) => !value)}><Text style={{ color: theme.colors.primary, fontSize: 11 }}>{previewEmpty ? "Show queue" : "Preview empty"}</Text></Pressable>}<View style={{ paddingHorizontal: 9, paddingVertical: 5, borderRadius: 99, backgroundColor: "#451A03" }}><Text style={{ color: "#FEF3C7", fontSize: 11, fontWeight: "700" }}>{items.length} left</Text></View></View>} />
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 44 }} keyboardShouldPersistTaps="handled">
      <Text style={{ color: theme.colors.textSecondary, fontSize: 13, lineHeight: 19, marginBottom: 16 }}>Detected UPI activity waits here for your confirmation. Review each payment before adding it to your transaction history.</Text>
      {ready && displayedItems.length === 0 && <View style={{ alignItems: "center", paddingVertical: 55 }}><MaterialCommunityIcons name="check-circle-outline" size={48} color={theme.colors.primary} /><Text style={{ color: theme.colors.text, fontSize: 18, fontWeight: "700", marginTop: 12 }}>You’re all caught up</Text><Text style={{ color: theme.colors.textSecondary, marginTop: 6 }}>New UPI payments will show up here.</Text></View>}
      {displayedItems.map((item) => <View key={item.id} style={{ backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 20, padding: 16, marginBottom: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 15 }}>
          <View style={{ width: 43, height: 43, borderRadius: 14, backgroundColor: "#E8F1FF", justifyContent: "center", alignItems: "center" }}><MaterialCommunityIcons name="arrow-top-right" size={23} color="#2F67D8" /></View>
          <View style={{ flex: 1, marginLeft: 11 }}><Text style={{ color: theme.colors.text, fontWeight: "700", fontSize: 16 }}>{item.merchant}</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 3 }}>{item.app} · {new Date(item.date).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</Text></View>
          <Text style={{ color: theme.colors.text, fontSize: 17, fontWeight: "800" }}>₹{item.amount.toLocaleString("en-IN")}</Text>
        </View>
        <View style={{ borderTopWidth: 1, borderTopColor: theme.colors.border, paddingTop: 13, marginBottom: 14 }}><Text style={{ color: theme.colors.textTertiary, fontSize: 11, fontWeight: "700", letterSpacing: 0.7 }}>PAID TO</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 13, marginTop: 4 }}>{item.upiId}</Text></View>
        {!!item.transactionId && <View style={{ marginBottom: 14 }}><Text style={{ color: theme.colors.textTertiary, fontSize: 11, fontWeight: "700", letterSpacing: 0.7 }}>UPI TRANSACTION ID</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 13, marginTop: 4 }}>{item.transactionId}</Text></View>}
        {!!item.accountLast4 && <View style={{ marginBottom: 14 }}><Text style={{ color: theme.colors.textTertiary, fontSize: 11, fontWeight: "700", letterSpacing: 0.7 }}>DEBITED FROM</Text><Text style={{ color: theme.colors.textSecondary, fontSize: 13, marginTop: 4 }}>Account ending {item.accountLast4}</Text></View>}
        <View style={{ flexDirection: "row", gap: 9 }}><Pressable onPress={() => save(items.filter((entry) => entry.id !== item.id))} style={{ borderWidth: 1, borderColor: theme.colors.border, borderRadius: 12, paddingVertical: 12, alignItems: "center", width: 88 }}><Text style={{ color: theme.colors.textSecondary, fontWeight: "700" }}>Dismiss</Text></Pressable><Pressable onPress={() => router.push({ pathname: "/add-transaction", params: { initialType: item.type || "expense", initialName: item.name || item.merchant, initialAmount: String(item.amount), initialDate: item.date, initialDescription: item.description, initialReferenceId: item.transactionId || "", initialPaymentProvider: item.app, initialPayeeUpiId: item.upiId, initialAccountLast4: item.accountLast4 || "", initialCategoryId: item.categoryId || "", upiReviewId: item.id } })} style={{ flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: "center", backgroundColor: theme.colors.primary, flexDirection: "row", justifyContent: "center", gap: 7 }}><MaterialCommunityIcons name="arrow-right" size={18} color={theme.colors.onPrimary} /><Text style={{ color: theme.colors.onPrimary, fontWeight: "800" }}>Add transaction details</Text></Pressable></View>
      </View>)}
    </ScrollView>
  </View>;
}
