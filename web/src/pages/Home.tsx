import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Info, Search, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { fetchProductPreview } from '../services/api';
import type { ProductData } from '../types';
import { generateProfitLink } from '../utils/affiliate';
import { supabase } from '../lib/supabase';
import ProductCard from '../components/ProductCard';

import { PremiumFilterSystem } from '../components/PremiumFilterSystem';
import { OptimizedFeed } from '../components/OptimizedFeed';
import { PageTransition, StaggerContainer, StaggerItem } from '../components/PageTransitions';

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

    useEffect(() => {
        const fetchDeals = async () => {
            const { data } = await supabase.from('deals').select('*').limit(12).order('created_at', { ascending: false });
            setDeals(data || []);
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
                    channel_id: null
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

    const handleNavigateToPost = () => {
        if (!searchValue.trim()) {
            navigate('/post');
            return;
        }
        navigate('/post', { state: { prefillUrl: searchValue.trim() } });
    };

    return (
        <PageTransition>
            <div className="space-y-16 py-6">
                {/* Hero Section */}
                <section className="text-center space-y-8 relative py-12">
                    <StaggerContainer>
                        <StaggerItem>
                            <div className="space-y-4 max-w-4xl mx-auto px-4">
                                <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-black uppercase tracking-tighter mb-4 backdrop-blur-md">
                                    <Sparkles className="w-3.5 h-3.5" />
                                    <span>The Pulse of Shopping</span>
                                </div>

                                <h1 className="text-5xl md:text-7xl font-black tracking-tighter text-gray-900 leading-none">
                                    Discover & Share <br />
                                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-secondary">
                                        Premium Deals
                                    </span>
                                </h1>

                                <p className="text-xl text-gray-500 max-w-2xl mx-auto leading-relaxed font-medium">
                                    Join the elite circle of smart shoppers discovering exclusive price drops across all major platforms.
                                </p>
                            </div>
                        </StaggerItem>

                        <StaggerItem>
                            <div className="pt-10 max-w-2xl mx-auto">
                                <div className="w-full" ref={searchRef}>
                                    <form onSubmit={handleSearchSubmit} className="relative group">
                                        <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                                            <Search className="w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
                                        </div>
                                        <input
                                            type="url"
                                            value={searchValue}
                                            onChange={(event) => setSearchValue(event.target.value)}
                                            placeholder="Paste URL to hunt amazing deals..."
                                            className="w-full h-16 rounded-3xl glass-v2-panel pl-14 pr-40 text-lg text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-4 focus:ring-primary/10 border-white/50 shadow-2xl transition-all"
                                        />
                                        <div className="absolute inset-y-0 right-2 flex items-center gap-2">
                                            <button
                                                type="submit"
                                                disabled={searchLoading || !searchValue.trim()}
                                                className="px-8 py-3 rounded-2xl bg-gray-900 text-white font-bold hover:bg-primary disabled:opacity-50 transition-all flex items-center gap-2"
                                            >
                                                {searchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Preview'}
                                            </button>
                                        </div>
                                    </form>

                                    {searchOpen && (
                                        <div className="mt-4 space-y-3">
                                            {searchError && (
                                                <div className="glass-v2 p-4 rounded-xl border-red-200 text-red-600 text-sm font-bold flex items-center gap-2">
                                                    <Info className="w-4 h-4" /> {searchError}
                                                </div>
                                            )}
                                            {searchPosted && (
                                                <div className="glass-v2 p-4 rounded-xl border-green-200 text-green-700 text-sm font-bold">
                                                    Target locked! Deal submitted for verification.
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {searchOpen && searchResult && !searchLoading && (
                                    <div className="mt-8 flex flex-col items-center gap-6 animate-fade-in">
                                        <div className="w-full max-w-[320px]">
                                            <ProductCard product={searchResult} />
                                        </div>
                                        <div className="flex gap-3 w-full max-w-[320px]">
                                            <button
                                                onClick={handlePostFromSearch}
                                                disabled={searchPosting}
                                                className="flex-1 h-14 rounded-2xl bg-primary text-white font-black shadow-xl hover:scale-105 active:scale-95 transition-all text-sm"
                                            >
                                                {searchPosting ? 'HUNTING...' : 'LOCK DEAL'}
                                            </button>
                                            <button
                                                onClick={handleNavigateToPost}
                                                className="flex-1 h-14 rounded-2xl glass-v2 border-white/80 text-gray-700 font-bold hover:bg-white/80 transition-all text-sm"
                                            >
                                                CUSTOMIZE
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </StaggerItem>
                    </StaggerContainer>
                </section>

            </div>
        </PageTransition>
    );
};

export default Home;
