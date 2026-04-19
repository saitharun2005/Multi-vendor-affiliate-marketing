import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Sparkles, ArrowRight, Loader2, CheckCircle2, Globe, Hash, ChevronLeft } from 'lucide-react';
import { fetchProductPreview } from '../services/api';
import { supabase } from '../lib/supabase';
import type { ProductData, Channel } from '../types';
import { generateProfitLink } from '../utils/affiliate';
import { channelService } from '../services/channelService';
import { useAuth } from '../contexts/AuthContext';
import ProductCard from '../components/ProductCard';
import { PageTransition } from '../components/PageTransitions';

const PostDeal: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();

    const [step, setStep] = useState(1);
    const [url, setUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [posting, setPosting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [product, setProduct] = useState<ProductData | null>(null);
    const [affiliateLink, setAffiliateLink] = useState<string | null>(null);
    const [userChannels, setUserChannels] = useState<Channel[]>([]);
    const [selectedChannelId, setSelectedChannelId] = useState<string>('');
    const [prefillApplied, setPrefillApplied] = useState(false);

    const prefillUrl = (location.state as { prefillUrl?: string } | null)?.prefillUrl;

    useEffect(() => {
        if (prefillUrl && !prefillApplied) {
            setUrl(prefillUrl);
            setPrefillApplied(true);
            handleUrlSubmit(prefillUrl);
        }
    }, [prefillUrl, prefillApplied]);

    useEffect(() => {
        if (user) {
            channelService.getUserChannels(user.uid).then(setUserChannels);
        }
    }, [user]);

    const handleUrlSubmit = async (targetUrl: string) => {
        if (!targetUrl.trim()) return;
        setLoading(true);
        setError(null);

        try {
            const data = await fetchProductPreview(targetUrl);
            setProduct(data);
            setStep(2);

            // Background pre-fetch
            generateProfitLink(data.url).then(setAffiliateLink);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Invalid product URL');
        } finally {
            setLoading(false);
        }
    };

    const handlePostDeal = async () => {
        if (!product || !user) return;
        setPosting(true);

        try {
            const profitLink = affiliateLink || await generateProfitLink(product.url);

            const { error: insertError } = await supabase
                .from('deals')
                .insert({
                    title: product.title,
                    price: product.price?.toString() || '0',
                    profit_link: profitLink,
                    original_link: product.url,
                    image_url: product.image,
                    merchant_url: product.store?.toLowerCase(),
                    platform: product.store?.toLowerCase(),
                    description: `Exclusive deal found on ${product.store}`,
                    posted_by: user.uid,
                    username: user.displayName || user.email?.split('@')[0] || 'Anonymous',
                    status: 'pending',
                    channel_id: selectedChannelId || null
                });

            if (insertError) throw insertError;

            setStep(3);
            confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#4f46e5', '#0284c7', '#ec4899']
            });
        } catch (err: any) {
            console.error('Deal Posting Error:', err);
            setError(err.message || 'An unknown error occurred while posting.');
        } finally {
            setPosting(false);
        }
    };

    return (
        <PageTransition>
            <div className="max-w-4xl mx-auto py-12 px-4">
                {/* Progress Indicator */}
                <div className="flex justify-center mb-12">
                    <div className="flex items-center gap-4">
                        {[1, 2, 3].map((s) => (
                            <React.Fragment key={s}>
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black transition-all duration-500 ${step >= s ? 'bg-primary text-white shadow-lg shadow-primary/30 scale-110' : 'bg-gray-200 text-gray-500'}`}>
                                    {step > s ? <CheckCircle2 className="w-6 h-6" /> : s}
                                </div>
                                {s < 3 && <div className={`w-12 h-1 transition-colors duration-500 ${step > s ? 'bg-primary' : 'bg-gray-200'}`} />}
                            </React.Fragment>
                        ))}
                    </div>
                </div>

                <AnimatePresence mode="wait">
                    {step === 1 && (
                        <motion.div
                            key="step1"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="text-center space-y-8"
                        >
                            <div className="space-y-4">
                                <h1 className="font-display text-display-lg text-gray-900 leading-none">
                                    Hunt Your <br />
                                    <span className="text-primary font-black">Next Big Deal</span>
                                </h1>
                                <p className="font-sans text-body-lg text-gray-500 max-w-lg mx-auto">
                                    Paste a product link from Amazon or Flipkart. We'll handle the rest.
                                </p>
                            </div>

                            <div className="relative max-w-2xl mx-auto group">
                                <div className="absolute inset-0 bg-primary/20 blur-3xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-700" />
                                <div className="relative glass-strong p-2 rounded-[2rem] border-white/50 shadow-2xl">
                                    <div className="flex items-center">
                                        <div className="pl-6 text-gray-400">
                                            <Globe className="w-6 h-6" />
                                        </div>
                                        <input
                                            type="url"
                                            value={url}
                                            onChange={(e) => setUrl(e.target.value)}
                                            placeholder="https://amazon.in/product..."
                                            className="flex-1 bg-transparent px-6 py-4 text-lg font-medium text-gray-900 border-none focus:ring-0 placeholder:text-gray-300"
                                        />
                                        <button
                                            onClick={() => handleUrlSubmit(url)}
                                            disabled={loading || !url}
                                            className="bg-gray-900 text-white px-8 py-4 rounded-[1.5rem] font-display font-bold hover:bg-primary transition-all disabled:opacity-50 flex items-center gap-2 group/btn"
                                        >
                                            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'PREVIEW'}
                                            <ArrowRight className="w-5 h-5 group-hover/btn:translate-x-1 transition-transform" />
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {error && (
                                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-500 font-bold uppercase tracking-widest text-xs">
                                    ⚠️ {error}
                                </motion.p>
                            )}
                        </motion.div>
                    )}

                    {step === 2 && product && (
                        <motion.div
                            key="step2"
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -20 }}
                            className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start"
                        >
                            <div className="space-y-8">
                                <button
                                    onClick={() => setStep(1)}
                                    className="flex items-center gap-2 text-primary font-black text-sm uppercase tracking-widest hover:gap-3 transition-all"
                                >
                                    <ChevronLeft className="w-5 h-5" /> Change URL
                                </button>

                                <div className="space-y-6">
                                    <h2 className="font-display text-heading-xl text-gray-900 font-bold">Refine Details</h2>

                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <label className="font-sans text-caption text-gray-400 uppercase font-black">Deal Title</label>
                                            <div className="glass-subtle p-4 rounded-2xl">
                                                <p className="font-sans text-body font-bold text-gray-900">{product.title}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="font-sans text-caption text-gray-400 uppercase font-black">Detected Price</label>
                                            <div className="glass-subtle p-4 rounded-2xl flex items-center justify-between">
                                                <span className="font-accent text-price-hero text-primary">₹{product.price}</span>
                                                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-green-100 text-green-700 text-[10px] font-black uppercase">
                                                    <Sparkles className="w-3 h-3" /> Automatic
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="font-sans text-caption text-gray-400 uppercase font-black">Target Channel</label>
                                            <div className="relative">
                                                <Hash className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                                <select
                                                    value={selectedChannelId}
                                                    onChange={(e) => setSelectedChannelId(e.target.value)}
                                                    className="w-full glass-subtle pl-12 pr-6 py-4 rounded-2xl text-gray-900 font-bold focus:ring-primary appearance-none"
                                                >
                                                    <option value="">Public Stream</option>
                                                    {userChannels.map(c => (
                                                        <option key={c.id} value={c.id}>{c.name}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        onClick={handlePostDeal}
                                        disabled={posting}
                                        className="w-full btn-neumorphic py-6 rounded-[2rem] text-white font-display text-xl font-black shadow-2xl flex items-center justify-center gap-3 active:scale-95 transition-transform"
                                    >
                                        {posting ? <Loader2 className="animate-spin" /> : 'LAUNCH DEAL'}
                                    </button>
                                    {error && (
                                        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-red-500 font-bold text-center uppercase tracking-widest text-xs mt-4">
                                            ⚠️ {error}
                                        </motion.p>
                                    )}
                                </div>
                            </div>

                            <div className="sticky top-24 space-y-4">
                                <p className="font-sans text-caption text-center text-gray-400 uppercase font-black tracking-widest">LIVE MOCKUP</p>
                                <div className="p-4 glass-strong rounded-[3rem] shadow-inner">
                                    <ProductCard product={product} />
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {step === 3 && (
                        <motion.div
                            key="step3"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="text-center space-y-12 py-12"
                        >
                            <div className="relative inline-block">
                                <motion.div
                                    animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                                    transition={{ duration: 0.5 }}
                                    className="w-24 h-24 rounded-full bg-primary flex items-center justify-center mx-auto shadow-2xl shadow-primary/40 relative z-10"
                                >
                                    <CheckCircle2 className="w-12 h-12 text-white" />
                                </motion.div>
                                <div className="absolute inset-0 bg-primary blur-3xl animate-pulse opacity-20" />
                            </div>

                            <div className="space-y-4">
                                <h1 className="font-display text-display-xl text-gray-900">MISSION ACCOMPLISHED</h1>
                                <p className="font-sans text-body-lg text-gray-500 max-w-lg mx-auto">
                                    Your deal is now live and waiting for verification. The community will thank you!
                                </p>
                            </div>

                            <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                <button
                                    onClick={() => setStep(1)}
                                    className="px-10 py-5 rounded-3xl glass-strong border-gray-200 text-gray-900 font-display font-black hover:bg-gray-50 transition-all"
                                >
                                    POST ANOTHER
                                </button>
                                <button
                                    onClick={() => navigate('/deals')}
                                    className="px-10 py-5 rounded-3xl bg-gray-900 text-white font-display font-black hover:bg-primary transition-all shadow-2xl active:scale-95"
                                >
                                    BACK TO FEED
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </PageTransition>
    );
};

export default PostDeal;
