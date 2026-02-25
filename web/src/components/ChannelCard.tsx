import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Package, UserPlus, UserMinus } from 'lucide-react';
import type { Channel } from '../types';

interface ChannelCardProps {
    channel: Channel;
    onSubscribe?: (channelId: string) => void;
    onUnsubscribe?: (channelId: string) => void;
    isLoading?: boolean;
}

const ChannelCard: React.FC<ChannelCardProps> = ({
    channel,
    onSubscribe,
    onUnsubscribe,
    isLoading = false
}) => {
    const handleSubscribeClick = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (channel.is_subscribed && onUnsubscribe) {
            onUnsubscribe(channel.id);
        } else if (!channel.is_subscribed && onSubscribe) {
            onSubscribe(channel.id);
        }
    };

    return (
        <Link
            to={`/channels/${channel.id}`}
            className="group block bg-white rounded-2xl border border-gray-200 hover:border-blue-300 transition-all duration-300 overflow-hidden hover:shadow-lg hover:shadow-blue-500/10 hover:-translate-y-1"
        >
            <div className="p-6">
                {/* Channel Header */}
                <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors line-clamp-1">
                            {channel.name}
                        </h3>
                        {channel.creator_username && (
                            <p className="text-xs text-gray-500 font-medium">
                                by @{channel.creator_username}
                            </p>
                        )}
                    </div>

                    {/* Avatar/Icon */}
                    <div className="w-12 h-12 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center text-gray-500 font-bold text-xl flex-shrink-0 ml-3 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                        {channel.name.charAt(0).toUpperCase()}
                    </div>
                </div>

                {/* Description */}
                {channel.description && (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2 leading-relaxed">
                        {channel.description}
                    </p>
                )}

                {/* Stats */}
                <div className="flex items-center gap-4 mb-5 text-xs font-semibold text-gray-500">
                    <div className="flex items-center gap-1.5 bg-gray-50 px-2 py-1 rounded-md border border-gray-100">
                        <Users className="w-3.5 h-3.5" />
                        <span>{channel.subscriber_count.toLocaleString()} subscribers</span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-gray-50 px-2 py-1 rounded-md border border-gray-100">
                        <Package className="w-3.5 h-3.5" />
                        <span>{channel.deal_count} deals</span>
                    </div>
                </div>

                {/* Subscribe Button */}
                {(onSubscribe || onUnsubscribe) && (
                    <button
                        onClick={handleSubscribeClick}
                        disabled={isLoading}
                        className={`w-full py-2.5 px-4 rounded-xl font-bold text-sm transition-all duration-300 flex items-center justify-center gap-2 ${channel.is_subscribed
                            ? 'bg-gray-100 text-gray-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 border border-transparent'
                            : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow-md'
                            } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        {isLoading ? (
                            <span>Loading...</span>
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
        </Link>
    );
};

export default ChannelCard;
