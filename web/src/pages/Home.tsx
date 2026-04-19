import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Sparkles,
    Info,
    Search,
    Loader2,
    ShieldCheck,
    Truck,
    BadgePercent,
    ArrowRight,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { fetchProductPreview } from '../services/api';
import type { ProductData } from '../types';
import { generateProfitLink } from '../utils/affiliate';
import { supabase } from '../lib/supabase';
import ProductCard from '../components/ProductCard';
import { PremiumFilterSystem } from '../components/PremiumFilterSystem';
import { OptimizedFeed } from '../components/OptimizedFeed';
import { PageTransition, StaggerContainer, StaggerItem } from '../components/PageTransitions';

const quickShopIntents = [
    'Mobile under 20k',
    'Laptop deals',
    'Smartwatch offers',
    'Sneaker sale',
    'Kitchen appliances',
    'Headphones under 5k',
];

const Home: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const searchRef = useRef<HTMLDivElement>(null);

    const [searchValue, setSearchValue] = useState('');
    const [searchLoading, setSearchLoading] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);
    const [searchResult, setSearchResult] = useState<ProductData | null>(null);
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchPosting, setSearchPosting] = useState(false);
    const [searchPosted, setSearchPosted] = useState(false);

    const [deals, setDeals] = useState<any[]>([]);
    const [dealsLoading, setDealsLoading] = useState(true);

    useEffect(() => {
        const fetchDeals = async () => {
            setDealsLoading(true);
            const { data } = await supabase
                .from('deals')
                .select('*')
                .eq('status', 'verified')
                .limit(24)
                .order('created_at', { ascending: false });
            setDeals(data || []);
            setDealsLoading(false);
        };

        fetchDeals();

        const handleClickOutside = (event: MouseEvent) => {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setSearchOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSearchSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        const trimmed = searchValue.trim();
        if (!trimmed) return;

        setSearchLoading(true);
        setSearchError(null);
        setSearchResult(null);
        setSearchPosted(false);
        setSearchOpen(true);

        try {
            const data = await fetchProductPreview(trimmed);
            setSearchResult(data);
        } catch (err) {
            setSearchError(err instanceof Error ? err.message : 'Failed to fetch product preview');
        } finally {
            setSearchLoading(false);
        }
    };

    const handlePostFromSearch = async () => {
        if (!searchResult) return;

        if (!user) {
            setSearchError('Login required to post a deal.');
            setSearchOpen(true);
            navigate('/login');
            return;
        }

        setSearchPosting(true);
        setSearchError(null);

        try {
            const profitLink = await generateProfitLink(searchResult.url);
            const { error: insertError } = await supabase
                .from('deals')
                .insert({
                    title: searchResult.title,
                    price: searchResult.price?.toString() || '0',
                    profit_link: profitLink,
                    original_link: searchResult.url,
                    image_url: searchResult.image,
                    merchant_url: searchResult.store.toLowerCase(),
                    platform: searchResult.store.toLowerCase(),
                    description: `Deal found on ${searchResult.store}`,
                    posted_by: user.uid,
                    username: user.displayName || user.email?.split('@')[0] || 'Anonymous',
                    status: 'pending',
                    channel_id: null,
                });

            if (insertError) throw insertError;

            setSearchPosted(true);
            setSearchResult(null);
            setSearchValue('');
        } catch (err: any) {
            setSearchError(`Failed to post deal: ${err.message || 'Unknown error'}`);
        } finally {
            setSearchPosting(false);
        }
    };

    return (
        <PageTransition>
            <div className="space-y-10 pb-4">
                <section className="ecom-shell relative overflow-hidden p-6 md:p-10">
                    <div className="absolute -top-24 -right-14 w-56 h-56 rounded-full bg-orange-200/50 blur-3xl" />
                    <div className="absolute -bottom-20 -left-20 w-56 h-56 rounded-full bg-blue-200/50 blur-3xl" />

                    <StaggerContainer>
                        <StaggerItem>
                            <div className="relative z-10 max-w-3xl space-y-5">
                                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200 text-xs font-semibold uppercase tracking-[0.14em]">
                                    <Sparkles className="w-3.5 h-3.5" />
                                    AI + community powered shopping
                                </span>
                                <h1 className="text-4xl md:text-6xl font-display font-semibold leading-tight">
                                    Compare smarter.
                                    <br />
                                    Buy at the right price.
                                </h1>
                                <p className="text-base md:text-lg text-slate-600 max-w-2xl">
                                    Use a URL or product idea, filter by category and budget, then discover verified offers from database and web in one place.
                                </p>
                            </div>
                        </StaggerItem>

                        <StaggerItem>
                            <div className="relative z-10 mt-8 max-w-3xl" ref={searchRef}>
                                <form onSubmit={handleSearchSubmit} className="relative">
                                    <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                                        <Search className="w-5 h-5 text-slate-400" />
                                    </div>
                                    <input
                                        type="url"
                                        value={searchValue}
                                        onChange={(event) => setSearchValue(event.target.value)}
                                        placeholder="Paste product URL to preview and post instantly"
                                        className="w-full h-16 rounded-3xl glass-v2-panel pl-14 pr-44 text-base md:text-lg text-slate-900 placeholder:text-slate-400"
                                    />
                                    <div className="absolute inset-y-0 right-2 flex items-center">
                                        <button
                                            type="submit"
                                            disabled={searchLoading || !searchValue.trim()}
                                            className="h-12 px-6 rounded-2xl ecom-button-primary disabled:opacity-50 disabled:hover:translate-y-0 flex items-center gap-2 text-sm"
                                        >
                                            {searchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Preview Deal'}
                                        </button>
                                    </div>
                                </form>

                                {searchOpen && (
                                    <div className="mt-4 space-y-3">
                                        {searchError && (
                                            <div className="glass-v2 p-4 rounded-2xl border border-red-200 text-red-600 text-sm font-semibold flex items-center gap-2">
                                                <Info className="w-4 h-4" /> {searchError}
                                            </div>
                                        )}
                                        {searchPosted && (
                                            <div className="glass-v2 p-4 rounded-2xl border border-emerald-200 text-emerald-700 text-sm font-semibold">
                                                Deal submitted. It will appear after moderation.
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </StaggerItem>
                    </StaggerContainer>

                    {searchOpen && searchResult && !searchLoading && (
                        <div className="mt-8 flex flex-col lg:flex-row items-start gap-6">
                            <div className="w-full max-w-[340px]">
                                <ProductCard product={searchResult} />
                            </div>
                            <div className="w-full max-w-[360px] space-y-3">
                                <button
                                    onClick={handlePostFromSearch}
                                    disabled={searchPosting}
                                    className="w-full h-12 rounded-xl ecom-button-primary disabled:opacity-60 disabled:hover:translate-y-0 text-sm"
                                >
                                    {searchPosting ? 'Submitting...' : 'Post this deal'}
                                </button>
                                <button
                                    onClick={() => navigate('/post', { state: { prefillUrl: searchResult.url } })}
                                    className="w-full h-12 rounded-xl ecom-button-soft text-sm"
                                >
                                    Customize before posting
                                </button>
                            </div>
                        </div>
                    )}
                </section>

                <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FeatureTile
                        icon={ShieldCheck}
                        title="Verified sources"
                        description="Database-first results with web fallback when inventory is missing."
                    />
                    <FeatureTile
                        icon={BadgePercent}
                        title="Price-focused discovery"
                        description="Sort by category, price, and brand to narrow to high-value offers quickly."
                    />
                    <FeatureTile
                        icon={Truck}
                        title="Fast decision flow"
                        description="Preview, compare, and jump to checkout links in one streamlined screen."
                    />
                </section>

                <section className="ecom-card p-5 md:p-6 space-y-4">
                    <div className="flex flex-wrap items-center gap-2 justify-between">
                        <h2 className="text-xl md:text-2xl font-display font-semibold">Shop By Intent</h2>
                        <Link to="/deals" className="text-sm font-semibold text-[#2a47b6] inline-flex items-center gap-1 hover:text-[#1f3bb8]">
                            View all deals <ArrowRight className="w-4 h-4" />
                        </Link>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {quickShopIntents.map((intent) => (
                            <button
                                key={intent}
                                onClick={() => navigate(`/deals?query=${encodeURIComponent(intent)}`)}
                                className="ecom-chip hover:bg-[#edf2ff] hover:text-[#2038a1] transition-colors"
                            >
                                {intent}
                            </button>
                        ))}
                    </div>
                </section>

                <PremiumFilterSystem />

                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-xl md:text-2xl font-display font-semibold">Trending Deals Feed</h3>
                            <p className="text-sm text-slate-500">
                                {dealsLoading ? 'Refreshing latest offers...' : `${deals.length} verified deals loaded`}
                            </p>
                        </div>
                        <Link to="/deals" className="hidden sm:inline-flex h-10 px-4 items-center rounded-xl ecom-button-soft text-sm">
                            Open Full Feed
                        </Link>
                    </div>
                    <div className="ecom-card p-2 md:p-3">
                        <OptimizedFeed deals={deals as any} isLoading={dealsLoading} />
                    </div>
                </section>
            </div>
        </PageTransition>
    );
};

const FeatureTile = ({
    icon: Icon,
    title,
    description,
}: {
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    description: string;
}) => (
    <div className="ecom-card ecom-card-hover p-5">
        <div className="w-10 h-10 rounded-xl bg-[#edf2ff] text-[#2a47b6] grid place-items-center mb-3">
            <Icon className="w-5 h-5" />
        </div>
        <h4 className="text-base font-semibold mb-1">{title}</h4>
        <p className="text-sm text-slate-500">{description}</p>
    </div>
);

export default Home;
