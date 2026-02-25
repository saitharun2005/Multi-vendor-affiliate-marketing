import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Deal, Platform } from '../types';
import { normalizeDeal } from '../utils/deals';
import { PLATFORM_ORDER, PLATFORM_NAMES } from '../utils/platforms';
import ProductCard from '../components/ProductCard';
import { AlertCircle, Ghost } from 'lucide-react';
import { motion } from 'framer-motion';

const VerifiedDeals: React.FC = () => {
    const navigate = useNavigate();
    const [deals, setDeals] = useState<Deal[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedPlatform, setSelectedPlatform] = useState<Platform | 'all'>('all');
    const [selectedCategory, setSelectedCategory] = useState<'all' | 'mobiles' | 'laptops' | 'tvs' | 'fashion' | 'other'>('all');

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

            const typedDeals = (data || []).map((d: any) => normalizeDeal(d));
            setDeals(typedDeals);
        } catch (err: any) {
            console.error('Error fetching deals:', err);
            setError('Failed to load deals. Please try again later.');
        } finally {
            setLoading(false);
        }
    };

    const getDealCategory = (deal: Deal): 'mobiles' | 'laptops' | 'tvs' | 'fashion' | 'other' => {
        const text = `${deal.title} ${deal.description || ''}`.toLowerCase();
        if (/(iphone|smart ?phone|android|galaxy|redmi|realme|oneplus|pixel|narzo|note \d|5g phone)/i.test(text)) {
            return 'mobiles';
        }
        if (/(laptop|notebook|macbook|ideapad|vivobook|rog|inspiron)/i.test(text)) {
            return 'laptops';
        }
        if (/(smart ?tv|oled tv|qled|led tv|4k tv|television)/i.test(text)) {
            return 'tvs';
        }
        if (/(tshirt|t-shirt|shirt|jeans|dress|kurta|saree|hoodie|sneakers|sandals)/i.test(text)) {
            return 'fashion';
        }
        return 'other';
    };

    const filteredDeals = useMemo(() => {
        return deals.filter((deal) => {
            if (selectedPlatform !== 'all' && deal.platform !== selectedPlatform) return false;
            if (selectedCategory === 'all') return true;
            return getDealCategory(deal) === selectedCategory;
        });
    }, [deals, selectedPlatform, selectedCategory]);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12"
        >
            <div className="space-y-8 mb-12">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="space-y-3">
                        <div className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 text-[10px] font-black uppercase tracking-wider mb-2">
                            Verified Marketplace
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tighter leading-none uppercase">
                            All <span className="text-indigo-600">Deals</span>
                        </h1>
                        <p className="text-slate-500 font-medium text-lg">Browse our complete collection of verified price drops across all platforms.</p>
                    </div>
                    <div className="hidden md:block px-6 py-3 rounded-2xl bg-white border border-gray-100 shadow-sm">
                        <span className="text-2xl font-black text-indigo-600">{filteredDeals.length}</span>
                        <span className="ml-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                            {selectedPlatform === 'all' ? 'Live Drops' : `${PLATFORM_NAMES[selectedPlatform as keyof typeof PLATFORM_NAMES] || selectedPlatform} Drops`}
                        </span>
                    </div>
                </div>

                {/* Platform Filter Bar */}
                <div className="flex gap-2 overflow-x-auto pb-3 scrollbar-none -mx-4 md:-mx-6 px-4 md:px-6">
                    <button
                        onClick={() => setSelectedPlatform('all')}
                        className={`flex-shrink-0 px-6 py-2.5 rounded-full text-xs font-bold transition-all ${selectedPlatform === 'all'
                            ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                            : 'bg-white border border-gray-100 text-slate-600 hover:border-indigo-200'
                            }`}
                    >
                        All Deals
                    </button>
                    {PLATFORM_ORDER.map((platform) => (
                        <button
                            key={platform}
                            onClick={() => setSelectedPlatform(platform as Platform)}
                            className={`flex-shrink-0 px-6 py-2.5 rounded-full text-xs font-bold transition-all ${selectedPlatform === platform
                                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200'
                                : 'bg-white border border-gray-100 text-slate-600 hover:border-indigo-200'
                                }`}
                        >
                            {PLATFORM_NAMES[platform as keyof typeof PLATFORM_NAMES]}
                        </button>
                    ))}
                </div>

                {/* Category Filter Bar (client-side based on deal title) */}
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none -mx-4 md:-mx-6 px-4 md:px-6">
                    {[
                        { id: 'all', label: 'All categories' },
                        { id: 'mobiles', label: 'Mobiles' },
                        { id: 'laptops', label: 'Laptops' },
                        { id: 'tvs', label: 'TVs' },
                        { id: 'fashion', label: 'Fashion' },
                    ].map((cat) => (
                        <button
                            key={cat.id}
                            onClick={() => setSelectedCategory(cat.id as any)}
                            className={`flex-shrink-0 px-4 py-2 rounded-full text-[11px] font-medium transition-all ${
                                selectedCategory === cat.id
                                    ? 'bg-gray-900 text-white shadow-md'
                                    : 'bg-white border border-gray-100 text-slate-600 hover:border-gray-200'
                            }`}
                        >
                            {cat.label}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {[...Array(8)].map((_, i) => (
                        <ProductCard key={`skeleton-${i}`} product={{} as any} isLoading={true} />
                    ))}
                </div>
            ) : error ? (
                <div className="text-center py-20 bg-rose-50 rounded-[3rem] border border-rose-100 p-12 max-w-2xl mx-auto shadow-2xl shadow-rose-900/5">
                    <AlertCircle className="w-16 h-16 mx-auto mb-6 text-rose-500 opacity-30" />
                    <h3 className="text-xl font-black text-rose-900 mb-2 uppercase">Connection Failed</h3>
                    <p className="text-rose-700 font-medium mb-8">{error}</p>
                    <button
                        onClick={fetchDeals}
                        className="px-10 py-4 bg-rose-600 text-white rounded-2xl font-black hover:bg-rose-700 transition-all shadow-xl active:scale-95 text-xs tracking-widest uppercase"
                    >
                        Retry Connection
                    </button>
                </div>
            ) : filteredDeals.length === 0 ? (
                <div className="text-center py-40 space-y-6">
                    <Ghost className="w-20 h-20 mx-auto opacity-10 text-gray-400" />
                    <h3 className="text-2xl font-black text-slate-900 uppercase">
                        {selectedPlatform === 'all' ? 'The Feed is Empty' : `No ${PLATFORM_NAMES[selectedPlatform as keyof typeof PLATFORM_NAMES]} Drops`}
                    </h3>
                    <p className="text-gray-500 font-medium max-w-xs mx-auto">Be the first to hunt down a deal and share it with the community!</p>
                    <button
                        onClick={() => navigate('/post')}
                        className="inline-block px-10 py-4 bg-slate-900 rounded-2xl text-white font-black hover:bg-indigo-600 transition-all shadow-2xl active:scale-95 text-xs tracking-widest uppercase"
                    >
                        Start the Hunt
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {filteredDeals.map((deal, idx) => (
                        <ProductCard key={deal.id} product={deal} index={idx} />
                    ))}
                </div>
            )}
        </motion.div>
    );
};

export default VerifiedDeals;
