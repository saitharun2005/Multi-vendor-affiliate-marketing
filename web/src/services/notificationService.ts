import { supabase } from '../lib/supabase';
import type { UserNotification } from '../types';

export const notificationService = {
    /**
     * List notifications for a user (newest first)
     */
    async list(userId: string, options?: { limit?: number; unreadOnly?: boolean }): Promise<UserNotification[]> {
        let query = supabase
            .from('user_notifications')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false });

        if (options?.unreadOnly) {
            query = query.is('read_at', null);
        }
        if (options?.limit) {
            query = query.limit(options.limit);
        }

        const { data, error } = await query;
        if (error) throw error;
        return (data || []) as UserNotification[];
    },

    /**
     * Mark a single notification as read
     */
    async markRead(notificationId: string, userId: string): Promise<void> {
        const { error } = await supabase
            .from('user_notifications')
            .update({ read_at: new Date().toISOString() })
            .eq('id', notificationId)
            .eq('user_id', userId);
        if (error) throw error;
    },

    /**
     * Mark all notifications as read for a user
     */
    async markAllRead(userId: string): Promise<void> {
        const { error } = await supabase
            .from('user_notifications')
            .update({ read_at: new Date().toISOString() })
            .eq('user_id', userId)
            .is('read_at', null);
        if (error) throw error;
    },

    /**
     * Get unread count
     */
    async getUnreadCount(userId: string): Promise<number> {
        const { count, error } = await supabase
            .from('user_notifications')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', userId)
            .is('read_at', null);
        if (error) throw error;
        return count ?? 0;
    }
};
