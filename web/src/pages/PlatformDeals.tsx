
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Deal, ProductData, Platform } from '../types';
import ProductCard from '../components/ProductCard';
import { Loader, AlertCircle, Ghost, ArrowLeft } from 'lucide-react';

const PlatformDeals: React.FC = () => {
    const { platform } = useParams<{ platform: string }>();
    const navigate = useNavigate();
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
            const { data, error } = await supabase
                .from('deals')
                .select('*')
                .eq('platform', platformName) // Filter by platform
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
            setDeals(deals.filter(d => d.id !== id));
        } catch (err: any) {
            console.error('Error deleting deal:', err);
            alert('Failed to delete deal: ' + err.message);
        }
    };

    const dealToProductData = (deal: Deal): ProductData => ({
        title: deal.title,
        image: deal.image_url,
        price: deal.price ? parseFloat(deal.price) : null,
        currency: 'INR',
        store: deal.platform,
        url: deal.profit_link || deal.original_link
    });

    const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header */}
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate(-1)}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-white transition-colors"
                >
                    <ArrowLeft size={24} />
                </button>
                <div>
                    <h1 className="text-3xl font-bold text-white flex items-center gap-3">
                        {platform ? capitalize(platform) : 'Platform'} Deals
                        <span className="text-sm font-normal px-3 py-1 bg-purple-500/10 text-purple-400 rounded-full border border-purple-500/20">
                            {deals.length} Active
                        </span>
                    </h1>
                </div>
            </div>

            {error ? (
                <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 text-center text-red-400 max-w-lg mx-auto">
                    <AlertCircle className="w-10 h-10 mx-auto mb-2" />
                    <p>{error}</p>
                    <button
                        onClick={() => platform && fetchDeals(platform)}
                        className="mt-4 px-4 py-2 bg-red-500/20 rounded-lg hover:bg-red-500/30 transition-colors"
                    >
                        Retry
                    </button>
                </div>
            ) : loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-purple-400">
                    <Loader className="w-10 h-10 animate-spin mb-4" />
                    <p>Loading deals...</p>
                </div>
            ) : deals.length === 0 ? (
                <div className="text-center py-20 text-gray-500 space-y-4">
                    <Ghost className="w-16 h-16 mx-auto opacity-50" />
                    <h3 className="text-xl font-semibold">No deals found for {platform}</h3>
                    <button onClick={() => navigate('/verified')} className="text-purple-400 hover:text-purple-300">
                        Go back
                    </button>
                </div>
            ) : (
                // Full Grid Layout for "View All" page
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {deals.map((deal) => (
                        <div key={deal.id} className="h-full">
                            <ProductCard
                                product={dealToProductData(deal)}
                                onDelete={() => handleDelete(deal.id)}
                                onEdit={() => window.location.href = `/edit/${deal.id}`}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default PlatformDeals;
