
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Deal } from '../types';
import { PLATFORM_NAMES } from '../utils/platforms';
import { dealToProductData, normalizeDeal } from '../utils/deals';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../contexts/AuthContext';
import { Loader, AlertCircle, Ghost, ArrowLeft } from 'lucide-react';

const PlatformDeals: React.FC = () => {
    const { platform } = useParams<{ platform: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [deals, setDeals] = useState<Deal[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (platform) {
            fetchDeals(platform);
        }
    }, [platform]);

    const fetchDeals = async (platformName: string) => {
        try {
            setLoading(true);
            const normalizedPlatform = platformName.toLowerCase();
            const { data, error } = await supabase
                .from('deals')
                .select('*')
                .eq('platform', normalizedPlatform) // Filter by platform
                .order('created_at', { ascending: false });

            if (error) throw error;

            const typedDeals = (data || []).map((d: Deal) => normalizeDeal(d));

            setDeals(typedDeals);
        } catch (err: any) {
            console.error('Error fetching deals:', err);
            setError('Failed to load deals. Please try again later.');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this deal?')) return;

        try {
            const { error } = await supabase.from('deals').delete().eq('id', id);
            if (error) throw error;
            setDeals(deals.filter(d => d.id !== id));
        } catch (err: any) {
            console.error('Error deleting deal:', err);
            alert('Failed to delete deal: ' + err.message);
        }
    };

    const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    const normalizedPlatform = platform ? platform.toLowerCase() : '';
    const platformLabel = normalizedPlatform && PLATFORM_NAMES[normalizedPlatform as keyof typeof PLATFORM_NAMES]
        ? PLATFORM_NAMES[normalizedPlatform as keyof typeof PLATFORM_NAMES]
        : platform
            ? capitalize(platform)
            : 'Platform';

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-3">
                <button
                    onClick={() => navigate(-1)}
                    className="p-1.5 rounded-lg bg-white border border-gray-200 hover:bg-gray-50 text-gray-600 transition-colors shadow-sm"
                >
                    <ArrowLeft size={18} />
                </button>
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                        {platformLabel} Deals
                        <span className="text-xs font-normal px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full border border-blue-100">
                            {deals.length} Active
                        </span>
                    </h1>
                </div>
            </div>

            {error ? (
                <div className="bg-red-50 border border-red-100 rounded-xl p-6 text-center text-red-600 max-w-lg mx-auto">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 text-red-500" />
                    <p className="text-sm font-medium">{error}</p>
                    <button
                        onClick={() => platform && fetchDeals(platform)}
                        className="mt-3 px-3 py-1.5 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors text-sm"
                    >
                        Retry
                    </button>
                </div>
            ) : loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-blue-500">
                    <Loader className="w-8 h-8 animate-spin mb-3" />
                    <p className="text-sm font-medium">Loading deals...</p>
                </div>
            ) : deals.length === 0 ? (
                <div className="text-center py-20 text-gray-400 space-y-4">
                    <Ghost className="w-12 h-12 mx-auto opacity-50" />
                    <h3 className="text-lg font-semibold text-gray-900">No deals found for {platform}</h3>
                    <button onClick={() => navigate('/verified')} className="text-blue-600 hover:text-blue-700 text-sm font-medium">
                        Go back
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    {deals.map((deal) => (
                        <div key={deal.id} className="h-full">
                            <ProductCard
                                product={dealToProductData(deal)}
                                onDelete={user?.uid === deal.posted_by ? () => handleDelete(deal.id) : undefined}
                                onEdit={user?.uid === deal.posted_by ? () => window.location.href = `/edit/${deal.id}` : undefined}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default PlatformDeals;
