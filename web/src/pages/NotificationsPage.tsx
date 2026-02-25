import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Package, Tag, MessageSquare, ChevronRight, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { notificationService } from '../services/notificationService';
import type { UserNotification } from '../types';

const NotificationsPage: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState<UserNotification[]>([]);
    const [loading, setLoading] = useState(true);
    const [markingAll, setMarkingAll] = useState(false);

    useEffect(() => {
        if (user) {
            notificationService.list(user.uid).then(setNotifications).catch(console.error).finally(() => setLoading(false));
        } else {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        if (!user) {
            navigate('/login');
        }
    }, [user, navigate]);

    const handleMarkAllRead = async () => {
        if (!user) return;
        setMarkingAll(true);
        try {
            await notificationService.markAllRead(user.uid);
            setNotifications((prev) => prev.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() })));
        } catch (e) {
            console.error(e);
        } finally {
            setMarkingAll(false);
        }
    };

    const getNotificationLink = (n: UserNotification): string => {
        const d = n.data as { deal_id?: string; channel_id?: string } | undefined;
        if (n.type === 'channel_deal' && d?.deal_id) return `/deal/${d.deal_id}`;
        if (n.type === 'channel_deal' && d?.channel_id) return `/channels/${d.channel_id}`;
        return '/channels';
    };

    const iconByType = (type: UserNotification['type']) => {
        switch (type) {
            case 'channel_deal': return <Package className="w-4 h-4 text-blue-600" />;
            case 'price_alert': return <Tag className="w-4 h-4 text-amber-600" />;
            case 'promo': return <MessageSquare className="w-4 h-4 text-green-600" />;
            default: return <Bell className="w-4 h-4 text-gray-500" />;
        }
    };

    if (!user) return null;

    return (
        <div className="min-h-screen pb-8 animate-fade-in max-w-3xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Bell className="w-6 h-6 text-indigo-600" />
                    Notifications
                </h1>
                {notifications.some((n) => !n.read_at) && (
                    <button
                        onClick={handleMarkAllRead}
                        disabled={markingAll}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1 disabled:opacity-50"
                    >
                        {markingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCheck className="w-4 h-4" />}
                        Mark all read
                    </button>
                )}
            </div>

            {loading ? (
                <div className="flex justify-center py-12">
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                </div>
            ) : notifications.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
                    <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <h2 className="text-lg font-semibold text-gray-900 mb-1">No notifications yet</h2>
                    <p className="text-gray-500 text-sm">When you subscribe to channels, new deal alerts will show here.</p>
                    <Link to="/channels" className="inline-block mt-4 text-indigo-600 font-medium text-sm hover:underline">
                        Browse channels →
                    </Link>
                </div>
            ) : (
                <ul className="space-y-2">
                    {notifications.map((n) => (
                        <li key={n.id}>
                            <Link
                                to={getNotificationLink(n)}
                                className={`flex items-start gap-3 p-4 rounded-xl border transition-colors ${
                                    n.read_at ? 'bg-white border-gray-200 hover:border-gray-300' : 'bg-indigo-50/50 border-indigo-100'
                                }`}
                            >
                                <div className="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center flex-shrink-0">
                                    {iconByType(n.type)}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm font-semibold text-gray-900">{n.title}</p>
                                    {n.body && <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">{n.body}</p>}
                                    <p className="text-[11px] text-gray-400 mt-1">
                                        {new Date(n.created_at).toLocaleDateString(undefined, {
                                            month: 'short',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })}
                                    </p>
                                </div>
                                <ChevronRight className="w-4 h-4 text-gray-300 flex-shrink-0 mt-1" />
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default NotificationsPage;
