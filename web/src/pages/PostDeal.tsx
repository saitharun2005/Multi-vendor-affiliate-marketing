
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UrlInput from '../components/UrlInput';
import ProductCard from '../components/ProductCard';
import { fetchProductPreview } from '../services/api';
import { supabase } from '../lib/supabase';
import type { ProductData } from '../types';
import { ArrowRight, Loader } from 'lucide-react';

import { generateProfitLink } from '../utils/affiliate';

import { useAuth } from '../contexts/AuthContext';

const PostDeal: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useAuth(); // Get Firebase user
    const [loading, setLoading] = useState(false);
    const [posting, setPosting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [product, setProduct] = useState<ProductData | null>(null);
    const [affiliateLink, setAffiliateLink] = useState<string | null>(null);
    const [postedProduct, setPostedProduct] = useState<ProductData | null>(null);

    const handleUrlSubmit = async (url: string) => {
        setLoading(true);
        setError(null);
        setProduct(null);
        setAffiliateLink(null);
        setPostedProduct(null);

        try {
            const data = await fetchProductPreview(url);
            setProduct(data);

            // PRE-FETCH: Start generating affiliate link immediately in the background
            generateProfitLink(data.url)
                .then(link => {
                    setAffiliateLink(link);
                    console.log("Profit link pre-fetched:", link);
                })
                .catch(err => console.error("Pre-fetch failed:", err));

        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch product preview');
        } finally {
            setLoading(false);
        }
    };

    const handlePostDeal = async () => {
        if (!product) return;

        if (!user) {
            setError('You must be logged in to post a deal.');
            // Optional: You could allow them to click a button to go to login
            return;
        }

        setPosting(true);

        try {
            // Use pre-fetched link if available, otherwise fetch now
            const profitLink = affiliateLink || await generateProfitLink(product.url);

            // 2. Prepare data for 'deals' table
            const { error: insertError } = await supabase
                .from('deals')
                .insert({
                    title: product.title,
                    price: product.price?.toString() || '0',
                    profit_link: profitLink, // Use generated affiliate link
                    original_link: product.url,
                    image_url: product.image,
                    merchant_url: product.store,
                    platform: product.store,
                    description: `Deal found on ${product.store}`,
                    posted_by: user.uid,
                    username: user.displayName || user.email?.split('@')[0] || 'Anonymous',
                    status: 'pending'
                });

            if (insertError) throw insertError;

            // Success
            setPostedProduct(product);
            setProduct(null);

            // Optional: Redirect to Verified Deals after short delay
            // setTimeout(() => navigate('/deals'), 2000); 

        } catch (err: any) {
            console.error('Error saving deal:', err);
            setError('Failed to post deal: ' + err.message);
        } finally {
            setPosting(false);
        }
    };

    if (!user && !postedProduct && !product) {
        // Show login prompt if they haven't started anything or just generally
        // Actually, better to checks this when they try to submit URL or Post?
        // Let's just keep the check in handlePostDeal for now, 
        // but maybe render a message if they are browsing this page?
        // For now, doing it inside the action as requested.
    }

    if (postedProduct) {
        return (
            <div className="max-w-2xl mx-auto py-12 px-4 text-center space-y-6 animate-fade-in">
                <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
                    <Loader className="w-10 h-10 text-green-500 animate-pulse" />
                    {/* Using Loader as a placeholder for CheckIcon, animating it differently or use Check */}
                </div>
                <h2 className="text-3xl font-bold text-white">Deal Posted Successfully!</h2>
                <p className="text-gray-400">
                    "{postedProduct.title.substring(0, 50)}..." has been submitted for verification.
                </p>
                <div className="flex justify-center gap-4 pt-4">
                    <button
                        onClick={() => { setPostedProduct(null); }}
                        className="px-6 py-3 rounded-xl bg-white/10 text-white font-medium hover:bg-white/20 transition-all"
                    >
                        Post Another
                    </button>
                    <button
                        onClick={() => navigate('/deals')}
                        className="px-6 py-3 rounded-xl bg-purple-600 text-white font-medium hover:bg-purple-700 transition-all flex items-center gap-2"
                    >
                        View Deals <ArrowRight className="w-4 h-4" />
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto space-y-8">
            <div className="text-center space-y-2">
                <h1 className="text-4xl font-bold tracking-tight text-white">Post a Deal</h1>
                <p className="text-gray-400">Paste a product link from Amazon or Flipkart to share a deal.</p>
            </div>

            <div className="bg-white/5 border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-xl shadow-2xl">
                <UrlInput onSubmit={handleUrlSubmit} isLoading={loading} />

                {error && (
                    <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-center animate-shake">
                        {error}
                    </div>
                )}
            </div>

            {product && (
                <div className="max-w-xl mx-auto animate-fade-in-up">
                    <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur-xl shadow-xl space-y-6">
                        <h3 className="text-lg font-semibold text-center text-gray-300">Preview & Edit</h3>

                        {/* Editable Inputs */}
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Title</label>
                                <input
                                    type="text"
                                    value={product.title}
                                    readOnly
                                    className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-2 text-gray-300 cursor-not-allowed focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-400 mb-1">Price (₹)</label>
                                <input
                                    type="number"
                                    value={product.price || ''}
                                    readOnly
                                    className="w-full bg-white/5 border border-white/5 rounded-xl px-4 py-2 text-gray-300 cursor-not-allowed focus:outline-none"
                                />
                            </div>
                        </div>

                        <div className="opacity-75 transform scale-95 origin-top">
                            <p className="text-xs text-gray-500 text-center mb-2">Card Preview</p>
                            <ProductCard product={product} />
                        </div>

                        <button
                            onClick={handlePostDeal}
                            disabled={posting}
                            className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold text-lg hover:shadow-lg hover:shadow-purple-500/25 active:scale-95 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {posting ? (
                                <>
                                    <Loader className="w-5 h-5 animate-spin" />
                                    Posting...
                                </>
                            ) : (
                                <>
                                    Post Deal <ArrowRight className="w-5 h-5" />
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PostDeal;
