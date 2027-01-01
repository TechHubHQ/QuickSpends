import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { BlurView } from "expo-blur";
import Animated, { FadeInDown } from "react-native-reanimated";
import Toast from "react-native-toast-message";
import { QSAccountPicker } from "../components/QSAccountPicker";
import { QSButton } from "../components/QSButton";
import { QSCategoryPicker } from "../components/QSCategoryPicker";
import { QSCreateCategorySheet } from "../components/QSCreateCategorySheet";
import { QSDatePicker } from "../components/QSDatePicker";
import { QSHeader } from "../components/QSHeader";
import { QSLoanPicker } from "../components/QSLoanPicker";
import { QSSavingsPicker } from "../components/QSSavingsPicker";
import { QSTripPicker } from "../components/QSTripPicker";
import { QSTagPicker } from "../components/QSTagPicker";
import { useAuth } from "../context/AuthContext";
import { useAccounts } from "../hooks/useAccounts";
import { useCategories } from "../hooks/useCategories";
import { useLoans } from "../hooks/useLoans";
import { useSavings } from "../hooks/useSavings";
import { useTransactions } from "../hooks/useTransactions";
import { useTrips } from "../hooks/useTrips";
import { createStyles } from "../styles/QSAddTransaction.styles";
import { useTheme } from "../theme/ThemeContext";
import { Tag, useTags } from "../hooks/useTags";
import { classifyNws } from "../utils/nwsClassification";
import { removeUPIReviewItem } from "../lib/upiReviewQueue";
import { cleanUPIText } from "../utils/upiDetection";
import { replaceTagSelection } from "../utils/tagTransactions";

type TransactionType = 'income' | 'expense' | 'transfer';
type RecurringType = 'one-time' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';
type SelectedTag = Pick<Tag, "id" | "name" | "color" | "is_event"> & Partial<Pick<Tag, "is_system">>;

const NWS_TYPE_TO_TAG_NAME: Record<string, string> = {
  needs: 'Need',
  wants: 'Want',
  savings: 'Savings',
};

const LINK_PILLS = [
  { key: 'tag', icon: 'tag', label: 'Tag', color: '#8B5CF6' },
  { key: 'event', icon: 'calendar-star', label: 'Event', color: '#10B981' },
  { key: 'trip', icon: 'airplane', label: 'Trip', color: '#FBBF24' },
  { key: 'savings', icon: 'piggy-bank', label: 'Savings', color: '#E91E63' },
  { key: 'loan', icon: 'handshake', label: 'Loan', color: '#FF5722' },
] as const;

export default function QSAddTransactionScreen() {
    const { theme } = useTheme();
    const router = useRouter();
    const params = useLocalSearchParams();
    const { user } = useAuth();
    const styles = createStyles(theme);
    const getParam = (key: string) => {
        const value = params[key];
        return Array.isArray(value) ? value[0] : value ? String(value) : "";
    };
    const upiReviewId = getParam("upiReviewId");
    const initialAccountLast4 = cleanUPIText(getParam("initialAccountLast4")) || "";

    const { getAccountsByUser } = useAccounts();
    const { getCategories } = useCategories();
    const { getTripsByUser } = useTrips();
    const { addCategory } = useCategories();
    const { addTransaction, updateTransaction, loading: saving } = useTransactions();
    const { getSavingsGoals } = useSavings();
    const { getLoans } = useLoans();
    const { getSystemTags, getTransactionTags } = useTags();

    const editTransaction = params.editTransaction ? JSON.parse(params.editTransaction as string) : null;
    const editTransactionId: string | undefined = editTransaction?.id;
    const editTransactionTagId: string | undefined = editTransaction?.tag_id;
    const paymentProvider = cleanUPIText(getParam("initialPaymentProvider") || editTransaction?.payment_provider) || "";
    const payeeUpiId = cleanUPIText(getParam("initialPayeeUpiId") || editTransaction?.payee_upi_id) || "";

    const [type, setType] = useState<TransactionType>(editTransaction?.type || (params.initialType as TransactionType) || 'expense');
    const [isRecurring, setIsRecurring] = useState(!!editTransaction?.recurring_id);
    const [name, setName] = useState(cleanUPIText(editTransaction?.name || getParam("initialName")) || "");
    const [amount, setAmount] = useState(editTransaction?.amount?.toString() || getParam("initialAmount"));
    const [description, setDescription] = useState(cleanUPIText(editTransaction?.description || getParam("initialDescription")) || "");
    const initialDate = getParam("initialDate");
    const [date, setDate] = useState(editTransaction ? new Date(editTransaction.date) : initialDate ? new Date(initialDate) : new Date());
    const [transactionReference, setTransactionReference] = useState(cleanUPIText(editTransaction?.transaction_reference || getParam("initialReferenceId")) || "");
    const [recurringType, setRecurringType] = useState<RecurringType>('one-time');
    const [customInterval, setCustomInterval] = useState('1');
    const [customFrequency, setCustomFrequency] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');
    const [endCondition, setEndCondition] = useState<'never' | 'after_occurrences' | 'on_date'>('never');
    const [totalOccurrences, setTotalOccurrences] = useState('5');
    const [endDate, setEndDate] = useState(new Date());
    const [showEndDatePicker, setShowEndDatePicker] = useState(false);

    const [accountId, setAccountId] = useState(editTransaction?.account_id || '');
    const [toAccountId, setToAccountId] = useState(editTransaction?.to_account_id || '');
    const [categoryId, setCategoryId] = useState(editTransaction?.category_id || getParam("initialCategoryId"));
    const [subCategoryId, setSubCategoryId] = useState('');
    const [isTrip, setIsTrip] = useState(!!editTransaction?.trip_id);
    const [selectedTripId, setSelectedTripId] = useState(editTransaction?.trip_id || '');

    // Bottom sheet visibility states
    const [showCategoryPicker, setShowCategoryPicker] = useState(false);
    const [showSubCategoryPicker, setShowSubCategoryPicker] = useState(false);
    const [showCreateCategory, setShowCreateCategory] = useState(false);
    const [creatingParentId, setCreatingParentId] = useState<string | undefined>(undefined);

    const [showAccountPicker, setShowAccountPicker] = useState(false);
    const [showToAccountPicker, setShowToAccountPicker] = useState(false);
    const [showTripPicker, setShowTripPicker] = useState(false);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [showSavingsPicker, setShowSavingsPicker] = useState(false);
    const [showLoanPicker, setShowLoanPicker] = useState(false);

    const [accounts, setAccounts] = useState<any[]>([]);
    const [categories, setCategories] = useState<any[]>([]);
    const [trips, setTrips] = useState<any[]>([]);
    const [savingsGoals, setSavingsGoals] = useState<any[]>([]);
    const [loans, setLoans] = useState<any[]>([]);

    const [savingsId, setSavingsId] = useState(editTransaction?.savings_id || '');
    const [loanId, setLoanId] = useState(editTransaction?.loan_id || '');
    const [isSavings, setIsSavings] = useState(!!editTransaction?.savings_id);
    const [savingsAction, setSavingsAction] = useState<'contribute' | 'withdraw'>('contribute');
    const [isLoan, setIsLoan] = useState(!!editTransaction?.loan_id);
    const [selectedTags, setSelectedTags] = useState<SelectedTag[]>(
        Array.isArray(editTransaction?.tags) && editTransaction.tags.length > 0 ? editTransaction.tags :
        editTransaction?.tag_id ? [{
            id: editTransaction.tag_id,
            name: editTransaction.tag_name || '',
            color: editTransaction.tag_color || '#6366F1',
            is_event: editTransaction.tag_is_event || false
        }] : []
    );
    const [showTagPicker, setShowTagPicker] = useState(false);
    const [pickerKind, setPickerKind] = useState<"tag" | "event">("tag");
    const [tagLinksReady, setTagLinksReady] = useState(!editTransaction?.id);
    const [systemTags, setSystemTags] = useState<any[]>([]);
    const selectedPickerIds = useMemo(
        () => selectedTags.filter(t => !!t.is_event === (pickerKind === "event")).map(t => t.id),
        [selectedTags, pickerKind],
    );

    const getSelectedCategory = () => categories.find(c => c.id === categoryId);
    const getSelectedSubCategory = () => categories.find(c => c.id === subCategoryId);
    const getSelectedAccount = () => accounts.find(a => a.id === accountId);
    const getSelectedToAccount = () => accounts.find(a => a.id === toAccountId);
    const getSelectedTrip = () => trips.find(t => t.id === selectedTripId);
    const getSelectedSavingsGoal = () => savingsGoals.find(g => g.id === savingsId);
    const getSelectedLoan = () => loans.find(l => l.id === loanId);

    const getActiveLinkLabel = (key: string): string | null => {
        switch (key) {
            case 'tag':
            case 'event': {
                const matching = selectedTags.filter(tag => !!tag.is_event === (key === 'event'));
                return matching.length > 0 ? `${matching.length} ${key}${matching.length > 1 ? 's' : ''}` : null;
            }
            case 'trip':
                return selectedTripId ? (getSelectedTrip()?.name || 'Trip') : null;
            case 'savings':
                return savingsId ? (getSelectedSavingsGoal()?.name || 'Savings') : null;
            case 'loan':
                return loanId ? (getSelectedLoan()?.person_name || 'Loan') : null;
            default:
                return null;
        }
    };

    const openLinkPicker = (key: string) => {
        switch (key) {
            case 'tag':
            case 'event':
                if (!tagLinksReady) {
                    Toast.show({ type: 'error', text1: 'Linked tags are unavailable', text2: 'Reopen this transaction to retry.' });
                    return;
                }
                setPickerKind(key);
                setShowTagPicker(true);
                break;
            case 'trip':
                setShowTripPicker(true);
                break;
            case 'savings':
                setShowSavingsPicker(true);
                break;
            case 'loan':
                setShowLoanPicker(true);
                break;
        }
    };

    const updateSystemTag = (nwsResult: string | null) => {
      if (nwsResult) {
        const tagName = NWS_TYPE_TO_TAG_NAME[nwsResult];
        const systemTag = systemTags.find(t => t.name === tagName);
        if (systemTag) {
          setSelectedTags(prev => [...prev.filter(t => !t.is_system), systemTag]);
          setActiveLinks(prev => ({ ...prev, tag: true }));
        }
      } else {
        setSelectedTags(prev => prev.filter(t => !t.is_system));
      }
    };

    // Track which link pills are active
    const [activeLinks, setActiveLinks] = useState<Record<string, boolean>>({
        tag: selectedTags.some(tag => !tag.is_event),
        event: selectedTags.some(tag => !!tag.is_event),
        trip: !!editTransaction?.trip_id,
        savings: !!editTransaction?.savings_id,
        loan: !!editTransaction?.loan_id,
    });

    useEffect(() => {
        if (!editTransactionId) return;
        let cancelled = false;
        getTransactionTags(editTransactionId, editTransactionTagId).then(tags => {
            if (!cancelled) {
                setSelectedTags(tags);
                setTagLinksReady(true);
            }
        }).catch(error => {
            if (!cancelled) {
                console.error("Failed to load transaction links:", error);
                Toast.show({ type: 'error', text1: 'Could not load linked tags and events', text2: 'Reopen this transaction to retry.' });
            }
        });
        return () => { cancelled = true; };
    }, [editTransactionId, editTransactionTagId, getTransactionTags]);

    useEffect(() => {
        if (params.savingsId) {
            setIsSavings(true);
            setSavingsId(params.savingsId as string);
            setActiveLinks(prev => ({ ...prev, savings: true }));
            if (params.initialType === 'transfer') {
                setType('transfer');
                setSavingsAction('contribute');
            } else if (params.initialType === 'expense') {
                setType('expense');
                setSavingsAction('withdraw');
            }
        }
    }, [params.savingsId, params.initialType]);

    useEffect(() => {
        if (isSavings) {
            if (savingsAction === 'contribute') {
                setType('transfer');
            } else {
                setType('expense');
            }
        }
    }, [isSavings, savingsAction]);

    useEffect(() => {
        if (params.tripId) {
            setIsTrip(true);
            setActiveLinks(prev => ({ ...prev, trip: true }));
            const tripId = params.tripId as string;
            setSelectedTripId(tripId);
        }
    }, [params.tripId]);

    useEffect(() => {
        if (params.loanId) {
            setIsLoan(true);
            setActiveLinks(prev => ({ ...prev, loan: true }));
            setLoanId(params.loanId as string);
        }
    }, [params.loanId]);

    useEffect(() => {
        if (isLoan && loanId && categories.length > 0 && !categoryId) {
            const loanCategory = categories.find((c: any) => c.name === 'Loans & Debt' && !c.parent_id);
            if (loanCategory) {
                const targetSubName = type === 'income' ? 'EMI Received' : 'EMI Payment';
                const subCategory = categories.find((c: any) => c.parent_id === loanCategory.id && c.name === targetSubName);
                if (subCategory) {
                    setCategoryId(subCategory.id);
                } else {
                    setCategoryId(loanCategory.id);
                }
            }
        }
    }, [isLoan, loanId, categories, type, categoryId]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user, type]);

    const fetchData = async () => {
        if (!user) return;
        const [accs, cats, trps, goals, lnz, systemTagsData] = await Promise.all([
            getAccountsByUser(user.id),
            getCategories(type === 'transfer' ? 'expense' : type as any),
            getTripsByUser(user.id),
            getSavingsGoals(user.id),
            getLoans(user.id),
            getSystemTags(user.id),
        ]);
        setAccounts(accs);
        setCategories(cats);
        setTrips(trps);
        setSavingsGoals(goals);
        setLoans(lnz);
        setSystemTags(systemTagsData);

        const matchedDetectedAccount = initialAccountLast4
            ? accs.find((account) => String(account.account_number_last_4 || "") === initialAccountLast4)
            : undefined;
        if (matchedDetectedAccount) setAccountId(matchedDetectedAccount.id);
        else if (accs.length > 0 && !accountId) setAccountId(accs[0].id);

        if (editTransaction && editTransaction.category_id) {
            const existingCat = cats.find(c => c.id === editTransaction.category_id);
            if (existingCat?.parent_id) {
                setCategoryId(existingCat.parent_id);
                setSubCategoryId(existingCat.id);
            } else {
                setCategoryId(editTransaction.category_id);
                setSubCategoryId('');
            }
        } else {
            const isValidIdx = cats.findIndex(c => c.id === categoryId);
            if (isValidIdx === -1) {
                setCategoryId('');
                setSubCategoryId('');
            }
        }
    };

    const handleCreateCategory = async (name: string, icon: string, color: string) => {
        try {
            await addCategory(name, icon, color, type === 'transfer' ? 'expense' : type, creatingParentId);
            fetchData();
        } catch (e) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to create category'
            });
        }
    };

    const handleSave = async () => {
        if (!user) return;
        if (!tagLinksReady) {
            Toast.show({ type: 'error', text1: 'Could not load transaction links', text2: 'Reopen this transaction to retry.' });
            return;
        }

        if ((type !== 'transfer' && !name) || !amount || !accountId) {
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Please fill in all mandatory fields'
            });
            return;
        }

        if (type === 'transfer' && !toAccountId) {
            if (isSavings && savingsAction === 'contribute') {
            } else {
                Toast.show({
                    type: 'error',
                    text1: 'Error',
                    text2: 'Please select a destination account for transfer'
                });
                return;
            }
        }

        if (type === 'transfer' && accountId === toAccountId) {
            if (!isSavings) {
                Toast.show({
                    type: 'error',
                    text1: 'Error',
                    text2: 'Source and Destination accounts cannot be the same'
                });
                return;
            }
        }

        if (editTransaction) {
            const success = await updateTransaction(editTransaction.id, {
                account_id: accountId,
                category_id: (subCategoryId || categoryId) || undefined,
                name: name || (type === 'transfer' ? 'Transfer' : 'Transaction'),
                description: description || undefined,
                transaction_reference: transactionReference.trim() || undefined,
                payment_source: paymentProvider ? "upi" : editTransaction?.payment_source,
                payment_provider: paymentProvider || editTransaction?.payment_provider,
                payee_upi_id: payeeUpiId || editTransaction?.payee_upi_id,
                amount: parseFloat(amount),
                type,
                date: date.toISOString(),
                trip_id: isTrip ? selectedTripId : undefined,
                to_account_id: type === 'transfer' ? toAccountId : undefined,
                savings_id: isSavings ? savingsId : undefined,
                loan_id: isLoan ? loanId : undefined,
                tag_id: selectedTags.find(t => t.is_event)?.id || selectedTags[0]?.id || undefined,
                tag_ids: selectedTags.map(t => t.id),
            });

            if (success) {
                Toast.show({
                    type: 'success',
                    text1: 'Success',
                    text2: 'Transaction updated successfully'
                });
                router.back();
            } else {
                Toast.show({ type: 'error', text1: 'Could not update transaction', text2: 'Please try again.' });
            }
        } else {
            const savingsGoalName = getSelectedSavingsGoal()?.name;
            const defaultName = type === 'transfer'
                ? (isSavings && savingsAction === 'contribute' ? `Transfer to ${savingsGoalName || 'Savings'}` : 'Transfer')
                : 'Transaction';

            let recurringOptions: any = undefined;

            if (isRecurring) {
                if (recurringType === 'custom') {
                    recurringOptions = {
                        frequency: customFrequency,
                        interval: parseInt(customInterval) || 1,
                        totalOccurrences: endCondition === 'after_occurrences' ? (parseInt(totalOccurrences) || null) : undefined,
                        endDate: endCondition === 'on_date' ? endDate.toISOString() : undefined
                    };
                } else {
                    recurringOptions = {
                        frequency: recurringType === 'one-time' ? 'monthly' : recurringType
                    };
                }
            }

            const success = await addTransaction({
                user_id: user.id,
                account_id: accountId,
                category_id: (subCategoryId || categoryId) || undefined,
                name: name || defaultName,
                description,
                transaction_reference: transactionReference.trim() || undefined,
                payment_source: paymentProvider ? "upi" : undefined,
                payment_provider: paymentProvider || undefined,
                payee_upi_id: payeeUpiId || undefined,
                amount: parseFloat(amount),
                type,
                date: date.toISOString(),
                trip_id: isTrip ? selectedTripId : undefined,
                to_account_id: type === 'transfer' ? toAccountId : undefined,
                savings_id: isSavings ? savingsId : undefined,
                loan_id: isLoan ? loanId : undefined,
                tag_id: selectedTags.find(t => t.is_event)?.id || selectedTags[0]?.id || undefined,
                tag_ids: selectedTags.map(t => t.id),
            }, recurringOptions);

            if (success) {
                if (upiReviewId) await removeUPIReviewItem(upiReviewId);
                Toast.show({
                    type: 'success',
                    text1: 'Success',
                    text2: 'Transaction added successfully'
                });
                router.back();
            } else {
                Toast.show({ type: 'error', text1: 'Could not add transaction', text2: 'Please try again.' });
            }
        }
    };

    const toggleLinkPill = (key: string) => {
        if ((key === 'tag' || key === 'event') && !tagLinksReady) {
            Toast.show({ type: 'error', text1: 'Linked tags are unavailable', text2: 'Reopen this transaction to retry.' });
            return;
        }
        const currentlyActive = key === 'tag' || key === 'event'
            ? selectedTags.some(tag => !!tag.is_event === (key === 'event'))
            : activeLinks[key];
        const nextActive = !currentlyActive;
        setActiveLinks(prev => ({ ...prev, [key]: nextActive }));

        if (!nextActive) {
            switch (key) {
                case 'tag':
                    setSelectedTags(prev => replaceTagSelection(prev, [], false));
                    break;
                case 'event':
                    setSelectedTags(prev => replaceTagSelection(prev, [], true));
                    break;
                case 'trip':
                    setIsTrip(false);
                    setSelectedTripId('');
                    break;
                case 'savings':
                    setIsSavings(false);
                    setSavingsId('');
                    break;
                case 'loan':
                    setIsLoan(false);
                    setLoanId('');
                    break;
            }
        }
    };

    return (
        <>
            <View style={styles.modalBackdrop}>
                <BlurView
                    tint={theme.isDark ? "dark" : "light"}
                    intensity={theme.isDark ? 44 : 38}
                    style={StyleSheet.absoluteFill}
                />
                <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: theme.isDark ? "rgba(2,8,23,0.34)" : "rgba(15,23,42,0.22)" }]} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close add transaction sheet" />
            <View style={styles.sheetContainer}>
                <ScrollView
                    showsVerticalScrollIndicator={false}
                >
                    <QSHeader
                        title={editTransaction ? "Edit Transaction" : upiReviewId ? "Complete UPI Transaction" : "Add Transaction"}
                        showBack
                        onBackPress={() => router.back()}
                    />
                    <View style={styles.scrollContent}>
                        {/* Transaction Type Segmented Control */}
                        <Animated.View entering={FadeInDown.delay(100).springify()} style={styles.typeContainer}>
                            {(['income', 'expense', 'transfer'] as TransactionType[]).map((t) => (
                                <TouchableOpacity
                                    key={t}
                                    style={[styles.typeButton, type === t && styles.activeTypeButton]}
                                    onPress={() => setType(t)}
                                >
                                    <Text style={[styles.typeText, type === t && styles.activeTypeText]}>
                                        {t.charAt(0).toUpperCase() + t.slice(1)}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </Animated.View>

                        {/* Amount Input */}
                        <Animated.View entering={FadeInDown.delay(200).springify()} style={styles.amountSection}>
                            <Text style={styles.amountLabel}>Amount</Text>
                            <View style={styles.amountInputWrapper}>
                                <MaterialCommunityIcons name="currency-inr" size={25} color={theme.colors.textTertiary} style={{ marginRight: 4 }} />
                                <TextInput
                                    style={styles.amountInput}
                                    placeholder="0.00"
                                    placeholderTextColor={theme.isDark ? '#475569' : '#94A3B8'}
                                    keyboardType="decimal-pad"
                                    value={amount}
                                    onChangeText={setAmount}
                                />
                            </View>
                        </Animated.View>

                        {/* Transaction Name */}
                        <Animated.View entering={FadeInDown.delay(300).springify()} style={styles.inputGroup}>
                            <Text style={styles.label}>Transaction Name {type === 'transfer' && '(Optional)'}</Text>
                            <View style={styles.inputWrapper}>
                                <View style={styles.iconContainer}>
                                    <MaterialCommunityIcons name="format-title" size={20} color={theme.colors.primary} />
                                </View>
                                <TextInput
                                    style={styles.input}
                                    placeholder={type === 'transfer' ? "e.g. Bill Payment" : "e.g. Starbucks Coffee"}
                                    placeholderTextColor={theme.isDark ? '#475569' : '#94A3B8'}
                                    value={name}
                                    onChangeText={setName}
                                />
                            </View>
                        </Animated.View>

                        {/* Category */}
                        <Animated.View entering={FadeInDown.delay(400).springify()} style={styles.inputGroup}>
                            <Text style={styles.label}>Category {type === 'transfer' && '(Optional)'}</Text>
                            <View style={styles.inputWrapper}>
                                <View style={styles.iconContainer}>
                                    <MaterialCommunityIcons name="shape" size={20} color={theme.colors.primary} />
                                </View>
                                <TouchableOpacity
                                    style={styles.selectButton}
                                    onPress={() => setShowCategoryPicker(true)}
                                >
                                    <Text style={getSelectedCategory() ? styles.selectText : styles.selectPlaceholder}>
                                        {getSelectedCategory()
                                            ? (getSelectedSubCategory()
                                                ? `${getSelectedCategory()?.name} > ${getSelectedSubCategory()?.name}`
                                                : getSelectedCategory()?.name)
                                            : 'Select Category'}
                                    </Text>
                                    <MaterialCommunityIcons name="chevron-down" size={24} color={theme.isDark ? '#64748B' : '#94A3B8'} />
                                </TouchableOpacity>
                            </View>
                        </Animated.View>

                        {/* Description */}
                        <Animated.View entering={FadeInDown.delay(520).springify()} style={styles.inputGroup}>
                            <Text style={styles.label}>Description</Text>
                            <View style={styles.toolbar}>
                                <TouchableOpacity
                                    style={styles.toolbarButton}
                                    onPress={() => {
                                        const newDescription = description ? (description.endsWith('\n') ? description + '\n\u2022 ' : description + '\n\u2022 ') : '\u2022 ';
                                        setDescription(newDescription);
                                    }}
                                >
                                    <MaterialCommunityIcons name="format-list-bulleted" size={16} color={theme.colors.primary} />
                                    <Text style={styles.toolbarButtonText}>Bullet</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={styles.toolbarButton}
                                    onPress={() => {
                                        const lines = description.split('\n');
                                        let nextNum = 1;
                                        for (let i = lines.length - 1; i >= 0; i--) {
                                            const match = lines[i].match(/^(\d+)\.\s/);
                                            if (match) {
                                                nextNum = parseInt(match[1]) + 1;
                                                break;
                                            }
                                        }
                                        const newDescription = description ? (description.endsWith('\n') ? description + '\n\u2022 ' : description + '\n\u2022 ') : '\u2022 ';
                                        setDescription(newDescription);
                                    }}
                                >
                                    <MaterialCommunityIcons name="format-list-numbered" size={16} color={theme.colors.primary} />
                                    <Text style={styles.toolbarButtonText}>Number</Text>
                                </TouchableOpacity>
                            </View>
                            <View style={[styles.inputWrapper, styles.multilineInput]}>
                                <View style={styles.iconContainer}>
                                    <MaterialCommunityIcons name="note-edit" size={20} color="#A78BFA" />
                                </View>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Add notes (optional)"
                                    placeholderTextColor={theme.isDark ? '#475569' : '#94A3B8'}
                                    value={description}
                                    onChangeText={setDescription}
                                    multiline
                                    numberOfLines={4}
                                />
                            </View>
                        </Animated.View>

                        <Animated.View entering={FadeInDown.delay(560).springify()} style={styles.inputGroup}>
                            <Text style={styles.label}>Transaction ID / Reference <Text style={{ color: theme.colors.textSecondary, fontWeight: '400' }}>(Optional)</Text></Text>
                            <View style={styles.inputWrapper}>
                                <View style={styles.iconContainer}>
                                    <MaterialCommunityIcons name="identifier" size={20} color={theme.colors.primary} />
                                </View>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter bank or UPI reference ID"
                                    placeholderTextColor={theme.isDark ? '#475569' : '#94A3B8'}
                                    value={transactionReference}
                                    onChangeText={setTransactionReference}
                                    autoCapitalize="characters"
                                />
                            </View>
                            {!!paymentProvider && (
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 9, padding: 11, borderRadius: 12, backgroundColor: `${theme.colors.primary}10` }}>
                                    <MaterialCommunityIcons name="bank-transfer-in" size={18} color={theme.colors.primary} />
                                    <Text style={{ color: theme.colors.textSecondary, fontSize: 12, flex: 1 }}>
                                        Detected via {paymentProvider}{payeeUpiId ? ` | ${payeeUpiId}` : ''}{initialAccountLast4 ? ` | account ending ${initialAccountLast4}` : ''}
                                    </Text>
                                </View>
                            )}
                        </Animated.View>

                        {/* Account Selection */}
                        {type !== 'transfer' ? (
                            <Animated.View entering={FadeInDown.delay(600).springify()} style={styles.inputGroup}>
                                <Text style={styles.label}>Account</Text>
                                <View style={styles.inputWrapper}>
                                    <View style={styles.iconContainer}>
                                        <MaterialCommunityIcons name="wallet" size={20} color="#10B981" />
                                    </View>
                                    <TouchableOpacity
                                        style={styles.selectButton}
                                        onPress={() => setShowAccountPicker(true)}
                                    >
                                        <Text style={getSelectedAccount() ? styles.selectText : styles.selectPlaceholder}>
                                            {getSelectedAccount()?.name || 'Select Account'}
                                        </Text>
                                        <MaterialCommunityIcons name="chevron-down" size={24} color={theme.isDark ? '#64748B' : '#94A3B8'} />
                                    </TouchableOpacity>
                                </View>
                            </Animated.View>
                        ) : (
                            <>
                                <Animated.View entering={FadeInDown.delay(600).springify()} style={styles.inputGroup}>
                                    <Text style={styles.label}>{isSavings && savingsAction === 'contribute' ? 'From Account' : 'From Account'}</Text>
                                    <View style={styles.inputWrapper}>
                                        <View style={styles.iconContainer}>
                                            <MaterialCommunityIcons name="bank-transfer-out" size={20} color="#EF4444" />
                                        </View>
                                        <TouchableOpacity
                                            style={styles.selectButton}
                                            onPress={() => setShowAccountPicker(true)}
                                        >
                                            <Text style={getSelectedAccount() ? styles.selectText : styles.selectPlaceholder}>
                                                {getSelectedAccount()?.name || 'Select Account'}
                                            </Text>
                                            <MaterialCommunityIcons name="chevron-down" size={24} color={theme.isDark ? '#64748B' : '#94A3B8'} />
                                        </TouchableOpacity>
                                    </View>
                                </Animated.View>

                                {(!isSavings || savingsAction !== 'contribute') && (
                                    <Animated.View entering={FadeInDown.delay(700).springify()} style={styles.inputGroup}>
                                        <Text style={styles.label}>To Account</Text>
                                        <View style={styles.inputWrapper}>
                                            <View style={styles.iconContainer}>
                                                <MaterialCommunityIcons name="bank-transfer-in" size={20} color="#10B981" />
                                            </View>
                                            <TouchableOpacity
                                                style={styles.selectButton}
                                                onPress={() => setShowToAccountPicker(true)}
                                            >
                                                <Text style={getSelectedToAccount() ? styles.selectText : styles.selectPlaceholder}>
                                                    {getSelectedToAccount()?.name || 'To Account'}
                                                </Text>
                                                <MaterialCommunityIcons name="chevron-down" size={24} color={theme.isDark ? '#64748B' : '#94A3B8'} />
                                            </TouchableOpacity>
                                        </View>
                                    </Animated.View>
                                )}
                            </>
                        )}

                        {/* Date */}
                        <Animated.View entering={FadeInDown.delay(800).springify()} style={styles.inputGroup}>
                            <Text style={styles.label}>Date</Text>
                            <View style={styles.inputWrapper}>
                                <View style={styles.iconContainer}>
                                    <MaterialCommunityIcons name="calendar" size={20} color="#FB923C" />
                                </View>
                                <TouchableOpacity
                                    style={styles.selectButton}
                                    onPress={() => setShowDatePicker(true)}
                                >
                                    <Text style={styles.selectText}>
                                        {date.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                                    </Text>
                                    <MaterialCommunityIcons name="chevron-down" size={24} color={theme.isDark ? '#64748B' : '#94A3B8'} />
                                </TouchableOpacity>
                            </View>
                        </Animated.View>

                        {/* Optional transaction links */}
                        <Animated.View entering={FadeInDown.delay(850).springify()} style={styles.linkPillsSection}>
                            <View style={styles.linksHeadingRow}>
                                <Text style={styles.linkPillsLabel}>Add a link</Text>
                                <Text style={styles.linkOptionalLabel}>OPTIONAL</Text>
                            </View>
                            <View style={styles.linkTilesGrid}>
                                {LINK_PILLS.map((pill) => {
                                    const isActive = pill.key === 'tag' || pill.key === 'event'
                                        ? selectedTags.some(tag => !!tag.is_event === (pill.key === 'event'))
                                        : activeLinks[pill.key];
                                    const label = getActiveLinkLabel(pill.key);
                                    return (
                                        <View
                                            key={pill.key}
                                            style={[styles.linkTile, pill.key === "trip" && isActive && styles.linkTileWide, isActive && styles.linkTileActive, { borderColor: isActive ? pill.color + "70" : theme.colors.border }]}
                                        >
                                            <TouchableOpacity
                                                style={styles.linkTileMain}
                                                onPress={() => openLinkPicker(pill.key)}
                                                activeOpacity={0.7}
                                                accessibilityRole="button"
                                                accessibilityLabel={`${label ? "Edit" : "Add"} ${pill.label}${label ? `: ${label}` : ""}`}
                                            >
                                                <View style={[styles.linkTileIcon, { backgroundColor: pill.color + (isActive ? "20" : "12") }]}>
                                                    <MaterialCommunityIcons name={pill.icon as any} size={17} color={pill.color} />
                                                </View>
                                                <Text style={[styles.linkTileTitle, isActive && { color: pill.color }]} numberOfLines={1} ellipsizeMode="tail">
                                                    {pill.label}{label ? `: ${label}` : ""}
                                                </Text>
                                            </TouchableOpacity>
                                            {isActive ? (
                                                <TouchableOpacity onPress={() => toggleLinkPill(pill.key)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Remove ${pill.label} link`}>
                                                    <MaterialCommunityIcons name="close-circle" size={17} color={theme.colors.textTertiary} />
                                                </TouchableOpacity>
                                            ) : (
                                                <TouchableOpacity onPress={() => openLinkPicker(pill.key)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Add ${pill.label}`}>
                                                    <MaterialCommunityIcons name="plus-circle-outline" size={18} color={theme.colors.textTertiary} />
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    );
                                })}
                            </View>
                            {/* Selected tags inline row */}
                            {tagLinksReady && selectedTags.length > 0 && (
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                                    {selectedTags.map(tag => (
                                        <View key={tag.id} style={{
                                            flexDirection: 'row', alignItems: 'center', gap: 2,
                                            paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8,
                                            backgroundColor: tag.color + '15',
                                        }}>
                                            <Text style={{ fontSize: 10, fontWeight: '600', color: tag.color }}>
                                                {tag.name}
                                            </Text>
                                            <TouchableOpacity onPress={() => setSelectedTags(prev => {
                                                const next = prev.filter(t => t.id !== tag.id);
                                                setActiveLinks(current => ({
                                                    ...current,
                                                    tag: next.some(t => !t.is_event),
                                                    event: next.some(t => !!t.is_event),
                                                }));
                                                return next;
                                            })} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                                                <MaterialCommunityIcons name="close-circle" size={12} color={tag.color + '80'} />
                                            </TouchableOpacity>
                                        </View>
                                    ))}
                                    <TouchableOpacity onPress={() => openLinkPicker('tag')} style={{ paddingHorizontal: 4, paddingVertical: 2 }}>
                                        <MaterialCommunityIcons name="pencil" size={12} color={theme.colors.textTertiary} />
                                    </TouchableOpacity>
                                </View>
                            )}
                        </Animated.View>

                        {/* Recurring Transaction Toggle */}
                        <View style={styles.inputGroup}>
                            <View style={styles.recurringToggleRow}>
                                <Text style={styles.label}>Make this recurring?</Text>
                                <Switch
                                    value={isRecurring}
                                    onValueChange={setIsRecurring}
                                    trackColor={{ false: theme.isDark ? 'rgba(255,255,255,0.1)' : '#D1D5DB', true: theme.colors.primary + '80' }}
                                    thumbColor={isRecurring ? theme.colors.primary : '#F3F4F6'}
                                />
                            </View>
                        </View>

                        {/* Recurring Frequency */}
                        {isRecurring && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.label}>Frequency</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                                    {(['daily', 'weekly', 'monthly', 'yearly', 'custom'] as RecurringType[]).map((r) => (
                                        <TouchableOpacity
                                            key={r}
                                            style={[
                                                styles.recurringButton,
                                                recurringType === r && styles.activeRecurringButton,
                                                { paddingHorizontal: 12 }
                                            ]}
                                            onPress={() => setRecurringType(r)}
                                        >
                                            <Text style={[
                                                styles.recurringText,
                                                recurringType === r && styles.activeRecurringText
                                            ]}>
                                                {r.charAt(0).toUpperCase() + r.slice(1)}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>

                                {recurringType === 'custom' && (
                                    <Animated.View entering={FadeInDown} style={{ marginTop: 16, gap: 16 }}>
                                        <View>
                                            <Text style={[styles.label, { fontSize: 13, marginBottom: 8 }]}>Repeat every</Text>
                                            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                                                <TextInput
                                                    style={[styles.input, { width: 80, textAlign: 'center' }]}
                                                    value={customInterval}
                                                    onChangeText={setCustomInterval}
                                                    keyboardType="number-pad"
                                                />
                                                <TouchableOpacity
                                                    style={styles.selectButton}
                                                    onPress={() => {
                                                        const freqs: any[] = ['daily', 'weekly', 'monthly', 'yearly'];
                                                        const currentIndex = freqs.indexOf(customFrequency);
                                                        const nextIndex = (currentIndex + 1) % freqs.length;
                                                        setCustomFrequency(freqs[nextIndex]);
                                                    }}
                                                >
                                                    <Text style={styles.selectText}>
                                                        {customFrequency.charAt(0).toUpperCase() + customFrequency.slice(1)}{parseInt(customInterval) > 1 ? 's' : ''}
                                                    </Text>
                                                    <MaterialCommunityIcons name="chevron-down" size={20} color={theme.colors.textSecondary} />
                                                </TouchableOpacity>
                                            </View>
                                        </View>

                                        <View>
                                            <Text style={[styles.label, { fontSize: 13, marginBottom: 8 }]}>Ends</Text>
                                            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                                                <TouchableOpacity
                                                    style={[
                                                        styles.recurringButton,
                                                        endCondition === 'never' && styles.activeRecurringButton
                                                    ]}
                                                    onPress={() => setEndCondition('never')}
                                                >
                                                    <Text style={[styles.recurringText, endCondition === 'never' && styles.activeRecurringText]}>Never</Text>
                                                </TouchableOpacity>

                                                <TouchableOpacity
                                                    style={[
                                                        styles.recurringButton,
                                                        endCondition === 'after_occurrences' && styles.activeRecurringButton
                                                    ]}
                                                    onPress={() => setEndCondition('after_occurrences')}
                                                >
                                                    <Text style={[styles.recurringText, endCondition === 'after_occurrences' && styles.activeRecurringText]}>After...</Text>
                                                </TouchableOpacity>

                                                <TouchableOpacity
                                                    style={[
                                                        styles.recurringButton,
                                                        endCondition === 'on_date' && styles.activeRecurringButton
                                                    ]}
                                                    onPress={() => setEndCondition('on_date')}
                                                >
                                                    <Text style={[styles.recurringText, endCondition === 'on_date' && styles.activeRecurringText]}>On Date</Text>
                                                </TouchableOpacity>
                                            </View>

                                            {endCondition === 'after_occurrences' && (
                                                <Animated.View entering={FadeInDown} style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                                    <TextInput
                                                        style={[styles.input, { width: 80, textAlign: 'center' }]}
                                                        value={totalOccurrences}
                                                        onChangeText={setTotalOccurrences}
                                                        keyboardType="number-pad"
                                                    />
                                                    <Text style={[styles.label, { marginBottom: 0 }]}>occurrences</Text>
                                                </Animated.View>
                                            )}

                                            {endCondition === 'on_date' && (
                                                <Animated.View entering={FadeInDown} style={{ marginTop: 8 }}>
                                                    <TouchableOpacity
                                                        style={styles.selectButton}
                                                        onPress={() => setShowEndDatePicker(true)}
                                                    >
                                                        <Text style={styles.selectText}>
                                                            {endDate.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                                                        </Text>
                                                        <MaterialCommunityIcons name="calendar" size={20} color={theme.colors.textSecondary} />
                                                    </TouchableOpacity>
                                                </Animated.View>
                                            )}

                                        </View>
                                    </Animated.View>
                                )}
                            </View>
                        )}
                    </View>
                </ScrollView>

                {/* Save Button */}
                <View style={styles.saveButtonContainer}>
                    <QSButton
                        title={editTransaction ? "Update Transaction" : "Save Transaction"}
                        onPress={handleSave}
                        loading={saving}
                        disabled={saving}
                        variant="primary"
                        style={styles.saveButton}
                    />
                </View>
            </View>
            </View>

            {/* Bottom Sheet Pickers */}
            <QSDatePicker
                visible={showEndDatePicker}
                onClose={() => setShowEndDatePicker(false)}
                selectedDate={endDate}
                onSelect={(d) => {
                    setEndDate(d);
                    setShowEndDatePicker(false);
                }}
            />
            <QSCategoryPicker
                visible={showCategoryPicker}
                onClose={() => setShowCategoryPicker(false)}
                categories={categories}
                selectedId={categoryId}
                onSelect={(cat) => {
                    setCategoryId(cat.id);
                    setSubCategoryId('');
                    setShowCategoryPicker(false);
                    updateSystemTag(classifyNws(cat.name, null, null));
                    const hasSubCategories = categories.some(c => c.parent_id === cat.id);
                    if (hasSubCategories) {
                        setTimeout(() => setShowSubCategoryPicker(true), 300);
                    }
                }}
                parentId={null}
                onCreateNew={() => {
                    setCreatingParentId(undefined);
                    setShowCreateCategory(true);
                }}
            />

            <QSCategoryPicker
                visible={showSubCategoryPicker}
                onClose={() => setShowSubCategoryPicker(false)}
                categories={categories}
                selectedId={subCategoryId}
                onSelect={(cat) => {
                    setSubCategoryId(cat.id);
                    setShowSubCategoryPicker(false);
                    const parentCat = getSelectedCategory();
                    updateSystemTag(classifyNws(parentCat?.name, cat.name, null));
                }}
                parentId={categoryId}
                onCreateNew={() => {
                    setCreatingParentId(categoryId);
                    setShowCreateCategory(true);
                }}
            />

            <QSCreateCategorySheet
                visible={showCreateCategory}
                onClose={() => setShowCreateCategory(false)}
                onSave={handleCreateCategory}
                parentId={creatingParentId}
                type={type === 'transfer' ? 'expense' : type}
            />

            <QSAccountPicker
                visible={showAccountPicker}
                onClose={() => setShowAccountPicker(false)}
                accounts={accounts}
                selectedId={accountId}
                onSelect={(acc) => setAccountId(acc ? acc.id : '')}
                excludeId={(type === 'transfer' && !isSavings) ? toAccountId : undefined}
            />

            <QSAccountPicker
                visible={showToAccountPicker}
                onClose={() => setShowToAccountPicker(false)}
                accounts={accounts}
                selectedId={toAccountId}
                onSelect={(acc) => setToAccountId(acc ? acc.id : '')}
                excludeId={!isSavings ? accountId : undefined}
            />

            <QSTripPicker
                visible={showTripPicker}
                onClose={() => setShowTripPicker(false)}
                trips={trips}
                selectedId={selectedTripId}
                onSelect={(trip) => {
                    setSelectedTripId(trip.id);
                    setIsTrip(true);
                    setActiveLinks(prev => ({ ...prev, trip: true }));
                }}
            />

            <QSDatePicker
                visible={showDatePicker}
                onClose={() => setShowDatePicker(false)}
                selectedDate={date}
                onSelect={(selectedDate) => setDate(selectedDate)}
            />

            <QSSavingsPicker
                visible={showSavingsPicker}
                onClose={() => setShowSavingsPicker(false)}
                goals={savingsGoals}
                selectedId={savingsId}
                onSelect={(goal) => {
                    setSavingsId(goal.id);
                    setIsSavings(true);
                    setActiveLinks(prev => ({ ...prev, savings: true }));
                }}
            />

            <QSLoanPicker
                visible={showLoanPicker}
                onClose={() => setShowLoanPicker(false)}
                loans={loans}
                selectedId={loanId}
                onSelect={(loan) => {
                    setLoanId(loan.id);
                    setIsLoan(true);
                    setActiveLinks(prev => ({ ...prev, loan: true }));
                }}
            />

            {showTagPicker && <QSTagPicker
                visible={showTagPicker}
                onClose={() => setShowTagPicker(false)}
                kind={pickerKind}
                selectedIds={selectedPickerIds}
                onSelect={(tags) => {
                    setSelectedTags(prev => replaceTagSelection(prev, tags, pickerKind === "event"));
                    setActiveLinks(prev => ({ ...prev, [pickerKind]: tags.length > 0 }));
                }}
            />}
        </>
    );
}
