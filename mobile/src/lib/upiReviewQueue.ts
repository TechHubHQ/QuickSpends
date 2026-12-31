import AsyncStorage from "@react-native-async-storage/async-storage";

export const UPI_REVIEW_KEY = "quickspends_upi_review_v1";

export async function removeUPIReviewItem(id: string) {
  const raw = await AsyncStorage.getItem(UPI_REVIEW_KEY);
  if (!raw) return;
  const queue = JSON.parse(raw) as Array<{ id: string }>;
  await AsyncStorage.setItem(UPI_REVIEW_KEY, JSON.stringify(queue.filter((item) => item.id !== id)));
}
