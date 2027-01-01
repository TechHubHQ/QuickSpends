import { endOfDay, startOfDay } from "date-fns";
import { useCallback, useState } from "react";
import { mockDataClient } from "../lib/mockDataClient";
import { classifyNws, NwsType } from "../utils/nwsClassification";

export interface TransactionTag {
  id: string;
  name: string;
  color: string;
  is_event?: boolean;
  event_type?: string | null;
}

export interface Transaction {
  id: string;
  user_id: string;
  account_id: string;
  category_id?: string;
  name: string;
  description?: string;
  transaction_reference?: string;
  payment_source?: string;
  payment_provider?: string;
  payee_upi_id?: string;
  amount: number;
  type: "income" | "expense" | "transfer";
  date: string;
  category_name?: string;
  category_icon?: string;
  category_color?: string;
  account_name?: string;
  trip_name?: string;
  recurring_frequency?: string;
  trip_id?: string;
  recurring_id?: string;
  to_account_id?: string;
  receipt_url?: string;
  savings_id?: string;
  savings_name?: string;
  loan_id?: string;
  tag_id?: string;
  tag_name?: string;
  tag_color?: string;
  tag_is_event?: boolean;
  tag_ids?: string[];
  tags?: TransactionTag[];
  nws_type?: NwsType | null;
}

// Batch-fetch tags from transaction_tags junction table and attach to transactions
async function attachTags(transactions: any[]): Promise<void> {
  if (transactions.length === 0) return;
  transactions.forEach(t => {
    if (!Array.isArray(t.tags)) t.tags = t.tags ? [t.tags] : [];
  });
  try {
    const ids = transactions.map(t => t.id);
    const { data: links } = await mockDataClient
      .from("transaction_tags")
      .select("transaction_id, tag_id")
      .in("transaction_id", ids);
    if (!links || links.length === 0) return;

    const tagIds = [...new Set(links.map((l: any) => l.tag_id))];
    const { data: tagData } = await mockDataClient
      .from("tags")
      .select("id, name, color, is_event, event_type")
      .in("id", tagIds);
    if (!tagData) return;

    const tagById: Record<string, TransactionTag> = {};
    tagData.forEach((t: any) => { tagById[t.id] = t; });

    const tagMap: Record<string, TransactionTag[]> = {};
    links.forEach((l: any) => {
      if (!tagMap[l.transaction_id]) tagMap[l.transaction_id] = [];
      if (tagById[l.tag_id]) tagMap[l.transaction_id].push(tagById[l.tag_id]);
    });
    transactions.forEach(t => {
      const allTags = [...(t.tags || []), ...(tagMap[t.id] || [])];
      t.tags = [...new Map(allTags.map((tag: TransactionTag) => [tag.id, tag])).values()];
    });
  } catch (_e) { /* table may not exist yet */ }
}

async function setTransactionTags(transactionId: string, tagIds: string[]) {
  await mockDataClient.from("transaction_tags").delete().eq("transaction_id", transactionId);
  if (tagIds.length > 0) {
    await mockDataClient.from("transaction_tags").insert(
      tagIds.map(tag_id => ({ transaction_id: transactionId, tag_id }))
    );
  }
}

async function fetchTransactionTags(transactionId: string): Promise<TransactionTag[]> {
  const { data } = await mockDataClient
    .from("transaction_tags")
    .select("tag_id, tags!inner(id, name, color, is_event, event_type)")
    .eq("transaction_id", transactionId);
  return (data || []).map((t: any) => t.tags).filter(Boolean);
}

const TRANSACTION_SELECT = `
  *,
  categories!transactions_category_id_fkey (name, icon, color, parent:parent_id(name)),
  accounts!transactions_account_id_fkey (name),
  trips (name),
  savings (name),
  recurring_configs (frequency),
  tags!transactions_tag_id_fkey (id, name, color, is_event)
`;

function flattenTransaction(t: any): Transaction {
  return {
    ...t,
    category_name: t.categories?.parent
      ? `${t.categories.parent.name} > ${t.categories.name}`
      : t.categories?.name,
    category_icon: t.categories?.icon,
    category_color: t.categories?.color,
    account_name: t.accounts?.name,
    trip_name: t.trips?.name,
    savings_name: t.savings?.name,
    recurring_frequency: t.recurring_configs?.frequency,
    tags: Array.isArray(t.tags) ? t.tags : t.tags ? [t.tags] : [],
    tag_name: t.tags?.name,
    tag_color: t.tags?.color,
    tag_is_event: t.tags?.is_event,
  } as Transaction;
}

export const useTransactions = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getBalanceTrend = useCallback(
    async (userId: string, currentBalance: number) => {
      try {
        const date = new Date();
        date.setDate(date.getDate() - 30);
        const thirtyDaysAgo = date.toISOString();

        const { data, error } = await mockDataClient
          .from("transactions")
          .select(
            "amount, type, date, name, category:categories!transactions_category_id_fkey(name, parent:parent_id(name))",
          )
          .eq("user_id", userId)
          .gte("date", thirtyDaysAgo);

        if (error) throw error;

        let netChange = 0; // Initialize netChange here
        data.forEach((t: any) => {
          // Exclude Reconciliation
          const categoryData = t.category as any;
          const cat = Array.isArray(categoryData)
            ? categoryData[0]
            : categoryData;
          const catName = cat?.name?.toLowerCase() || "";
          const parentName = cat?.parent?.name?.toLowerCase() || "";
          const txName = t.name?.toLowerCase() || "";

          const isReconciliation =
            txName.includes("balance correction") ||
            txName.includes("opening balance") ||
            catName.includes("adjustment") ||
            catName.includes("reconciliation") ||
            catName.includes("opening balance") ||
            parentName.includes("adjustment") ||
            parentName.includes("reconciliation") ||
            parentName.includes("opening balance");

          if (isReconciliation) {
            return;
          }
          if (t.type === "income") netChange += t.amount;
          else if (t.type === "expense") netChange -= t.amount;
        });

        const previousBalance = currentBalance - netChange;
        const trend = netChange >= 0 ? ("up" as const) : ("down" as const);

        let percentage = 0;
        if (previousBalance !== 0) {
          percentage = (netChange / Math.abs(previousBalance)) * 100;
        } else if (netChange !== 0) {
          percentage = 100;
        }

        return {
          percentage: parseFloat(Math.abs(percentage).toFixed(1)),
          trend: trend,
        };
      } catch (err) {
        console.error("Error calculating balance trend:", err);
        return { percentage: 0, trend: "up" as const };
      }
    },
    [],
  );

  const getRecentTransactions = useCallback(
    async (userId: string, limit: number = 5) => {
      setLoading(true);
      setError(null);
      try {
        const { data, error } = await mockDataClient
          .from("transactions")
          .select(TRANSACTION_SELECT)
          .eq("user_id", userId)
          .order("date", { ascending: false })
          .limit(limit);

        if (error) throw error;

        const transactions = (data || []).map(flattenTransaction);

        await attachTags(transactions);

        return transactions;
      } catch (err: any) {
        setError(err.message);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // ... (skipping unchanged parts)

  const getTransactionsByTrip = useCallback(async (tripId: string) => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await mockDataClient
        .from("transactions")
        .select(
          `
                    *,
                    categories!transactions_category_id_fkey (name, icon, color, parent:parent_id(name)),
                    accounts!transactions_account_id_fkey (name),
                    tags!transactions_tag_id_fkey (name, color, is_event)
                `,
        )
        .eq("trip_id", tripId)
        .order("date", { ascending: false });

      if (error) throw error;

      const result = (data || []).map((t) => ({
        ...t,
        category_name: t.categories?.parent
          ? `${t.categories.parent.name} > ${t.categories.name}`
          : t.categories?.name,
        category_icon: t.categories?.icon,
        category_color: t.categories?.color,
        account_name: t.accounts?.name,
        tag_name: t.tags?.name,
        tag_color: t.tags?.color,
        tag_is_event: t.tags?.is_event,
      })) as Transaction[];
      await attachTags(result);
      return result;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const getTransactionsBySaving = useCallback(async (savingId: string) => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await mockDataClient
        .from("transactions")
        .select(
          `
                    *,
                    categories!transactions_category_id_fkey (name, icon, color, parent:parent_id(name)),
                    accounts!transactions_account_id_fkey (name),
                    tags!transactions_tag_id_fkey (name, color, is_event)
                `,
        )
        .eq("savings_id", savingId)
        .order("date", { ascending: false });

      if (error) throw error;

      const savingsResult = (data || [])
        .filter((t: any) => {
          const categoryData = t.categories as any;
          const cat = Array.isArray(categoryData)
            ? categoryData[0]
            : categoryData;
          const catName = cat?.name?.toLowerCase() || "";
          const parentName = cat?.parent?.name?.toLowerCase() || "";
          const txName = t.name?.toLowerCase() || "";

          const isReconciliation =
            txName.includes("balance correction") ||
            txName.includes("opening balance") ||
            catName.includes("adjustment") ||
            catName.includes("reconciliation") ||
            catName.includes("opening balance") ||
            parentName.includes("adjustment") ||
            parentName.includes("reconciliation") ||
            parentName.includes("opening balance");

          return !isReconciliation;
        })
        .map((t) => ({
          ...t,
          category_name: t.categories?.parent
            ? `${t.categories.parent.name} > ${t.categories.name}`
            : t.categories?.name,
          category_icon: t.categories?.icon,
          category_color: t.categories?.color,
          account_name: t.accounts?.name,
          tag_name: t.tags?.name,
          tag_color: t.tags?.color,
          tag_is_event: t.tags?.is_event,
        })) as Transaction[];
      await attachTags(savingsResult);
      return savingsResult;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const getTransactionsByLoan = useCallback(async (loanId: string) => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await mockDataClient
        .from("transactions")
        .select(
          `
                    *,
                    categories!transactions_category_id_fkey (name, icon, color, parent:parent_id(name)),
                    accounts!transactions_account_id_fkey (name),
                    tags!transactions_tag_id_fkey (name, color, is_event)
                `,
        )
        .eq("loan_id", loanId)
        .order("date", { ascending: false });

      if (error) throw error;

      const result = (data || []).map((t) => ({
        ...t,
        category_name: t.categories?.parent
          ? `${t.categories.parent.name} > ${t.categories.name}`
          : t.categories?.name,
        category_icon: t.categories?.icon,
        category_color: t.categories?.color,
        account_name: t.accounts?.name,
        tag_name: t.tags?.name,
        tag_color: t.tags?.color,
        tag_is_event: t.tags?.is_event,
      })) as Transaction[];
      await attachTags(result);
      return result;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const getTransactionsByAccount = useCallback(async (accountId: string) => {
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await mockDataClient
        .from("transactions")
        .select(
          `
                    *,
                    categories!transactions_category_id_fkey (name, icon, color, parent:parent_id(name)),
                    accounts!transactions_account_id_fkey (name),
                    tags!transactions_tag_id_fkey (name, color, is_event)
                `,
        )
        .eq("account_id", accountId)
        .order("date", { ascending: false });

      if (error) throw error;

      const result = (data || []).map((t) => ({
        ...t,
        category_name: t.categories?.parent
          ? `${t.categories.parent.name} > ${t.categories.name}`
          : t.categories?.name,
        category_icon: t.categories?.icon,
        category_color: t.categories?.color,
        account_name: t.accounts?.name,
        tag_name: t.tags?.name,
        tag_color: t.tags?.color,
        tag_is_event: t.tags?.is_event,
      })) as Transaction[];
      await attachTags(result);
      return result;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const getTransactionsByCategory = useCallback(
    async (
      userId: string,
      categoryId: string,
      startDate?: string,
      endDate?: string,
    ) => {
      setLoading(true);
      setError(null);
      try {
        let query: any = mockDataClient
          .from("transactions")
          .select(
            `
                    *,
                    categories!transactions_category_id_fkey (name, icon, color, parent:parent_id(name)),
                    accounts!transactions_account_id_fkey (name),
                    tags!transactions_tag_id_fkey (name, color, is_event)
                `,
          )
          .eq("user_id", userId)
          .eq("category_id", categoryId);

        if (startDate) query = query.gte("date", startDate);
        if (endDate) query = query.lte("date", endDate);

        const { data, error } = await query.order("date", { ascending: false });

        if (error) throw error;

        const result = (data || []).map((t) => ({
          ...t,
          category_name: t.categories?.parent
            ? `${t.categories.parent.name} > ${t.categories.name}`
            : t.categories?.name,
          category_icon: t.categories?.icon,
          category_color: t.categories?.color,
          account_name: t.accounts?.name,
          tag_name: t.tags?.name,
          tag_color: t.tags?.color,
          tag_is_event: t.tags?.is_event,
        })) as Transaction[];
        await attachTags(result);
        return result;
      } catch (err: any) {
        setError(err.message);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const getTransactionsByMerchant = useCallback(
    async (
      userId: string,
      merchantToken: string,
      startDate?: string,
      endDate?: string,
    ) => {
      setLoading(true);
      setError(null);
      try {
        let query: any = mockDataClient
          .from("transactions")
          .select(
            `
                    *,
                    categories!transactions_category_id_fkey (name, icon, color, parent:parent_id(name)),
                    accounts!transactions_account_id_fkey (name),
                    tags!transactions_tag_id_fkey (name, color, is_event)
                `,
          )
          .eq("user_id", userId)
          .eq("type", "expense")
          .ilike("name", `${merchantToken}%`);

        if (startDate) query = query.gte("date", startDate);
        if (endDate) query = query.lte("date", endDate);

        const { data, error } = await query.order("date", { ascending: false });

        if (error) throw error;

        const result = (data || []).map((t) => ({
          ...t,
          category_name: t.categories?.parent
            ? `${t.categories.parent.name} > ${t.categories.name}`
            : t.categories?.name,
          category_icon: t.categories?.icon,
          category_color: t.categories?.color,
          account_name: t.accounts?.name,
          tag_name: t.tags?.name,
          tag_color: t.tags?.color,
          tag_is_event: t.tags?.is_event,
        })) as Transaction[];
        await attachTags(result);
        return result;
      } catch (err: any) {
        setError(err.message);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const getTransactionsByFlow = useCallback(
    async (userId: string, date: string, type: "income" | "expense") => {
      setLoading(true);
      setError(null);
      try {
        const dateObj = new Date(date);
        const start = startOfDay(dateObj).toISOString();
        const end = endOfDay(dateObj).toISOString();

        const { data, error } = await mockDataClient
          .from("transactions")
          .select(
            `
                    *,
                    categories!transactions_category_id_fkey (name, icon, color, parent:parent_id(name)),
                    accounts!transactions_account_id_fkey (name),
                    tags!transactions_tag_id_fkey (name, color, is_event)
                `,
          )
          .eq("user_id", userId)
          .eq("type", type)
          .gte("date", start)
          .lte("date", end)
          .order("amount", { ascending: false });

        if (error) throw error;

        const flowResult = (data || [])
          .filter((t: any) => {
            const cat = t.categories as any;
            const catName = cat?.name?.toLowerCase() || "";
            const parentName = cat?.parent?.name?.toLowerCase() || "";
            const txName = t.name?.toLowerCase() || "";

            const isReconciliation =
              txName.includes("balance correction") ||
              txName.includes("opening balance") ||
              catName.includes("adjustment") ||
              catName.includes("reconciliation") ||
              catName.includes("opening balance") ||
              parentName.includes("adjustment") ||
              parentName.includes("reconciliation") ||
              parentName.includes("opening balance");

            return !isReconciliation;
          })
          .map((t) => ({
            ...t,
            category_name: t.categories?.parent
              ? `${t.categories.parent.name} > ${t.categories.name}`
              : t.categories?.name,
            category_icon: t.categories?.icon,
            category_color: t.categories?.color,
            account_name: t.accounts?.name,
            tag_name: t.tags?.name,
            tag_color: t.tags?.color,
            tag_is_event: t.tags?.is_event,
          })) as Transaction[];
        await attachTags(flowResult);
        return flowResult;
      } catch (err: any) {
        setError(err.message);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const getMonthlyStats = useCallback(async (userId: string) => {
    try {
      const now = new Date();
      const startOfCurrentMonth = new Date(
        now.getFullYear(),
        now.getMonth(),
        1,
      ).toISOString();
      const startOfPreviousMonth = new Date(
        now.getFullYear(),
        now.getMonth() - 1,
        1,
      ).toISOString();
      const endOfPreviousMonth = new Date(
        now.getFullYear(),
        now.getMonth(),
        0,
        23,
        59,
        59,
      ).toISOString();

      // Current Month Spending
      const { data: currentMonthData, error: currentError } = await mockDataClient
        .from("transactions")
        .select(
          "amount, type, name, category:categories!transactions_category_id_fkey(name, parent:parent_id(name)), accounts:to_account_id(type, card_type)",
        )
        .eq("user_id", userId)
        .gte("date", startOfCurrentMonth);

      if (currentError) throw currentError;

      // Previous Month Spending
      const { data: previousMonthData, error: previousError } = await mockDataClient
        .from("transactions")
        .select(
          "amount, type, name, category:categories!transactions_category_id_fkey(name, parent:parent_id(name)), accounts:to_account_id(type, card_type)",
        )
        .eq("user_id", userId)
        .gte("date", startOfPreviousMonth)
        .lte("date", endOfPreviousMonth);

      if (previousError) throw previousError;

      const calculateTotal = (data: any[]) => {
        return data.reduce((acc, t) => {
          // Exclude Reconciliation
          const categoryData = t.category as any;
          const cat = Array.isArray(categoryData)
            ? categoryData[0]
            : categoryData;
          const catName = cat?.name?.toLowerCase() || "";
          const parentName = cat?.parent?.name?.toLowerCase() || "";
          const txName = t.name?.toLowerCase() || "";

          const isReconciliation =
            txName.includes("balance correction") ||
            txName.includes("opening balance") ||
            catName.includes("adjustment") ||
            catName.includes("reconciliation") ||
            catName.includes("opening balance") ||
            parentName.includes("adjustment") ||
            parentName.includes("reconciliation") ||
            parentName.includes("opening balance");

          if (isReconciliation) {
            return acc;
          }

          const isCreditSpending =
            t.type === "transfer" &&
            t.accounts?.type === "card" &&
            t.accounts?.card_type === "credit";
          if (t.type === "expense" || isCreditSpending) {
            return acc + t.amount;
          }
          return acc;
        }, 0);
      };

      const currentTotal = calculateTotal(currentMonthData);
      const previousTotal = calculateTotal(previousMonthData);

      let percentageChange = 0;
      let trend: "up" | "down" = "up";

      if (previousTotal > 0) {
        percentageChange =
          ((currentTotal - previousTotal) / previousTotal) * 100;
        trend = percentageChange >= 0 ? "up" : "down";
      } else if (currentTotal > 0) {
        percentageChange = 100;
        trend = "up";
      }

      return {
        currentTotal,
        previousTotal,
        percentageChange: Math.abs(percentageChange),
        trend,
      };
    } catch (err) {
      console.error("Error fetching monthly stats:", err);
      return {
        currentTotal: 0,
        previousTotal: 0,
        percentageChange: 0,
        trend: "up",
      };
    }
  }, []);

  const addTransaction = useCallback(
    async (
      transaction: Omit<Transaction, "id">,
      recurringOptions?: {
        frequency: "weekly" | "monthly" | "daily" | "yearly";
        interval?: number;

        totalOccurrences?: number;
        endDate?: string;
      },
    ) => {
      setLoading(true);
      setError(null);
      try {
        let recurringId = transaction.recurring_id;

        // 1. If this is a new recurring setup, create the config
        if (recurringOptions) {
          const { data: recConfig, error: recError } = await mockDataClient
            .from("recurring_configs")
            .insert({
              user_id: transaction.user_id,
              account_id: transaction.account_id,
              category_id: transaction.category_id || null,
              name: transaction.name,
              amount: transaction.amount,
              frequency: recurringOptions.frequency,
              interval: recurringOptions.interval || 1,
              total_occurrences: recurringOptions.totalOccurrences || null,
              execution_count: 1,
              start_date: transaction.date || new Date().toISOString(),
              end_date: recurringOptions.endDate || null,
              last_executed: transaction.date || new Date().toISOString(),
              // Set the recurring config type from the transaction type (income/expense)
              type: transaction.type === "income" ? "income" : "expense",
            })
            .select()
            .single();

          if (recError) throw recError;
          recurringId = recConfig.id;
        }

        // 2a. Auto-classify NWS type
        let nwsType: NwsType | null = transaction.nws_type ?? null;
        if (!nwsType && transaction.type !== 'income') {
          if (transaction.savings_id) {
            nwsType = 'savings';
          } else if (transaction.category_id) {
            const { data: cat } = await mockDataClient
              .from("categories")
              .select("name, parent:parent_id(name)")
              .eq("id", transaction.category_id)
              .maybeSingle();
            const catData = cat as any;
            nwsType = classifyNws(
              catData?.parent?.name || catData?.name,
              catData?.parent ? catData?.name : null,
              null,
            );
          }
        }

        // 2b. Insert transaction
        const { data: newTrans, error: transError } = await mockDataClient
          .from("transactions")
          .insert({
            user_id: transaction.user_id,
            account_id: transaction.account_id,
            category_id: transaction.category_id || null,
            name: transaction.name,
            description: transaction.description || null,
            amount: transaction.amount,
            type: transaction.type,
            date: transaction.date || new Date().toISOString(),
            trip_id: transaction.trip_id || null,
            to_account_id: transaction.to_account_id || null,
            receipt_url: transaction.receipt_url || null,
            recurring_id: recurringId || null,
            savings_id: transaction.savings_id || null,
            loan_id: transaction.loan_id || null,
            tag_id: transaction.tag_id || null,
            nws_type: nwsType,
          })
          .select()
          .single();

        if (transError) throw transError;

        // 2c. Insert transaction_tags junction records
        const allTagIds = [...new Set([
          ...(transaction.tag_ids || []),
          ...(transaction.tag_id ? [transaction.tag_id] : []),
        ])];
        if (allTagIds.length > 0) {
          const { error: linkError } = await mockDataClient.from("transaction_tags").insert(
            allTagIds.map(tag_id => ({ transaction_id: newTrans.id, tag_id }))
          );
          if (linkError) {
            const { error: rollbackError } = await mockDataClient.from("transactions").delete().eq("id", newTrans.id);
            if (rollbackError) throw new Error(`Failed to save links and remove the incomplete transaction: ${String(rollbackError)}`);
            if (recurringOptions && recurringId) {
              const { error: recurringRollbackError } = await mockDataClient.from("recurring_configs").delete().eq("id", recurringId);
              if (recurringRollbackError) throw new Error(`Failed to save links and remove the recurring setup: ${String(recurringRollbackError)}`);
            }
            throw linkError;
          }
        }

        // 3. Update Savings if linked (Exclude Reconciliations)
        if (transaction.savings_id) {
          const catId = transaction.category_id;
          const { data: cat } = await mockDataClient
            .from("categories")
            .select("name, parent:parent_id(name)")
            .eq("id", catId)
            .maybeSingle();
          const catData = cat as any;
          const catName = catData?.name?.toLowerCase() || "";
          const parentName = catData?.parent?.name?.toLowerCase() || "";
          const txName = transaction.name?.toLowerCase() || "";

          const isReconciliation =
            txName.includes("balance correction") ||
            txName.includes("opening balance") ||
            catName.includes("adjustment") ||
            catName.includes("reconciliation") ||
            catName.includes("opening balance") ||
            parentName.includes("adjustment") ||
            parentName.includes("reconciliation") ||
            parentName.includes("opening balance");

          if (!isReconciliation) {
            const change =
              transaction.type === "income" || transaction.type === "transfer"
                ? transaction.amount
                : -transaction.amount;
            const { data: saving } = await mockDataClient
              .from("savings")
              .select("current_amount")
              .eq("id", transaction.savings_id)
              .single();
            if (saving) {
              await mockDataClient
                .from("savings")
                .update({ current_amount: saving.current_amount + change })
                .eq("id", transaction.savings_id);
            }
          }
        }

        // 4. Update Loans if linked
        if (transaction.loan_id) {
          const { data: loan } = await mockDataClient
            .from("loans")
            .select("type, remaining_amount")
            .eq("id", transaction.loan_id)
            .single();
          if (loan) {
            let change = 0;
            if (loan.type === "lent" && transaction.type === "income")
              change = -transaction.amount;
            else if (loan.type === "borrowed" && transaction.type === "expense")
              change = -transaction.amount;

            if (change !== 0) {
              await mockDataClient
                .from("loans")
                .update({ remaining_amount: loan.remaining_amount + change })
                .eq("id", transaction.loan_id);
            }
          }
        }

        // 5. Update account balances
        const updateAccountBalance = async (accId: string, amount: number) => {
          const { data: acc } = await mockDataClient
            .from("accounts")
            .select("balance, linked_account_id")
            .eq("id", accId)
            .single();
          if (acc) {
            await mockDataClient
              .from("accounts")
              .update({ balance: acc.balance + amount })
              .eq("id", accId);

            // If linked to a parent (Shared RuPay), update parent too
            if (acc.linked_account_id) {
              const { data: parent } = await mockDataClient
                .from("accounts")
                .select("balance")
                .eq("id", acc.linked_account_id)
                .single();
              if (parent) {
                await mockDataClient
                  .from("accounts")
                  .update({ balance: parent.balance + amount })
                  .eq("id", acc.linked_account_id);
              }
            }
          }
        };

        if (transaction.type === "expense") {
          await updateAccountBalance(
            transaction.account_id,
            -transaction.amount,
          );
        } else if (transaction.type === "income") {
          await updateAccountBalance(
            transaction.account_id,
            transaction.amount,
          );
        } else if (transaction.type === "transfer") {
          await updateAccountBalance(
            transaction.account_id,
            -transaction.amount,
          );
          if (transaction.to_account_id) {
            await updateAccountBalance(
              transaction.to_account_id,
              transaction.amount,
            );
          }
        }

        return newTrans.id;
      } catch (err: any) {
        setError(err.message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const processRecurringTransactions = useCallback(
    async (userId: string) => {
      try {
        const now = new Date();

        // 1. Fetch all recurring configs for the user
        const { data: configs, error: fetchError } = await mockDataClient
          .from("recurring_configs")
          .select("*")
          .eq("user_id", userId);

        if (fetchError) throw fetchError;

        for (const config of configs) {
          let lastExecuted = new Date(
            config.last_executed || config.start_date,
          );
          const frequency = config.frequency;
          const interval = config.interval || 1;
          const totalOccurrences = config.total_occurrences;
          let executionCount = config.execution_count || 0;

          const getNextDueDate = (current: Date) => {
            const next = new Date(current);
            if (frequency === "daily")
              next.setDate(next.getDate() + 1 * interval);
            if (frequency === "weekly")
              next.setDate(next.getDate() + 7 * interval);
            if (frequency === "monthly")
              next.setMonth(next.getMonth() + 1 * interval);
            if (frequency === "yearly")
              next.setFullYear(next.getFullYear() + 1 * interval);
            return next;
          };

          let nextDueDate = getNextDueDate(lastExecuted);

          // Check if we have not exceeded total occurrences (if set)
          // We also need to check if the NEXT occurrence would exceed it.
          // executionCount counts how many have already happened.
          while (nextDueDate <= now) {
            if (totalOccurrences && executionCount >= totalOccurrences) {
              break;
            }
            if (config.end_date && new Date(config.end_date) < nextDueDate) {
              break;
            }

            await addTransaction({
              user_id: userId,
              account_id: config.account_id,
              category_id: config.category_id || null,
              name: config.name,
              description: "Auto-processed recurring transaction",
              amount: config.amount,
              type: "expense",
              date: nextDueDate.toISOString(),
              recurring_id: config.id,
            });

            executionCount++;

            // Update last_executed and execution_count
            await mockDataClient
              .from("recurring_configs")
              .update({
                last_executed: nextDueDate.toISOString(),
                execution_count: executionCount,
              })
              .eq("id", config.id);

            lastExecuted = nextDueDate;
            nextDueDate = getNextDueDate(lastExecuted);
          }
        }
      } catch (err) {
        console.error("Error processing recurring transactions:", err);
      }
    },
    [addTransaction],
  );

  const deleteTransaction = useCallback(async (transactionId: string) => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch the transaction to know what to revert
      const { data: transaction, error: fetchError } = await mockDataClient
        .from("transactions")
        .select("*")
        .eq("id", transactionId)
        .single();

      if (fetchError || !transaction) throw new Error("Transaction not found");

      // 2. Revert Balance Changes (Helper inverse of add)
      const updateAccountBalance = async (accId: string, amount: number) => {
        const { data: acc } = await mockDataClient
          .from("accounts")
          .select("balance, linked_account_id")
          .eq("id", accId)
          .single();
        if (acc) {
          await mockDataClient
            .from("accounts")
            .update({ balance: acc.balance + amount })
            .eq("id", accId);

          // If linked to a parent (Shared RuPay), update parent too
          if (acc.linked_account_id) {
            const { data: parent } = await mockDataClient
              .from("accounts")
              .select("balance")
              .eq("id", acc.linked_account_id)
              .single();
            if (parent) {
              await mockDataClient
                .from("accounts")
                .update({ balance: parent.balance + amount })
                .eq("id", acc.linked_account_id);
            }
          }
        }
      };

      if (transaction.type === "expense") {
        await updateAccountBalance(transaction.account_id, transaction.amount);
      } else if (transaction.type === "income") {
        await updateAccountBalance(transaction.account_id, -transaction.amount);
      } else if (transaction.type === "transfer") {
        await updateAccountBalance(transaction.account_id, transaction.amount);
        if (transaction.to_account_id) {
          await updateAccountBalance(
            transaction.to_account_id,
            -transaction.amount,
          );
        }
      }

      // 3. Revert Savings if linked (Exclude Reconciliations)
      if (transaction.savings_id) {
        const { data: cat } = await mockDataClient
          .from("categories")
          .select("name, parent:parent_id(name)")
          .eq("id", transaction.category_id)
          .maybeSingle();
        const catData = cat as any;
        const catName = catData?.name?.toLowerCase() || "";
        const parentName = catData?.parent?.name?.toLowerCase() || "";
        const txName = transaction.name?.toLowerCase() || "";

        const isReconciliation =
          txName.includes("balance correction") ||
          txName.includes("opening balance") ||
          catName.includes("adjustment") ||
          catName.includes("reconciliation") ||
          catName.includes("opening balance") ||
          parentName.includes("adjustment") ||
          parentName.includes("reconciliation") ||
          parentName.includes("opening balance");

        if (!isReconciliation) {
          const change =
            transaction.type === "income" || transaction.type === "transfer"
              ? -transaction.amount
              : transaction.amount;
          const { data: saving } = await mockDataClient
            .from("savings")
            .select("current_amount")
            .eq("id", transaction.savings_id)
            .single();
          if (saving) {
            await mockDataClient
              .from("savings")
              .update({ current_amount: saving.current_amount + change })
              .eq("id", transaction.savings_id);
          }
        }
      }

      // 4. Revert Loans if linked
      if (transaction.loan_id) {
        const { data: loan } = await mockDataClient
          .from("loans")
          .select("type, remaining_amount")
          .eq("id", transaction.loan_id)
          .single();
        if (loan) {
          let change = 0;
          if (loan.type === "lent" && transaction.type === "income")
            change = transaction.amount;
          else if (loan.type === "borrowed" && transaction.type === "expense")
            change = transaction.amount;

          if (change !== 0) {
            await mockDataClient
              .from("loans")
              .update({ remaining_amount: loan.remaining_amount + change })
              .eq("id", transaction.loan_id);
          }
        }
      }

      // 5. Delete the transaction
      const { error: deleteError } = await mockDataClient
        .from("transactions")
        .delete()
        .eq("id", transactionId);

      if (deleteError) throw deleteError;

      return true;
    } catch (err: any) {
      console.error("Error deleting transaction:", err);
      setError(err.message);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateTransaction = useCallback(
    async (
      transactionId: string,
      updates: Omit<Transaction, "id" | "user_id">,
    ) => {
      setLoading(true);
      setError(null);
      try {
        // Updating a transaction in this balanced system is best handled as Delete then Add
        // to ensure all balances are correctly reverted and re-applied.
        const success = await deleteTransaction(transactionId);
        if (!success) throw new Error("Failed to revert old transaction state");

        const newId = await addTransaction({
          ...updates,
          user_id: (await mockDataClient.auth.getUser()).data.user?.id || "",
        });

        if (!newId) throw new Error("Failed to apply new transaction state");

        // If we want to keep the same ID, we might need a more complex update,
        // but for simplicity, we can just replace it or use a proper multi-step update.
        // However, addTransaction creates a new ID. Let's fix that.
        // Actually, keep it simple for now as replace.
        return true;
      } catch (err: any) {
        console.error("Error updating transaction:", err);
        setError(err.message);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [deleteTransaction, addTransaction],
  );

  const getSpendingByCategoryByTrip = useCallback(async (tripId: string) => {
    try {
      const { data, error } = await mockDataClient
        .from("transactions")
        .select(
          "amount, categories!transactions_category_id_fkey(id, name, icon, color)",
        )
        .eq("trip_id", tripId)
        .eq("type", "expense");

      if (error) throw error;

      // Group by category
      const grouped = data.reduce((acc: any, t: any) => {
        const cat = t.categories;
        if (!cat) return acc;
        if (!acc[cat.id]) {
          acc[cat.id] = {
            category_name: cat.name,
            category_icon: cat.icon,
            category_color: cat.color,
            total: 0,
          };
        }
        acc[cat.id].total += t.amount;
        return acc;
      }, {});

      return Object.values(grouped);
    } catch (err) {
      console.error("Error fetching spending by category for trip:", err);
      return [];
    }
  }, []);

  const linkTransactionsToLoan = useCallback(
    async (transactionIds: string[], loanId: string) => {
      setLoading(true);
      setError(null);
      try {
        const { error } = await mockDataClient
          .from("transactions")
          .update({ loan_id: loanId })
          .in("id", transactionIds);

        if (error) throw error;
        return true;
      } catch (err: any) {
        setError(err.message);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const getTransactionsByDate = useCallback(
    async (userId: string, date: string) => {
      setLoading(true);
      setError(null);
      try {
        const dateObj = new Date(date);
        const start = startOfDay(dateObj).toISOString();
        const end = endOfDay(dateObj).toISOString();

        const { data, error } = await mockDataClient
          .from("transactions")
          .select(
            `
                    *,
                    categories!transactions_category_id_fkey (name, icon, color, parent:parent_id(name)),
                    accounts!transactions_account_id_fkey (name),
                    tags!transactions_tag_id_fkey (name, color, is_event)
                `,
          )
          .eq("user_id", userId)
          .gte("date", start)
          .lte("date", end)
          .order("amount", { ascending: false });

        if (error) throw error;

        const result = (data || [])
          .filter((t: any) => {
            const cat = t.categories as any;
            const catName = cat?.name?.toLowerCase() || "";
            const parentName = cat?.parent?.name?.toLowerCase() || "";
            const txName = t.name?.toLowerCase() || "";

            const isReconciliation =
              txName.includes("balance correction") ||
              txName.includes("opening balance") ||
              catName.includes("adjustment") ||
              catName.includes("reconciliation") ||
              catName.includes("opening balance") ||
              parentName.includes("adjustment") ||
              parentName.includes("reconciliation") ||
              parentName.includes("opening balance");

            return !isReconciliation;
          })
          .map((t) => ({
            ...t,
            category_name: t.categories?.parent
              ? `${t.categories.parent.name} > ${t.categories.name}`
              : t.categories?.name,
            category_icon: t.categories?.icon,
            category_color: t.categories?.color,
            account_name: t.accounts?.name,
            tag_name: t.tags?.name,
            tag_color: t.tags?.color,
            tag_is_event: t.tags?.is_event,
          })) as Transaction[];
        await attachTags(result);
        return result;
      } catch (err: any) {
        setError(err.message);
        return [];
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return {
    getRecentTransactions,
    getMonthlyStats,
    getBalanceTrend,
    addTransaction,
    processRecurringTransactions,
    deleteTransaction,
    updateTransaction,
    getTransactionsByTrip,
    getSpendingByCategoryByTrip,
    getTransactionsBySaving,
    getTransactionsByLoan,
    getTransactionsByAccount,
    getTransactionsByCategory,
    getTransactionsByMerchant,
    getTransactionsByFlow,
    getTransactionsByDate,
    linkTransactionsToLoan,
    loading,
    error,
  };
};
