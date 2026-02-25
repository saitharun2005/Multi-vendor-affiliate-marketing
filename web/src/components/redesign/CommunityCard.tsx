import React, { useState } from 'react';
import { ThumbsUp, ThumbsDown, MessageSquare, ShieldCheck, User as UserIcon } from 'lucide-react';
import type { Deal } from '../../types';

interface CommunityCardProps {
    deal: Deal;
}

export const CommunityCard: React.FC<CommunityCardProps> = ({ deal }) => {
    const [votes, setVotes] = React.useState(Number(deal.likes_count) || 0);
    const [voted, setVoted] = React.useState<'up' | 'down' | null>(null);

    const handleVote = (type: 'up' | 'down') => {
        if (voted === type) {
            setVotes(prev => type === 'up' ? prev - 1 : prev + 1);
            setVoted(null);
        } else {
            setVotes(prev => {
                if (voted === null) return type === 'up' ? prev + 1 : prev - 1;
                return type === 'up' ? prev + 2 : prev - 2;
            });
            setVoted(type);
        }
        // Haptic feedback simulation
        if (window.navigator.vibrate) window.navigator.vibrate(10);
    };

    return (
        <div className="w-full glass-v2 border border-white/40 rounded-3xl p-6 shadow-lg group">
            {/* Header: User Info */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 p-0.5">
                        <div className="w-full h-full rounded-full bg-white flex items-center justify-center overflow-hidden">
                            <UserIcon className="w-6 h-6 text-indigo-500" />
                        </div>
                    </div>
                    <div>
                        <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-gray-900">{deal.username || 'SmartShopper'}</span>
                            <div className="px-1.5 py-0.5 rounded bg-blue-50 text-[10px] font-black text-blue-600 uppercase tracking-tighter shadow-sm">
                                Pro
                            </div>
                        </div>
                        <p className="text-[10px] text-gray-400 font-medium">Top Contributor • 2m ago</p>
                    </div>
                </div>
                <div className="flex flex-col items-center">
                    <button
                        onClick={() => handleVote('up')}
                        className={`p-2 rounded-full transition-all ${voted === 'up' ? 'bg-primary text-white' : 'text-gray-400 hover:bg-gray-100'}`}
                    >
                        <ThumbsUp className="w-4 h-4" />
                    </button>
                    <span className={`text-xs font-black ${voted === 'up' ? 'text-primary' : voted === 'down' ? 'text-red-500' : 'text-gray-900'}`}>{votes}</span>
                    <button
                        onClick={() => handleVote('down')}
                        className={`p-2 rounded-full transition-all ${voted === 'down' ? 'bg-red-500 text-white' : 'text-gray-400 hover:bg-gray-100'}`}
                    >
                        <ThumbsDown className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex gap-4 mb-4">
                <div className="w-24 h-24 rounded-2xl bg-gray-50 p-2 flex-shrink-0 border border-gray-100 group-hover:shadow-md transition-shadow">
                    <img src={deal.image_url} alt={deal.title} className="w-full h-full object-contain mix-blend-multiply" />
                </div>
                <div className="flex-1 min-w-0 py-1">
                    <h4 className="text-base font-bold text-gray-900 leading-tight mb-2 line-clamp-2">
                        {deal.title}
                    </h4>
                    <div className="flex items-baseline gap-2">
                        <span className="text-xl font-black text-primary">₹{deal.price}</span>
                        <span className="text-xs text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded-full ring-1 ring-green-500/20">
                            verified
                        </span>
                    </div>
                </div>
            </div>

            {/* Social Proof & Trust */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                <div className="flex items-center gap-1 text-xs text-blue-600 font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Trusted by 42 hunters
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-50 text-gray-500 group-hover:bg-primary/5 group-hover:text-primary transition-colors cursor-pointer">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span className="text-xs font-bold">12</span>
                </div>
            </div>
        </div>
    );
};
