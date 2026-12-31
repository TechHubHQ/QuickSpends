import { MaterialCommunityIcons } from '@expo/vector-icons';
import { format, isToday, isYesterday } from 'date-fns';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import ReanimatedSwipeable, { SwipeDirection, type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { QSHeader } from '../components/QSHeader';
import { useAuth } from '../context/AuthContext';
import { Notification, useNotifications } from '../hooks/useNotifications';
import { useTheme } from '../theme/ThemeContext';
import { Theme } from '../theme/theme';

const MOCK_NOTIFICATION: Notification = {
    id: 'mock-local-1',
    userId: 'mock-user',
    type: 'info',
    title: 'Test notification',
    message: 'This is a mock notification for swipe testing.',
    data: { type: 'mock' },
    isRead: false,
    createdAt: new Date().toISOString()
};

type NotificationRowProps = {
    item: Notification;
    theme: Theme;
    styles: ReturnType<typeof createStyles>;
    bulkReadKey: number;
    bulkDeleteKey: number;
    bulkIndex: number;
    onPress: (notification: Notification) => void;
    onMarkRead: (id: string, isRead: boolean) => Promise<void> | void;
    onDeleteRemote: (id: string) => Promise<void> | void;
    onRemoveLocal: (id: string) => void;
};

const NotificationRow = ({
    item,
    theme,
    styles,
    bulkReadKey,
    bulkDeleteKey,
    bulkIndex,
    onPress,
    onMarkRead,
    onDeleteRemote,
    onRemoveLocal,
}: NotificationRowProps) => {
    const swipeableRef = useRef<SwipeableMethods | null>(null);
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(8)).current;
    const translateX = useRef(new Animated.Value(0)).current;
    const readPulse = useRef(new Animated.Value(0)).current;
    const isDeletingRef = useRef(false);

    useEffect(() => {
        Animated.parallel([
            Animated.timing(opacity, { toValue: 1, duration: 190, delay: Math.min(bulkIndex * 22, 220), easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.timing(translateY, { toValue: 0, duration: 220, delay: Math.min(bulkIndex * 22, 220), easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        ]).start();
    }, []);

    const playReadAnimation = (delayMs = 0) => {
        readPulse.stopAnimation();
        readPulse.setValue(0);
        Animated.sequence([
            Animated.delay(delayMs),
            Animated.timing(readPulse, { toValue: 1, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            Animated.timing(readPulse, { toValue: 0, duration: 240, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
        ]).start();
    };

    const handleReadAction = () => {
        if (!item.isRead) playReadAnimation();
        onMarkRead(item.id, item.isRead);
    };

    const startDeleteAnimation = (options?: { skipRemote?: boolean; delayMs?: number }) => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        if (!options?.skipRemote) onDeleteRemote(item.id);
        Animated.sequence([
            Animated.delay(options?.delayMs ?? 0),
            Animated.parallel([
                Animated.timing(opacity, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: true }),
                Animated.timing(translateX, { toValue: -28, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
            ]),
        ]).start(({ finished }) => {
            if (finished) onRemoveLocal(item.id);
        });
    };

    useEffect(() => {
        if (bulkReadKey > 0) playReadAnimation(bulkIndex * 24);
    }, [bulkReadKey, bulkIndex]);

    useEffect(() => {
        if (bulkDeleteKey > 0) startDeleteAnimation({ skipRemote: true, delayMs: bulkIndex * 30 });
    }, [bulkDeleteKey, bulkIndex]);

    const icon = useMemo(() => {
        switch (item.type) {
            case 'security': return { name: 'shield-alert-outline', color: '#EF4444', bgColor: '#EF444415' };
            case 'alert': return { name: 'alert-circle-outline', color: '#F59E0B', bgColor: '#F59E0B15' };
            case 'invite': return { name: 'account-plus-outline', color: theme.colors.primary, bgColor: theme.colors.primary + '15' };
            case 'success': return { name: 'check-circle-outline', color: '#10B981', bgColor: '#10B98115' };
            case 'info':
                if (item.data?.type === 'bill') return { name: 'receipt-text-outline', color: '#3B82F6', bgColor: '#3B82F615' };
                if (item.data?.type === 'subscription') return { name: 'credit-card-outline', color: '#8B5CF6', bgColor: '#8B5CF615' };
                return { name: 'information-outline', color: theme.colors.secondary, bgColor: theme.colors.secondary + '15' };
            default: return { name: 'bell-outline', color: theme.colors.text, bgColor: theme.colors.border };
        }
    }, [item, theme]);

    const RowBody = ({ interactive }: { interactive: boolean }) => (
        <TouchableOpacity
            style={[styles.notificationItem, !item.isRead && styles.unreadItem]}
            activeOpacity={interactive ? 0.75 : 1}
            onPress={interactive ? () => onPress(item) : undefined}
        >
            <Animated.View pointerEvents="none" style={[styles.readPulse, { opacity: readPulse.interpolate({ inputRange: [0, 1], outputRange: [0, 0.32] }) }]} />
            <View style={[styles.iconContainer, { backgroundColor: icon.bgColor }]}>
                <MaterialCommunityIcons name={icon.name as any} size={21} color={icon.color} />
            </View>
            <View style={styles.contentContainer}>
                <View style={styles.titleRow}>
                    <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
                    <Text style={styles.time}>{format(new Date(item.createdAt), 'h:mm a')}</Text>
                </View>
                <Text style={styles.message} numberOfLines={2}>{item.message}</Text>
                {item.type === 'security' && (
                    <View style={styles.contextButtons}>
                        <TouchableOpacity style={[styles.smallButton, styles.denyButton]}><Text style={styles.denyButtonText}>Deny</Text></TouchableOpacity>
                        <TouchableOpacity style={[styles.smallButton, styles.allowButton]}><Text style={styles.allowButtonText}>Yes, it was me</Text></TouchableOpacity>
                    </View>
                )}
                {item.data?.type === 'bill' && <TouchableOpacity style={styles.payNowButton}><Text style={styles.payNowButtonText}>Pay Now</Text></TouchableOpacity>}
            </View>
            {!item.isRead && <View style={styles.unreadDot} />}
        </TouchableOpacity>
    );

    return (
        <Animated.View style={[styles.itemWrapper, { opacity, transform: [{ translateY }, { translateX }] }]}>
            <ReanimatedSwipeable
                ref={swipeableRef}
                enabled={!isDeletingRef.current}
                containerStyle={styles.swipeableContainer}
                leftThreshold={36}
                rightThreshold={36}
                dragOffsetFromLeft={12}
                dragOffsetFromRight={-12}
                friction={1.7}
                overshootLeft={false}
                overshootRight={false}
                renderLeftActions={() => <View style={[styles.swipeAction, styles.swipeActionRead]}><MaterialCommunityIcons name={item.isRead ? 'check' : 'check-outline'} size={20} color="#FFFFFF" /><Text style={styles.swipeActionText}>{item.isRead ? 'Read' : 'Mark read'}</Text></View>}
                renderRightActions={() => <View style={[styles.swipeAction, styles.swipeActionDelete]}><MaterialCommunityIcons name="trash-can-outline" size={20} color="#FFFFFF" /><Text style={styles.swipeActionText}>Delete</Text></View>}
                onSwipeableOpen={(direction) => {
                    if (direction === SwipeDirection.LEFT) {
                        handleReadAction();
                        swipeableRef.current?.close();
                    } else {
                        startDeleteAnimation();
                    }
                }}
            >
                <RowBody interactive />
            </ReanimatedSwipeable>
        </Animated.View>
    );
};
const QSNotificationsScreen = () => {
    const { theme } = useTheme();
    const styles = createStyles(theme);
    const { user } = useAuth();
    const router = useRouter();
    const {
        getNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAllNotifications,
        loading
    } = useNotifications();

    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [refreshing, setRefreshing] = useState(false);
    const [activeTab, setActiveTab] = useState<'All' | 'Alerts' | 'Updates'>('All');
    const [bulkReadKey, setBulkReadKey] = useState(0);
    const [bulkDeleteKey, setBulkDeleteKey] = useState(0);
    const bulkDeleteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const loadNotifications = async () => {
        if (!user) return;
        const data = await getNotifications(user.id);
        const merged = __DEV__ ? [MOCK_NOTIFICATION, ...data] : data;
        setNotifications(merged);
    };

    const handleRefresh = async () => {
        if (!user) return;
        setRefreshing(true);
        await loadNotifications();
        setRefreshing(false);
    };

    useEffect(() => {
        loadNotifications();
    }, [user]);

    useEffect(() => {
        return () => {
            if (bulkDeleteTimeoutRef.current) {
                clearTimeout(bulkDeleteTimeoutRef.current);
            }
        };
    }, []);

    const filteredNotifications = useMemo(() => {
        if (activeTab === 'All') return notifications;
        if (activeTab === 'Alerts') {
            return notifications.filter(n => n.type === 'alert' || n.type === 'security');
        }
        if (activeTab === 'Updates') {
            return notifications.filter(n => n.type === 'info' || n.type === 'success' || n.type === 'invite');
        }
        return notifications;
    }, [notifications, activeTab]);

    const groupedNotifications = useMemo(() => {
        const groups: { title: string; data: Notification[] }[] = [
            { title: 'Today', data: [] },
            { title: 'Yesterday', data: [] },
            { title: 'Earlier', data: [] }
        ];

        filteredNotifications.forEach(n => {
            const date = new Date(n.createdAt);
            if (isToday(date)) {
                groups[0].data.push(n);
            } else if (isYesterday(date)) {
                groups[1].data.push(n);
            } else {
                groups[2].data.push(n);
            }
        });

        return groups.filter(g => g.data.length > 0);
    }, [filteredNotifications]);
    const unreadCount = useMemo(() => notifications.filter((notification) => !notification.isRead).length, [notifications]);

    const handleMarkAsRead = async (id: string, isRead: boolean) => {
        if (isRead) return;
        if (id.startsWith('mock-')) {
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
            return;
        }
        await markAsRead(id);
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    };

    const handleMarkAllRead = async () => {
        if (!user) return;
        setBulkReadKey(prev => prev + 1);
        await markAllAsRead(user.id);
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    };

    const removeNotificationFromState = (id: string) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    const handleDeleteNotificationRemote = async (id: string) => {
        if (id.startsWith('mock-')) return;
        await deleteNotification(id);
    };

    const handleClearAll = async () => {
        if (!user) return;
        if (notifications.length > 0) {
            setBulkDeleteKey(prev => prev + 1);
            const clearDelay = Math.min(1800, 220 + notifications.length * 30);
            if (bulkDeleteTimeoutRef.current) {
                clearTimeout(bulkDeleteTimeoutRef.current);
            }
            bulkDeleteTimeoutRef.current = setTimeout(() => {
                setNotifications([]);
            }, clearDelay);
        }
        await clearAllNotifications(user.id);
    };

    const handleNotificationPress = async (notification: Notification) => {
        handleMarkAsRead(notification.id, notification.isRead);

        if (notification.data) {
            if (notification.data.tripId) {
                router.push({ pathname: '/trip/[id]', params: { id: notification.data.tripId } });
            } else if (notification.data.budgetId) {
                router.push({ pathname: '/budget-details/[id]', params: { id: notification.data.budgetId } });
            } else if (notification.data.accountId) {
                router.push({ pathname: '/account-details/[id]', params: { id: notification.data.accountId } });
            }
        }
    };

    return (
        <View style={styles.container}>
            <QSHeader
                title="Notifications"
                showBack
                onBackPress={() => router.back()}
                rightElement={
                    <View style={styles.headerActions}>
                        <TouchableOpacity style={styles.headerActionButton} onPress={handleMarkAllRead}>
                            <MaterialCommunityIcons name="check-all" size={24} color={theme.colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.headerActionButton} onPress={handleClearAll}>
                            <MaterialCommunityIcons name="delete-sweep-outline" size={24} color={theme.colors.textSecondary} />
                        </TouchableOpacity>
                    </View>
                }
            />

            <View style={styles.inboxSummary}>
                <View style={styles.inboxSummaryIcon}>
                    <MaterialCommunityIcons name={unreadCount > 0 ? "bell-badge-outline" : "bell-check-outline"} size={22} color={theme.colors.primary} />
                </View>
                <View style={styles.inboxSummaryCopy}>
                    <Text style={styles.inboxSummaryTitle}>{unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}</Text>
                    <Text style={styles.inboxSummarySubtitle}>{notifications.length} notifications in your inbox</Text>
                </View>
                {unreadCount > 0 && <View style={styles.inboxSummaryCount}><Text style={styles.inboxSummaryCountText}>{unreadCount}</Text></View>}
            </View>

            {/* Filter Tabs */}
            <View style={styles.tabsWrapper}>
                <View style={styles.tabsContainer}>
                    {(['All', 'Alerts', 'Updates'] as const).map((tab) => (
                        <TouchableOpacity
                            key={tab}
                            style={[styles.tab, activeTab === tab && styles.activeTab]}
                            onPress={() => setActiveTab(tab)}
                        >
                            <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>{tab}</Text>
                            <View style={[styles.tabCount, activeTab === tab && styles.activeTabCount]}>
                                <Text style={[styles.tabCountText, activeTab === tab && styles.activeTabCountText]}>
                                    {tab === "All" ? notifications.length : notifications.filter((n) => tab === "Alerts" ? n.type === "alert" || n.type === "security" : n.type === "info" || n.type === "success" || n.type === "invite").length}
                                </Text>
                            </View>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            <ScrollView
                contentContainerStyle={styles.listContent}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={theme.colors.primary} />
                }
            >
                {groupedNotifications.length === 0 && !loading && (
                    <View style={styles.emptyContainer}>
                        <View style={styles.emptyIcon}><MaterialCommunityIcons name="bell-sleep-outline" size={30} color={theme.colors.primary} /></View>
                        <Text style={styles.emptyText}>{activeTab === "All" ? "No notifications yet" : `No ${activeTab.toLowerCase()} right now`}</Text>
                        <Text style={styles.emptyHint}>New activity and account updates will show up here.</Text>
                    </View>
                )}

                {(() => {
                    let bulkIndex = 0;
                    return groupedNotifications.map((group) => (
                        <View key={group.title} style={styles.groupContainer}>
                            <Text style={styles.groupHeader}>{group.title.toUpperCase()}</Text>
                            {group.data.map((item) => {
                                const currentIndex = bulkIndex++;
                                return (
                                    <NotificationRow
                                        key={item.id}
                                        item={item}
                                        theme={theme}
                                        styles={styles}
                                        bulkReadKey={bulkReadKey}
                                        bulkDeleteKey={bulkDeleteKey}
                                        bulkIndex={currentIndex}
                                        onPress={handleNotificationPress}
                                        onMarkRead={handleMarkAsRead}
                                        onDeleteRemote={handleDeleteNotificationRemote}
                                        onRemoveLocal={removeNotificationFromState}
                                    />
                                );
                            })}
                        </View>
                    ));
                })()}
            </ScrollView>

            {loading && !refreshing && (
                <View style={styles.loader}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                </View>
            )}
        </View>
    );
};

const createStyles = (theme: Theme) => StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.colors.background },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: 7 },
    headerActionButton: {
        width: 38,
        height: 38,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 13,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    inboxSummary: {
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 16,
        marginTop: 2,
        marginBottom: 12,
        padding: 13,
        borderRadius: 18,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    inboxSummaryIcon: {
        width: 42,
        height: 42,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 14,
        backgroundColor: `${theme.colors.primary}15`,
        marginRight: 11,
    },
    inboxSummaryCopy: { flex: 1 },
    inboxSummaryTitle: { color: theme.colors.text, fontSize: 14, fontWeight: '700' },
    inboxSummarySubtitle: { color: theme.colors.textSecondary, fontSize: 11, marginTop: 3 },
    inboxSummaryCount: {
        minWidth: 28,
        height: 28,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 7,
        borderRadius: 14,
        backgroundColor: theme.colors.primary,
    },
    inboxSummaryCountText: { color: theme.colors.onPrimary, fontSize: 12, fontWeight: '700' },
    tabsWrapper: { paddingHorizontal: 16, paddingBottom: 12 },
    tabsContainer: {
        flexDirection: 'row',
        padding: 4,
        gap: 4,
        borderRadius: 15,
        backgroundColor: theme.colors.backgroundSecondary,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingVertical: 9,
        borderRadius: 11,
    },
    activeTab: { backgroundColor: theme.colors.surface, ...theme.shadows.small },
    tabText: { color: theme.colors.textSecondary, fontSize: 12, fontWeight: '600' },
    activeTabText: { color: theme.colors.text, fontWeight: '700' },
    tabCount: {
        minWidth: 18,
        height: 18,
        paddingHorizontal: 5,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 9,
        backgroundColor: `${theme.colors.textSecondary}18`,
    },
    activeTabCount: { backgroundColor: `${theme.colors.primary}18` },
    tabCountText: { color: theme.colors.textSecondary, fontSize: 9, fontWeight: '700' },
    activeTabCountText: { color: theme.colors.primary },
    listContent: { paddingHorizontal: 16, paddingBottom: 48, flexGrow: 1 },
    groupContainer: { marginBottom: 15 },
    groupHeader: {
        color: theme.colors.textSecondary,
        fontSize: 11,
        fontWeight: '700',
        marginBottom: 8,
        marginLeft: 3,
        letterSpacing: 0.35,
    },
    itemWrapper: { marginBottom: 8 },
    swipeableContainer: { borderRadius: 17, overflow: 'hidden' },
    swipeAction: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        width: 108,
        height: '100%',
    },
    swipeActionRead: { backgroundColor: theme.colors.primary },
    swipeActionDelete: { backgroundColor: '#E5484D' },
    swipeActionText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
    readPulse: { ...StyleSheet.absoluteFill, backgroundColor: theme.colors.primary, borderRadius: 17 },
    notificationItem: {
        minHeight: 82,
        flexDirection: 'row',
        alignItems: 'flex-start',
        position: 'relative',
        padding: 13,
        backgroundColor: theme.colors.surface,
        borderRadius: 17,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    unreadItem: {
        backgroundColor: theme.isDark ? '#12233A' : '#F7FAFF',
        borderColor: `${theme.colors.primary}55`,
    },
    unreadDot: {
        position: 'absolute',
        top: 13,
        right: 13,
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: theme.colors.primary,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 11,
    },
    contentContainer: { flex: 1, minWidth: 0 },
    titleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4, paddingRight: 8 },
    title: { flex: 1, color: theme.colors.text, fontSize: 13, fontWeight: '700' },
    message: { color: theme.colors.textSecondary, fontSize: 12, lineHeight: 17 },
    time: { color: theme.colors.textTertiary, fontSize: 10, fontWeight: '500', marginLeft: 8 },
    contextButtons: { flexDirection: 'row', gap: 8, marginTop: 9 },
    smallButton: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
    denyButton: { backgroundColor: '#EF444415' },
    allowButton: { backgroundColor: theme.colors.backgroundSecondary },
    denyButtonText: { color: '#EF4444', fontSize: 11, fontWeight: '700' },
    allowButtonText: { color: theme.colors.text, fontSize: 11, fontWeight: '700' },
    payNowButton: {
        alignSelf: 'flex-start',
        marginTop: 9,
        paddingHorizontal: 13,
        paddingVertical: 7,
        borderRadius: 9,
        backgroundColor: theme.colors.primary,
    },
    payNowButtonText: { color: theme.colors.onPrimary, fontSize: 11, fontWeight: '700' },
    emptyContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30, paddingBottom: 80 },
    emptyIcon: {
        width: 64,
        height: 64,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 22,
        backgroundColor: `${theme.colors.primary}15`,
        marginBottom: 14,
    },
    emptyText: { color: theme.colors.text, fontSize: 16, fontWeight: '700', textAlign: 'center' },
    emptyHint: { color: theme.colors.textSecondary, fontSize: 12, textAlign: 'center', marginTop: 6, lineHeight: 18 },
    loader: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, justifyContent: 'center', alignItems: 'center' },
});
export default QSNotificationsScreen;
