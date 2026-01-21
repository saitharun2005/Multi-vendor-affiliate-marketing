
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Deal, ProductData, Platform } from '../types';
import ProductCard from '../components/ProductCard';
import { Loader, AlertCircle, Ghost, ChevronRight } from 'lucide-react';

const VerifiedDeals: React.FC = () => {
    const navigate = useNavigate();
    const [deals, setDeals] = useState<Deal[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchDeals();
    }, []);

    const fetchDeals = async () => {
        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('deals')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            const typedDeals = (data || []).map(d => ({
                ...d,
                platform: (['amazon', 'flipkart', 'myntra', 'ajio', 'meesho'].includes(d.platform) ? d.platform : 'unknown') as Platform
            })) as Deal[];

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
            // Optimistic update
            setDeals(deals.filter(d => d.id !== id));
        } catch (err: any) {
            console.error('Error deleting deal:', err);
            alert('Failed to delete deal: ' + err.message);
        }
    };

    // Helper to convert Deal to ProductData for ProductPreview component
    const dealToProductData = (deal: Deal): ProductData => ({
        title: deal.title,
        image: deal.image_url,
        price: deal.price ? parseFloat(deal.price) : null,
        currency: 'INR',
        store: deal.platform,
        url: deal.profit_link || deal.original_link
    });

    const platformNames: Record<string, string> = {
        amazon: 'Amazon',
        flipkart: 'Flipkart',
        myntra: 'Myntra',
        ajio: 'Ajio',
        meesho: 'Meesho'
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="text-left space-y-2">
                <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                    Verified Deals
                    <span className="text-sm font-normal px-3 py-1 bg-green-500/10 text-green-400 rounded-full border border-green-500/20">
                        {deals.length} Active
                    </span>
                </h1>
            </div>

            {error ? (
                <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 text-center text-red-400 max-w-lg mx-auto">
                    <AlertCircle className="w-10 h-10 mx-auto mb-2" />
                    <p>{error}</p>
                    <button
                        onClick={fetchDeals}
                        className="mt-4 px-4 py-2 bg-red-500/20 rounded-lg hover:bg-red-500/30 transition-colors"
                    >
                        Retry
                    </button>
                </div>
            ) : loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-purple-400">
                    <Loader className="w-10 h-10 animate-spin mb-4" />
                    <p>Loading best deals...</p>
                </div>
            ) : deals.length === 0 ? (
                <div className="text-center py-20 text-gray-500 space-y-4">
                    <Ghost className="w-16 h-16 mx-auto opacity-50" />
                    <h3 className="text-xl font-semibold">No deals found yet</h3>
                    <p>Be the first to post a deal!</p>
                    <a href="/post" className="inline-block mt-4 px-6 py-3 bg-purple-600 rounded-xl text-white font-medium hover:bg-purple-700 transition">
                        Post a Deal
                    </a>
                </div>
            ) : (
                <div className="space-y-12 pb-12">
                    {(['amazon', 'flipkart', 'myntra', 'ajio', 'meesho'] as const).map((platform) => {
                        const allPlatformDeals = deals.filter(d => d.platform === platform);
                        if (allPlatformDeals.length === 0) return null;

                        // Show only last 3 deals on this page
                        const displayDeals = allPlatformDeals.slice(0, 3);

                        // Colors for decoration
                        const platformColors: Record<string, string> = {
                            amazon: 'from-orange-400 to-yellow-500',
                            flipkart: 'from-blue-400 to-blue-600',
                            myntra: 'from-pink-500 to-red-500',
                            ajio: 'from-gray-700 to-black',
                            meesho: 'from-pink-400 to-purple-500'
                        };

                        return (
                            <div key={platform} className="space-y-4">
                                <div className="flex items-center justify-between px-2">
                                    <div className="flex items-center gap-3">
                                        {/* Simplified Header: Just Text as requested */}
                                        <div className={`w-1 h-8 rounded-full bg-gradient-to-b ${platformColors[platform] || 'from-gray-500 to-white'}`}></div>
                                        <h2 className="text-2xl font-bold text-white tracking-wide">
                                            New {platformNames[platform]} Deals
                                        </h2>
                                    </div>

                                    <button
                                        onClick={() => navigate(`/deals/${platform}`)}
                                        className="flex items-center gap-1 text-sm font-semibold text-purple-400 hover:text-purple-300 transition-colors px-3 py-1.5 rounded-lg hover:bg-purple-500/10"
                                    >
                                        View All ({allPlatformDeals.length}) <ChevronRight size={16} />
                                    </button>
                                </div>

                                {/* Simple grid/flex row for 3 items. Using flex wrap or simple grid for 3 items max.
                                    User said "keep three in a row" previously. */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {displayDeals.map((deal) => (
                                        <div key={deal.id} className="h-full">
                                            <ProductCard
                                                product={dealToProductData(deal)}
                                                onDelete={() => handleDelete(deal.id)}
                                                onEdit={() => window.location.href = `/edit/${deal.id}`}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default VerifiedDeals;
