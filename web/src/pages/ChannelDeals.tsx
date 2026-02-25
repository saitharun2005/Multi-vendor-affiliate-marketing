import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Users, Package, Loader2, UserPlus, UserMinus, Radio } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { channelService } from '../services/channelService';
import ProductCard from '../components/ProductCard';
import type { Channel, Deal } from '../types';

const ChannelDeals: React.FC = () => {
    const { channelId } = useParams<{ channelId: string }>();
    const { user } = useAuth();
    const [channel, setChannel] = useState<Channel | null>(null);
    const [deals, setDeals] = useState<Deal[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubscribing, setIsSubscribing] = useState(false);

    useEffect(() => {
        if (channelId) {
            loadChannelData();
        }
    }, [channelId, user]);

    const loadChannelData = async () => {
        if (!channelId) return;

        setIsLoading(true);
        try {
            const [channelData, channelDeals] = await Promise.all([
                channelService.getChannelById(channelId, user?.uid),
                channelService.getChannelDeals(channelId)
            ]);
            setChannel(channelData);
            setDeals(channelDeals);
        } catch (error) {
            console.error('Error loading channel data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubscribeToggle = async () => {
        if (!user || !channel) {
            alert('Please login to subscribe');
            return;
        }

        setIsSubscribing(true);
        try {
            if (channel.is_subscribed) {
                await channelService.unsubscribe(channel.id, user.uid);
            } else {
                await channelService.subscribe(channel.id, user.uid);
            }
            await loadChannelData();
        } catch (error: any) {
            console.error('Error toggling subscription:', error);
            alert(error.message || 'Failed to update subscription');
        } finally {
            setIsSubscribing(false);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
            </div>
        );
    }

    if (!channel) {
        return (
            <div className="text-center py-20">
                <Radio className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-400 mb-2">Channel not found</h3>
                <Link to="/channels" className="text-purple-400 hover:text-purple-300">
                    Back to Channels
                </Link>
            </div>
        );
    }

    return (
        <div className="min-h-screen pb-8 animate-fade-in text-gray-900">
            {/* Back Button */}
            <Link
                to="/channels"
                className="inline-flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors mb-4 text-sm font-medium"
            >
                <ArrowLeft className="w-4 h-4" />
                Back to Channels
            </Link>

            {/* Channel Header */}
            <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-bl-full -mr-16 -mt-16 opacity-50 pointer-events-none"></div>

                <div className="relative flex items-start justify-between">
                    <div className="flex items-start gap-5">
                        {/* Channel Avatar */}
                        <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-2xl shadow-md shadow-blue-500/20 flex-shrink-0">
                            {channel.name.charAt(0).toUpperCase()}
                        </div>

                        {/* Channel Info */}
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 mb-1">{channel.name}</h1>
                            {channel.creator_username && (
                                <p className="text-xs text-blue-600 font-medium mb-2 bg-blue-50 px-2 py-0.5 rounded w-fit">
                                    @{channel.creator_username}
                                </p>
                            )}
                            {channel.description && (
                                <p className="text-gray-500 mb-3 max-w-2xl text-sm leading-relaxed">{channel.description}</p>
                            )}

                            {/* Stats */}
                            <div className="flex items-center gap-4 text-xs font-medium">
                                <div className="flex items-center gap-1.5 text-gray-600 bg-gray-50 px-2 py-1 rounded border border-gray-100">
                                    <Users className="w-3.5 h-3.5 text-blue-500" />
                                    <span>{channel.subscriber_count.toLocaleString()} subscribers</span>
                                </div>
                                <div className="flex items-center gap-1.5 text-gray-600 bg-gray-50 px-2 py-1 rounded border border-gray-100">
                                    <Package className="w-3.5 h-3.5 text-indigo-500" />
                                    <span>{channel.deal_count} deals</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Subscribe Button */}
                    {user && (
                        <button
                            onClick={handleSubscribeToggle}
                            disabled={isSubscribing}
                            className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 text-sm shadow-sm active:scale-95 ${channel.is_subscribed
                                ? 'bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-200'
                                : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md'
                                } ${isSubscribing ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            {isSubscribing ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : channel.is_subscribed ? (
                                <>
                                    <UserMinus className="w-4 h-4" />
                                    Unsubscribe
                                </>
                            ) : (
                                <>
                                    <UserPlus className="w-4 h-4" />
                                    Subscribe
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Deals Section */}
            <div>
                <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Package className="w-5 h-5 text-blue-600" />
                    Channel Deals {deals.length > 0 && <span className="text-gray-400 font-normal text-sm">({deals.length})</span>}
                </h2>

                {deals.length === 0 ? (
                    <div className="text-center py-16 bg-white rounded-xl border border-gray-200 shadow-sm border-dashed">
                        <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <h3 className="text-base font-bold text-gray-900 mb-1">No deals yet</h3>
                        <p className="text-gray-500 text-sm">
                            This channel doesn't have any deals posted yet.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                        {deals.map((deal) => (
                            <ProductCard key={deal.id} product={deal} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChannelDeals;
