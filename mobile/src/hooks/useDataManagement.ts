import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useState } from "react";
import { mockDataClient } from "../lib/mockDataClient";

export const useDataManagement = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const clearData = useCallback(async (userId: string, selections: {
        transactions?: boolean;
        accounts?: boolean;
        budgets?: boolean;
        savings?: boolean;
        loans?: boolean;
        trips?: boolean;
        preferences?: boolean;
    }) => {
        setLoading(true);
        setError(null);
        try {
            // 1. Transactions - Should be first if others depend on it
            if (selections.transactions || selections.accounts || selections.trips || selections.loans || selections.savings) {
                const { error: tError } = await mockDataClient
                    .from('transactions')
                    .delete()
                    .eq('user_id', userId);
                if (tError) throw tError;
            }

            // 2. Budgets
            if (selections.budgets) {
                const { error: bError } = await mockDataClient
                    .from('budgets')
                    .delete()
                    .eq('user_id', userId);
                if (bError) throw bError;
            }

            // 3. Savings
            if (selections.savings) {
                const { error: sError } = await mockDataClient
                    .from('savings')
                    .delete()
                    .eq('user_id', userId);
                if (sError) throw sError;
            }

            // 4. Loans
            if (selections.loans) {
                // Also clear repayment schedules if they exist (usually cascade)
                const { error: lError } = await mockDataClient
                    .from('loans')
                    .delete()
                    .eq('user_id', userId);
                if (lError) throw lError;
            }

            // 5. Trips
            if (selections.trips) {
                const { error: trError } = await mockDataClient
                    .from('trips')
                    .delete()
                    .eq('user_id', userId);
                if (trError) throw trError;
            }

            // 6. Accounts
            if (selections.accounts) {
                const { error: aError } = await mockDataClient
                    .from('accounts')
                    .delete()
                    .eq('user_id', userId);
                if (aError) throw aError;
            }

            // 7. Preferences (AsyncStorage)
            if (selections.preferences) {
                const keys = await AsyncStorage.getAllKeys();
                const prefKeys = keys.filter(k => k.startsWith('qs_') || k.includes('theme') || k.includes('notification'));
                if (prefKeys.length > 0) {
                    await AsyncStorage.multiRemove(prefKeys);
                }
            }

            return true;
        } catch (err: any) {
            console.error("Error clearing data:", err);
            setError(err.message);
            return false;
        } finally {
            setLoading(false);
        }
    }, []);

    return {
        clearData,
        loading,
        error
    };
};
