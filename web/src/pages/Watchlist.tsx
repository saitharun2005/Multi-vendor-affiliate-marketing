import { useState, useEffect } from 'react';
import { Heart, Bell, Trash2, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { watchlistService } from '../services/watchlistService';
import { useAuth } from '../contexts/AuthContext';
import type { WatchlistItem, PriceAlert } from '../types';

export const Watchlist = () => {
    const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
    const [alerts, setAlerts] = useState<PriceAlert[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'watchlist' | 'alerts'>('watchlist');

    // Get user ID from auth context
    const { user } = useAuth();
    const userId = user?.uid;

    useEffect(() => {
        if (!userId) {
            setLoading(false);
            return;
        }

        const fetchData = async () => {
            try {
                setLoading(true);
                const [watchlistData, alertsData] = await Promise.all([
                    watchlistService.getWatchlist(userId),
                    watchlistService.getPriceAlerts(userId, true)
                ]);

                setWatchlist(watchlistData.watchlist);
                setAlerts(alertsData.alerts);
            } catch (error) {
                console.error('Failed to fetch watchlist:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [userId]);

    const handleRemoveFromWatchlist = async (productId: string) => {
        if (!userId) return;

        try {
            await watchlistService.removeFromWatchlist(userId, productId);
            setWatchlist(prev => prev.filter(item => item.product_id !== productId));
        } catch (error) {
            console.error('Failed to remove from watchlist:', error);
            alert('Failed to remove from watchlist');
        }
    };

    const handleDeleteAlert = async (alertId: string) => {
        try {
            await watchlistService.deletePriceAlert(alertId);
            setAlerts(prev => prev.filter(alert => alert.id !== alertId));
        } catch (error) {
            console.error('Failed to delete alert:', error);
            alert('Failed to delete alert');
        }
    };

    if (!userId) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <Heart size={64} className="mx-auto text-gray-300 mb-4" />
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Login Required</h2>
                    <p className="text-gray-600">Please login to view your watchlist</p>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-600">Loading watchlist...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-16 pb-12">
            {/* Header */}
            <div className="border-b border-gray-200 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
                <div className="max-w-7xl mx-auto px-4 py-4">
                    <h1 className="text-2xl font-bold text-gray-900">My Watchlist</h1>
                    <p className="text-gray-500 mt-1 text-sm">Track your favorite products and get price alerts</p>

                    {/* Tabs */}
                    <div className="flex gap-6 mt-4">
                        <button
                            onClick={() => setActiveTab('watchlist')}
                            className={`py-2 px-1 border-b-2 font-medium transition-colors text-sm ${activeTab === 'watchlist'
                                ? 'border-blue-600 text-blue-600'
                                : 'border-transparent text-gray-500 hover:text-gray-900'
                                }`}
                        >
                            Watched Products ({watchlist.length})
                        </button>
                        <button
                            onClick={() => setActiveTab('alerts')}
                            className={`py-2 px-1 border-b-2 font-medium transition-colors text-sm ${activeTab === 'alerts'
                                ? 'border-blue-600 text-blue-600'
                                : 'border-transparent text-gray-500 hover:text-gray-900'
                                }`}
                        >
                            Price Alerts ({alerts.length})
                        </button>
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="max-w-7xl mx-auto px-4 py-6">
                {activeTab === 'watchlist' ? (
                    <WatchlistTab
                        watchlist={watchlist}
                        onRemove={handleRemoveFromWatchlist}
                    />
                ) : (
                    <AlertsTab
                        alerts={alerts}
                        onDelete={handleDeleteAlert}
                    />
                )}
            </div>
        </div>
    );
};

// Watchlist Tab Component
interface WatchlistTabProps {
    watchlist: WatchlistItem[];
    onRemove: (productId: string) => void;
}

const WatchlistTab = ({ watchlist, onRemove }: WatchlistTabProps) => {
    if (watchlist.length === 0) {
        return (
            <div className="text-center py-12">
                <Heart size={48} className="mx-auto text-gray-300 mb-3" />
                <h3 className="text-lg font-semibold text-gray-900 mb-1">No products in watchlist</h3>
                <p className="text-gray-500 text-sm">Start adding products to track their prices</p>
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {watchlist.map((item) => (
                <div key={item.id} className="group bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5 relative ring-1 ring-black/5">
                    {/* Make whole card clickable via overlay or wrapping content */}
                    {/* We'll wrap the top part (Image + Title) in a Link */}

                    <Link to={`/products/${item.product_id}`} className="block">
                        {/* Product Image */}
                        {item.product && (
                            <div className="h-40 bg-gray-50 flex items-center justify-center p-3 relative overflow-hidden border-b border-gray-100">
                                <img
                                    src={item.product.primary_image}
                                    alt={item.product.title}
                                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105 mix-blend-multiply"
                                />
                            </div>
                        )}

                        {/* Product Info */}
                        <div className="p-3 pb-0">
                            <h3 className="font-semibold text-gray-900 line-clamp-2 mb-1.5 leading-snug group-hover:text-blue-600 transition-colors text-sm" title={item.product?.title}>
                                {item.product?.title || 'Product'}
                            </h3>

                            {/* Price Info */}
                            <div className="mb-2">
                                {item.current_price ? (
                                    <div>
                                        <div className="text-lg font-bold text-gray-900">
                                            ₹{item.current_price.toLocaleString()}
                                        </div>
                                        {item.best_platform && (
                                            <div className="text-[10px] text-gray-500 mt-0.5 flex items-center gap-1">
                                                on <span className="capitalize font-bold text-blue-600">{item.best_platform}</span>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-gray-400 text-xs text-sm">Price unavailable</div>
                                )}
                            </div>
                        </div>
                    </Link>

                    {/* Actions - Keep buttons separate so they don't trigger navigation */}
                    <div className="p-3 pt-1 flex gap-2 mt-auto">
                        <Link
                            to={`/products/${item.product_id}`}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 bg-gray-900 text-white text-xs rounded-lg hover:bg-gray-800 font-semibold transition-colors shadow-sm"
                        >
                            <ExternalLink size={12} />
                            <span>View</span>
                        </Link>
                        <button
                            onClick={(e) => {
                                e.preventDefault();
                                onRemove(item.product_id);
                            }}
                            className="px-3 py-1.5 bg-white border border-gray-200 text-gray-500 rounded-lg hover:bg-red-50 hover:text-red-500 hover:border-red-100 transition-colors"
                        >
                            <Trash2 size={14} />
                        </button>
                    </div>

                    {/* Added Date */}
                    <div className="px-3 pb-3 mt-0 text-[10px] text-gray-400">
                        Added {new Date(item.added_at).toLocaleDateString()}
                    </div>
                </div>
            ))}
        </div>
    );
};

// Alerts Tab Component
interface AlertsTabProps {
    alerts: PriceAlert[];
    onDelete: (alertId: string) => void;
}

const AlertsTab = ({ alerts, onDelete }: AlertsTabProps) => {
    if (alerts.length === 0) {
        return (
            <div className="text-center py-12">
                <Bell size={48} className="mx-auto text-gray-400 mb-3" />
                <h3 className="text-lg font-semibold text-gray-900 mb-1">No price alerts</h3>
                <p className="text-gray-500 text-sm">Create alerts to get notified when prices drop</p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {alerts.map((alert) => (
                <div key={alert.id} className="bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-300 transition-all shadow-sm">
                    <div className="flex items-start justify-between">
                        <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 mb-1.5 text-sm">
                                {alert.product?.title || 'Product'}
                            </h3>

                            <div className="flex items-center gap-3 text-xs">
                                <div>
                                    <span className="text-gray-500">Target Price: </span>
                                    <span className="font-bold text-green-600">₹{alert.target_price.toLocaleString()}</span>
                                </div>

                                {alert.platform !== 'any' && (
                                    <div>
                                        <span className="text-gray-500">Platform: </span>
                                        <span className="font-medium capitalize text-blue-600">{alert.platform}</span>
                                    </div>
                                )}

                                <div className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${alert.is_active
                                    ? 'bg-green-50 text-green-700 border border-green-200'
                                    : 'bg-gray-100 text-gray-500 border border-gray-200'
                                    }`}>
                                    {alert.is_active ? 'Active' : 'Inactive'}
                                </div>
                            </div>

                            <div className="mt-1.5 text-[10px] text-gray-400">
                                Created {new Date(alert.created_at).toLocaleDateString()}
                            </div>
                        </div>

                        <button
                            onClick={() => onDelete(alert.id)}
                            className="ml-3 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
};
