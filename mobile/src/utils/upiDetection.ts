export interface DetectedUPIDetails {
  transactionId?: string;
  merchant?: string;
  upiId?: string;
  app?: string;
  amount?: number;
  date?: string;
  accountLast4?: string;
  type?: "income" | "expense";
}

/** Normalize common broken UTF-8 fragments from copied SMS and notification text. */
export function cleanUPIText(value?: string): string | undefined {
  if (!value) return value;
  return value
    .replace(/\u00C3\u00A2\u00E2\u20AC\u0161\u00C2\u00B9|\u00E2\u201A\u00B9/g, "INR ")
    .replace(/\u00C3\u00A2\u00E2\u20AC\u00A2|\u00E2\u20AC\u00A2|\u00C2\u00B7/g, " · ")
    .replace(/\u00E2\u20AC\u201C|\u00E2\u20AC\u201D/g, "—")
    .replace(/\u00E2\u20AC\u2122/g, "'")
    .replace(/\u00E2\u20AC\u0153|\u00E2\u20AC\u009D/g, '"')
    .replace(/\uFFFD/g, "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Extract common fields from a UPI SMS/notification body while preserving supplied values. */
export function detectUPIDetails(message: string, fallback: DetectedUPIDetails = {}): DetectedUPIDetails {
  const text = cleanUPIText(message) || "";
  const transactionId = text.match(/\b(?:UPI\s*)?(?:txn|transaction|ref|utr)(?:\s*(?:id|no\.?|number))?\s*[:#-]?\s*([A-Z0-9-]{6,})/i)?.[1];
  const vpa = text.match(/[A-Z0-9._-]+@[A-Z0-9.-]+/i)?.[0];
  const amountMatch = text.match(/(?:₹|\bINR\b|\bRs\.?\s*)\s*([\d,]+(?:\.\d{1,2})?)/i);
  const merchant = text.match(/(?:paid\s+to|sent\s+to|payment\s+to|received\s+from|credited\s+from)\s+([^,.;\n(]+)/i)?.[1]?.trim();
  const accountLast4 = text.match(/(?:a\/?c|account|card)(?:\s+no\.?)?\s*(?:ending|xx|x{2,})\s*(\d{4})/i)?.[1]
    || text.match(/\b(?:ending|last\s*4)\s*(\d{4})\b/i)?.[1];
  const app = /google\s*pay|gpay/i.test(text) ? "Google Pay"
    : /phonepe/i.test(text) ? "PhonePe"
      : /paytm/i.test(text) ? "Paytm"
        : /bhim/i.test(text) ? "BHIM" : undefined;
  const type = /received|credited/i.test(text) ? "income" : /paid|debited|sent/i.test(text) ? "expense" : undefined;
  const parsedAmount = amountMatch ? Number(amountMatch[1].replace(/,/g, "")) : undefined;
  const isoDate = text.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
  const dayFirstDate = text.match(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d{2})(?:\s+(\d{1,2}):(\d{2}))?/);
  let parsedDate: string | undefined;
  if (isoDate) {
    parsedDate = new Date(Number(isoDate[1]), Number(isoDate[2]) - 1, Number(isoDate[3]), Number(isoDate[4] || 12), Number(isoDate[5] || 0)).toISOString();
  } else if (dayFirstDate) {
    parsedDate = new Date(Number(dayFirstDate[3]), Number(dayFirstDate[2]) - 1, Number(dayFirstDate[1]), Number(dayFirstDate[4] || 12), Number(dayFirstDate[5] || 0)).toISOString();
  }

  return {
    ...fallback,
    transactionId: cleanUPIText(transactionId || fallback.transactionId),
    merchant: cleanUPIText(merchant || fallback.merchant),
    upiId: cleanUPIText(vpa || fallback.upiId),
    app: cleanUPIText(app || fallback.app),
    amount: parsedAmount || fallback.amount,
    date: parsedDate || fallback.date,
    accountLast4: accountLast4 || fallback.accountLast4,
    type: type || fallback.type,
  };
}
