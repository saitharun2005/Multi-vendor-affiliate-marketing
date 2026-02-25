import React, { useState, useEffect, useMemo } from 'react';
import { Radio, Search, Loader2, Package, Bell, ChevronRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { channelService } from '../services/channelService';
import ChannelCard from '../components/ChannelCard';
import ProductCard from '../components/ProductCard';
import type { Channel, Deal } from '../types';

const Channels: React.FC = () => {
    const { user } = useAuth();
    const [allChannels, setAllChannels] = useState<Channel[]>([]);
    const [subscribedChannels, setSubscribedChannels] = useState<Channel[]>([]);
    const [deals, setDeals] = useState<Deal[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [loadingChannelId, setLoadingChannelId] = useState<string | null>(null);
    const [notificationsOpen, setNotificationsOpen] = useState(false);
    const [lastSeen, setLastSeen] = useState<number>(() => {
        const stored = localStorage.getItem('channels_last_seen');
        return stored ? Number(stored) : 0;
    });

    useEffect(() => {
        loadData();
    }, [user]);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const [fetchedChannels, userSubscribed] = await Promise.all([
                channelService.getAllChannels(user?.uid),
                user ? channelService.getSubscribedChannels(user.uid) : Promise.resolve([])
            ]);
            setAllChannels(fetchedChannels);
            setSubscribedChannels(userSubscribed);

            if (user) {
                const channelDeals = await channelService.getSubscribedChannelDeals(user.uid);
                setDeals(channelDeals);
            } else {
                setDeals([]);
            }
        } catch (error) {
            console.error('Error loading data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubscribe = async (channelId: string) => {
        if (!user) {
            alert('Please login to subscribe to channels');
            return;
        }

        setLoadingChannelId(channelId);
        try {
            await channelService.subscribe(channelId, user.uid);
            await loadData();
        } catch (error: any) {
            console.error('Error subscribing:', error);
            alert(error.message || 'Failed to subscribe');
        } finally {
            setLoadingChannelId(null);
        }
    };

    const handleUnsubscribe = async (channelId: string) => {
        if (!user) return;

        setLoadingChannelId(channelId);
        try {
            await channelService.unsubscribe(channelId, user.uid);
            await loadData();
        } catch (error: any) {
            console.error('Error unsubscribing:', error);
            alert(error.message || 'Failed to unsubscribe');
        } finally {
            setLoadingChannelId(null);
        }
    };

    const filteredChannels = allChannels.filter((channel: Channel) =>
        channel.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        channel.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const notificationItems = useMemo(() => {
        return deals.slice(0, 8).map((deal) => ({
            ...deal,
            isNew: new Date(deal.created_at).getTime() > lastSeen
        }));
    }, [deals, lastSeen]);

    const newNotificationsCount = useMemo(() => {
        if (!user) return 0;
        return deals.filter((deal) => new Date(deal.created_at).getTime() > lastSeen).length;
    }, [deals, lastSeen, user]);

    const markNotificationsRead = () => {
        const now = Date.now();
        setLastSeen(now);
        localStorage.setItem('channels_last_seen', String(now));
    };

    const formatRelativeTime = (dateString: string) => {
        const timestamp = new Date(dateString).getTime();
        const diffMinutes = Math.floor((Date.now() - timestamp) / 60000);
        if (diffMinutes < 1) return 'Just now';
        if (diffMinutes < 60) return `${diffMinutes}m ago`;
        const diffHours = Math.floor(diffMinutes / 60);
        if (diffHours < 24) return `${diffHours}h ago`;
        const diffDays = Math.floor(diffHours / 24);
        return `${diffDays}d ago`;
    };

    return (
        <div className="min-h-screen pb-8 animate-fade-in">
            <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-6">
                {/* Left Sidebar - Subscriptions */}
                <aside className="space-y-4">
                    <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                                <Radio className="w-4 h-4 text-blue-600" />
                                Subscriptions
                            </h2>
                            <span className="text-xs font-semibold text-gray-400">
                                {subscribedChannels.length}
                            </span>
                        </div>
                        {!user && (
                            <div className="text-xs text-gray-500 bg-gray-50 border border-gray-100 rounded-lg p-3">
                                Login to manage subscriptions.
                            </div>
                        )}

                        {user && subscribedChannels.length === 0 && (
                            <div className="text-xs text-gray-500 bg-gray-50 border border-dashed border-gray-200 rounded-lg p-3">
                                No subscriptions yet.
                            </div>
                        )}

                        <div className="space-y-1">
                            {subscribedChannels.map((channel) => (
                                <div key={channel.id} className="flex items-center gap-2 px-1.5 py-1.5 rounded-lg hover:bg-gray-50 transition-colors">
                                    <div className="w-8 h-8 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-[11px] font-bold text-gray-500">
                                        {channel.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs font-semibold text-gray-900 truncate leading-tight">
                                            {channel.name}
                                        </p>
                                        <p className="text-[10px] text-gray-500 truncate">
                                            {channel.deal_count} deals
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </aside>

                {/* Main Feed */}
                <main className="space-y-6 relative">
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center shadow-md shadow-blue-500/20">
                                    <Radio className="w-5 h-5 text-white" />
                                </div>
                                <div className="flex items-center gap-3">
                                    <h1 className="text-2xl font-bold text-gray-900">Channels</h1>
                                    <div className="relative w-full sm:w-64 md:w-72">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search channels..."
                                            className="w-full bg-white border border-gray-200 rounded-full pl-10 pr-3 py-2 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 sm:ml-auto">
                                <span className="text-xs font-semibold text-gray-500">
                                    {deals.length} deals
                                </span>
                                {user && (
                                    <button
                                        onClick={() => setNotificationsOpen((prev) => !prev)}
                                        className="relative w-10 h-10 rounded-full border border-gray-200 bg-white shadow-sm hover:bg-gray-50 transition-colors flex items-center justify-center"
                                        aria-label="Toggle notifications"
                                    >
                                        <Bell className="w-4 h-4 text-gray-600" />
                                        {newNotificationsCount > 0 && (
                                            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center">
                                                {newNotificationsCount}
                                            </span>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {searchQuery.trim() && (
                        <section className="space-y-2">
                            <div className="flex items-center justify-between">
                                <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                                    Search Results
                                </h2>
                                <span className="text-[11px] text-gray-400">
                                    {filteredChannels.length} channels
                                </span>
                            </div>
                            {filteredChannels.length === 0 ? (
                                <p className="text-xs text-gray-500">No channels found for your search.</p>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {filteredChannels.map((channel: Channel) => (
                                        <ChannelCard
                                            key={channel.id}
                                            channel={channel}
                                            onSubscribe={handleSubscribe}
                                            onUnsubscribe={handleUnsubscribe}
                                            isLoading={loadingChannelId === channel.id}
                                        />
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {!searchQuery.trim() && (
                        <section className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                                    Browse all channels
                                </h2>
                                <span className="text-[11px] text-gray-400">
                                    {allChannels.length} channels
                                </span>
                            </div>
                            {allChannels.length === 0 && !isLoading ? (
                                <p className="text-xs text-gray-500">No channels available yet.</p>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {allChannels.slice(0, 12).map((channel: Channel) => (
                                        <ChannelCard
                                            key={channel.id}
                                            channel={channel}
                                            onSubscribe={handleSubscribe}
                                            onUnsubscribe={handleUnsubscribe}
                                            isLoading={loadingChannelId === channel.id}
                                        />
                                    ))}
                                </div>
                            )}
                            {allChannels.length > 12 && (
                                <p className="text-xs text-gray-500">Use search above to find more channels.</p>
                            )}
                        </section>
                    )}

                    <section className="space-y-4">

                        {!user && (
                            <div className="text-center py-10 bg-white rounded-xl border border-gray-200 shadow-sm border-dashed">
                                <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                                <h3 className="text-sm font-bold text-gray-900 mb-1">Login to see your feed</h3>
                                <p className="text-gray-500 text-xs">
                                    Subscribe to channels to see their latest deals here.
                                </p>
                            </div>
                        )}

                        {user && isLoading ? (
                            <div className="flex items-center justify-center py-10">
                                <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
                            </div>
                        ) : user && deals.length === 0 ? (
                            <div className="text-center py-10 bg-white rounded-xl border border-gray-200 shadow-sm border-dashed">
                                <Package className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                                <h3 className="text-sm font-bold text-gray-900 mb-1">No deals yet</h3>
                                <p className="text-gray-500 text-xs">
                                    Subscribe to channels to see their deals here.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                {deals.map((deal) => (
                                    <ProductCard key={deal.id} product={deal} />
                                ))}
                            </div>
                        )}
                    </section>

                    {user && notificationsOpen && (
                        <div className="absolute right-0 top-12 w-full sm:w-80 lg:w-96 bg-white/95 backdrop-blur-xl border border-gray-200 rounded-2xl shadow-2xl p-4 z-20">
                            <div className="flex items-center justify-between mb-3">
                                <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                                    <Bell className="w-4 h-4 text-blue-600" />
                                    Notifications
                                </h2>
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={markNotificationsRead}
                                        className="text-[10px] font-semibold text-gray-500 hover:text-gray-800"
                                    >
                                        Mark all read
                                    </button>
                                    <button
                                        onClick={() => setNotificationsOpen(false)}
                                        className="text-[10px] font-semibold text-gray-500 hover:text-gray-800 border border-gray-200 rounded-full px-2 py-0.5"
                                    >
                                        Close
                                    </button>
                                </div>
                            </div>
                            <p className="text-[11px] text-gray-500 mb-3">
                                Recent deals from subscribed channels.
                            </p>

                            {notificationItems.length === 0 ? (
                                <div className="text-xs text-gray-500 bg-gray-50 border border-dashed border-gray-200 rounded-lg p-3">
                                    No new activity yet.
                                </div>
                            ) : (
                                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                                    {notificationItems.map((deal) => (
                                        <div key={deal.id} className="flex items-start gap-3 pb-3 border-b border-gray-100 last:border-b-0 last:pb-0">
                                            <div className="w-12 h-12 rounded-lg bg-gray-100 border border-gray-200 overflow-hidden flex-shrink-0">
                                                <img
                                                    src={deal.image_url}
                                                    alt={deal.title}
                                                    className="w-full h-full object-contain"
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-semibold text-gray-900 line-clamp-2">
                                                    {deal.title}
                                                </p>
                                                <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-1">
                                                    <span className="font-semibold text-blue-600">
                                                        {deal.channel_name || 'Channel'}
                                                    </span>
                                                    <span>{formatRelativeTime(deal.created_at)}</span>
                                                    {deal.isNew && (
                                                        <span className="px-1.5 py-0.5 bg-blue-100 text-blue-600 rounded-full font-bold uppercase text-[9px]">
                                                            New
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0" />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </main>
            </div>

        </div>
    );
};

export default Channels;
