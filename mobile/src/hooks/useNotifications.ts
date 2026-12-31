import { useCallback, useState } from 'react';
import { mockDataClient } from '../lib/mockDataClient';

export interface Notification {
    id: string;
    userId: string;
    type: 'invite' | 'alert' | 'info' | 'success' | 'security';
    category?: 'all' | 'alerts' | 'updates';
    title: string;
    message: string;
    data?: any;
    isRead: boolean;
    createdAt: string;
}

export const useNotifications = () => {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const getNotifications = useCallback(async (userId: string) => {
        setLoading(true);
        setError(null);
        try {
            const { data: result, error } = await mockDataClient
                .from('notifications')
                .select('*')
                .eq('user_id', userId)
                .order('created_at', { ascending: false });

            if (error) throw error;

            return (result || []).map(n => ({
                id: n.id,
                userId: n.user_id,
                type: n.type as any,
                title: n.title,
                message: n.message,
                data: n.data,
                isRead: n.is_read,
                createdAt: n.created_at
            }));
        } catch (err: any) {
            setError(err.message);
            return [];
        } finally {
            setLoading(false);
        }
    }, []);

    const getUnreadCount = useCallback(async (userId: string) => {
        try {
            const { count } = await mockDataClient
                .from('notifications')
                .select('*', { count: 'exact', head: true })
                .eq('user_id', userId)
                .eq('is_read', false);

            return count || 0;
        } catch (err) {
            return 0;
        }
    }, []);

    const markAsRead = useCallback(async (notificationId: string) => {
        try {
            await mockDataClient
                .from('notifications')
                .update({ is_read: true })
                .eq('id', notificationId);
            return true;
        } catch (err: any) {
            return false;
        }
    }, []);

    const markAllAsRead = useCallback(async (userId: string) => {
        try {
            await mockDataClient
                .from('notifications')
                .update({ is_read: true })
                .eq('user_id', userId);
            return true;
        } catch (err: any) {
            return false;
        }
    }, []);

    const deleteNotification = useCallback(async (notificationId: string) => {
        try {
            await mockDataClient
                .from('notifications')
                .delete()
                .eq('id', notificationId);
            return true;
        } catch (err: any) {
            return false;
        }
    }, []);

    const clearAllNotifications = useCallback(async (userId: string) => {
        try {
            await mockDataClient
                .from('notifications')
                .delete()
                .eq('user_id', userId);
            return true;
        } catch (err: any) {
            return false;
        }
    }, []);

    return {
        getNotifications,
        getUnreadCount,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAllNotifications,
        loading,
        error
    };
};
