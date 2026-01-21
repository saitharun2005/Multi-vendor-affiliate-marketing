
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import UrlInput from '../components/UrlInput';
import ProductCard from '../components/ProductCard';
import { fetchProductPreview } from '../services/api';
import { supabase } from '../lib/supabase';
import type { ProductData } from '../types';
import { ArrowRight, Loader } from 'lucide-react';

const PostDeal: React.FC = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [posting, setPosting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [product, setProduct] = useState<ProductData | null>(null);
    const [postedProduct, setPostedProduct] = useState<ProductData | null>(null);

    const handleUrlSubmit = async (url: string) => {
        setLoading(true);
        setError(null);
        setProduct(null);
        setPostedProduct(null);

        try {
            const data = await fetchProductPreview(url);
            setProduct(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch product preview');
        } finally {
            setLoading(false);
        }
    };

    const handlePostDeal = async () => {
        if (!product) return;
        setPosting(true);

        try {
            // 1. Get current user (simple logic for now, assumes anonymous or just saves if allowed)
            // For MVP without auth, we might just save without user_id or use a default
            // Checking if user is logged in
            const { data: { user } } = await supabase.auth.getUser();

            // 2. Prepare data for 'deals' table
            const { error: insertError } = await supabase
                .from('deals')
                .insert({
                    title: product.title,
                    price: product.price?.toString() || '0', // Storing as text based on schema
                    profit_link: product.url, // In real app, convert to affiliate link here
                    original_link: product.url,
                    image_url: product.image,
                    merchant_url: product.store,
                    platform: product.store, // Enum in DB: flipkart, amazon, myntra, other
                    description: `Deal found on ${product.store}`,
                    posted_by: user?.id || null, // Allow null if RLS allows anon inserts
                    status: 'pending'
                });

            if (insertError) throw insertError;

            // Success
            setPostedProduct(product);
            setProduct(null); // Clear preview to show success state

            // Optional: Redirect to Verified Deals after short delay
            // setTimeout(() => navigate('/deals'), 2000); 

        } catch (err: any) {
            console.error('Error saving deal:', err);
            setError('Failed to post deal: ' + err.message);
        } finally {
            setPosting(false);
        }
    };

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
                        <h3 className="text-lg font-semibold text-center text-gray-300">Preview</h3>

                        <div className="pointer-events-none opacity-90">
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
