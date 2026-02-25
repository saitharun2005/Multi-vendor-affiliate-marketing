import { supabase } from '../lib/supabase';
import type { Channel, Deal } from '../types';
import { normalizeDeal } from '../utils/deals';

export const channelService = {
    /**
     * Fetch all channels with subscription status for current user
     */
    async getAllChannels(userId?: string): Promise<Channel[]> {
        const { data: channels, error } = await supabase
            .from('channels')
            .select('*')
            .eq('is_active', true)
            .order('subscriber_count', { ascending: false });

        if (error) throw error;

        // If user is logged in, check subscription status
        if (userId && channels) {
            const { data: subscriptions } = await supabase
                .from('channel_subscriptions')
                .select('channel_id')
                .eq('user_id', userId);

            const subscribedIds = new Set(subscriptions?.map(s => s.channel_id) || []);

            return channels.map((channel: any) => ({
                ...channel,
                is_subscribed: subscribedIds.has(channel.id)
            }));
        }

        return channels || [];
    },

    /**
     * Create a new channel
     */
    async createChannel(name: string, description: string, userId: string, username?: string, avatarUrl?: string): Promise<Channel> {
        const { data, error } = await supabase
            .from('channels')
            .insert({
                name,
                description,
                created_by: userId,
                creator_username: username,
                avatar_url: avatarUrl
            })
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    // ... (subscribe/unsubscribe/gets remain same) ...

    /**
     * Subscribe to a channel
     */
    async subscribe(channelId: string, userId: string): Promise<void> {
        const { error } = await supabase
            .from('channel_subscriptions')
            .insert({
                channel_id: channelId,
                user_id: userId
            });

        if (error) throw error;
    },

    /**
     * Unsubscribe from a channel
     */
    async unsubscribe(channelId: string, userId: string): Promise<void> {
        const { error } = await supabase
            .from('channel_subscriptions')
            .delete()
            .eq('channel_id', channelId)
            .eq('user_id', userId);

        if (error) throw error;
    },

    /**
   * Get user's subscribed channels
   */
    async getSubscribedChannels(userId: string): Promise<Channel[]> {
        const { data, error } = await supabase
            .from('channel_subscriptions')
            .select(`
        channels (*)
      `)
            .eq('user_id', userId);

        if (error) throw error;

        return data?.map((sub: any) => ({
            ...sub.channels,
            is_subscribed: true
        })) || [];
    },

    /**
     * Get user's created channels
     */
    async getUserChannels(userId: string): Promise<Channel[]> {
        const { data, error } = await supabase
            .from('channels')
            .select('*')
            .eq('created_by', userId)
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    },

    /**
   * Get channel by ID
   */
    async getChannelById(channelId: string, userId?: string): Promise<Channel> {
        const { data, error } = await supabase
            .from('channels')
            .select('*')
            .eq('id', channelId)
            .single();

        if (error) throw error;

        if (userId) {
            const { data: subscription } = await supabase
                .from('channel_subscriptions')
                .select('id')
                .eq('channel_id', channelId)
                .eq('user_id', userId)
                .single();

            return {
                ...data,
                is_subscribed: !!subscription
            };
        }

        return data;
    },

    /**
     * Get deals for a specific channel
     */
    async getChannelDeals(channelId: string): Promise<Deal[]> {
        const { data, error } = await supabase
            .from('deals')
            .select('*')
            .eq('channel_id', channelId)
            .order('created_at', { ascending: false });

        if (error) throw error;

        return (data || []).map((deal: Deal) => normalizeDeal(deal));
    },

    /**
     * Get all deals from user's subscribed channels
     */
    async getSubscribedChannelDeals(userId: string): Promise<Deal[]> {
        // First get user's subscribed channel IDs
        const { data: subscriptions, error: subError } = await supabase
            .from('channel_subscriptions')
            .select('channel_id')
            .eq('user_id', userId);

        if (subError) throw subError;
        if (!subscriptions || subscriptions.length === 0) return [];

        const channelIds = subscriptions.map(sub => sub.channel_id);

        // Get all deals from those channels (regardless of status)
        const { data: deals, error: dealsError } = await supabase
            .from('deals')
            .select('*')
            .in('channel_id', channelIds)
            .order('created_at', { ascending: false });

        if (dealsError) throw dealsError;
        if (!deals) return [];

        // Manually fetch channel names
        const { data: channels } = await supabase
            .from('channels')
            .select('id, name')
            .in('id', channelIds);

        const channelMap = new Map(channels?.map(ch => [ch.id, ch.name]) || []);

        return deals.map((deal: Deal) => ({
            ...normalizeDeal(deal),
            channel_name: deal.channel_id ? channelMap.get(deal.channel_id) : undefined
        }));
    },

    /**
     * Update channel
     */
    async updateChannel(channelId: string, name: string, description: string, avatarUrl?: string): Promise<Channel> {
        const { data, error } = await supabase
            .from('channels')
            .update({
                name,
                description,
                avatar_url: avatarUrl
            })
            .eq('id', channelId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Delete channel
     */
    async deleteChannel(channelId: string): Promise<void> {
        const { error } = await supabase
            .from('channels')
            .delete()
            .eq('id', channelId);

        if (error) throw error;
    }
};
