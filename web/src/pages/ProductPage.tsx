import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Heart, Store } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { productService } from '../services/productService';
import { watchlistService } from '../services/watchlistService';
import { useAuth } from '../contexts/AuthContext';
import type { ProductResponse, ProductStore, Deal, ProductData, Platform, ExternalPriceHistoryResponse } from '../types';
import { normalizePlatform } from '../utils/platforms';

const PRODUCT_HISTORY_BASE_URL = 'https://producthistory.in';
const PRODUCT_HISTORY_PATHS: Partial<Record<Platform, string>> = {
    amazon: '/amazon-price-history',
    flipkart: '/flipkart-price-history',
    myntra: '/myntra-price-history',
    ajio: '/ajio-price-history'
};

const buildProductHistoryUrl = (platform?: Platform, productUrl?: string) => {
    const path = platform ? PRODUCT_HISTORY_PATHS[platform] : undefined;
    const baseUrl = path ? `${PRODUCT_HISTORY_BASE_URL}${path}` : PRODUCT_HISTORY_BASE_URL;
    if (!productUrl) return baseUrl;

    const url = new URL(baseUrl);
    url.searchParams.set('search', productUrl);
    return url.toString();
};

export const ProductPage = () => {
    const { productId } = useParams<{ productId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();

    // Get user ID from auth context
    const userId = user?.uid;

    const [product, setProduct] = useState<ProductResponse | null>(null);
    const [externalHistory, setExternalHistory] = useState<ExternalPriceHistoryResponse | null>(null);
    const [externalHistoryLoading, setExternalHistoryLoading] = useState(false);
    const [comparison, setComparison] = useState<ProductData[]>([]);
    const [comparisonLoading, setComparisonLoading] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isInWatchlist, setIsInWatchlist] = useState(false);

    const prefillDeal = (location.state as { deal?: Deal } | null)?.deal;
    const dealToProductResponse = (deal: Deal): ProductResponse => {
        const platform = normalizePlatform(deal.platform);
        return {
            id: deal.id,
            title: deal.title,
            primary_image: deal.image_url,
            brand: undefined,
            category: undefined,
            stores: [{
                id: 'temp',
                product_id: deal.id,
                platform: platform as any,
                current_price: deal.price ? parseFloat(deal.price) : null,
                currency: 'INR',
                is_available: true,
                url: deal.profit_link || deal.original_link,
                last_checked: new Date().toISOString()
            }],
            best_price: deal.price ? parseFloat(deal.price) : null,
            best_platform: platform as any,
            created_at: deal.created_at
        };
    };

    useEffect(() => {
        if (!productId) return;

        const fetchData = async () => {
            try {
                const hasPrefill = Boolean(prefillDeal);
                if (!hasPrefill) {
                    setLoading(true);
                }

                if (prefillDeal) {
                    setProduct(dealToProductResponse(prefillDeal));
                    setError(null);
                    setLoading(false);
                }

                const shouldSkipProductFetch = prefillDeal && (!prefillDeal.product_id || prefillDeal.id === productId);
                const targetProductId = prefillDeal?.product_id || productId;

                if (!shouldSkipProductFetch) {
                    // Try fetching as a Product
                    const productData = await productService.getProduct(targetProductId);
                    setProduct(productData);
                }
            } catch (err) {
                // Return generic error if not a 404 or failed fetch
                // But try fetching as a DEAL if maybe it was a deal ID
                console.log('Product fetch failed, trying deal fallback...');

                try {
                    const { data: deal, error: dealError } = await supabase
                        .from('deals')
                        .select('*')
                        .eq('id', productId)
                        .single();

                    if (dealError || !deal) {
                        throw new Error('Product not found');
                    }

                    // Map Deal to ProductResponse
                    setProduct(dealToProductResponse(deal));
                } catch (finalErr) {
                    setError('Product not found');
                }
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [productId, prefillDeal]);

    const bestStore = useMemo(() => {
        if (!product?.stores?.length) return undefined;
        return product.stores.find(store => store.current_price === product.best_price);
    }, [product?.stores, product?.best_price]);

    const historyStore = useMemo(() => {
        if (!product?.stores?.length) return undefined;
        return bestStore || product.stores[0];
    }, [bestStore, product?.stores]);

    useEffect(() => {
        if (!historyStore?.url) return;

        let cancelled = false;
        const resolveHistory = async () => {
            setExternalHistoryLoading(true);
            try {
                const data = await productService.getExternalPriceHistory({
                    url: historyStore.url,
                    platform: historyStore.platform,
                    title: product?.title
                });
                if (!cancelled) {
                    setExternalHistory(data);
                }
            } catch (err) {
                if (!cancelled) {
                    setExternalHistory(null);
                }
            } finally {
                if (!cancelled) {
                    setExternalHistoryLoading(false);
                }
            }
        };

        resolveHistory();

        return () => {
            cancelled = true;
        };
    }, [historyStore?.url, historyStore?.platform, product?.title]);

    useEffect(() => {
        const runCompare = async () => {
            if (!product?.title || product.title.length < 4) return;
            setComparisonLoading(true);
            try {
                const query = `${product.brand ? product.brand + ' ' : ''}${product.title}`.trim();
                const results = await productService.compareProducts(query);
                setComparison(results);
            } catch (err) {
                setComparison([]);
            } finally {
                setComparisonLoading(false);
            }
        };

        runCompare();
    }, [product?.title, product?.brand]);

    const formatPrice = (price: number | null | undefined) => {
        if (price === null || price === undefined) return 'Price N/A';
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(price);
    };

    const handleAddToWatchlist = async () => {
        if (!userId || !productId) {
            alert('Please login to add to watchlist');
            return;
        }

        try {
            await watchlistService.addToWatchlist(userId, productId);
            setIsInWatchlist(true);
            alert('Added to watchlist!');
        } catch (error) {
            console.error('Failed to add to watchlist:', error);
            alert('Failed to add to watchlist');
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-4 text-gray-500">Loading product...</p>
                </div>
            </div>
        );
    }

    if (error || !product) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-center">
                    <p className="text-red-500 text-base font-medium">{error || 'Product not found'}</p>
                    <button
                        onClick={() => navigate(-1)}
                        className="mt-3 px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-sm text-sm"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    const productHistoryUrl = buildProductHistoryUrl(historyStore?.platform, historyStore?.url);
    const historySearchUrl = externalHistory?.search_url || productHistoryUrl;
    const historyEmbedUrl = externalHistory?.embed_url || historySearchUrl;

    const handleCopyHistoryUrl = () => {
        if (!historyStore?.url) return;
        if (navigator?.clipboard?.writeText) {
            navigator.clipboard.writeText(historyStore.url).catch(() => { });
        }
    };

    return (
        <div className="space-y-4 animate-fade-in pb-12">
            {/* Header */}
            <div className="border-b border-gray-100 pb-3">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors text-sm font-medium"
                >
                    <ArrowLeft size={16} />
                    <span>Back</span>
                </button>
            </div>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: Product Image */}
                <div className="bg-white border border-gray-100 rounded-xl p-6 shadow-sm flex items-center justify-center h-[400px]">
                    <img
                        src={product.primary_image}
                        alt={product.title}
                        className="w-full h-full object-contain mix-blend-multiply hover:scale-105 transition-transform duration-500"
                    />
                </div>

                {/* Right: Product Info */}
                <div className="space-y-5">
                    {/* Title & Brand */}
                    <div>
                        {product.brand && (
                            <p className="text-xs text-blue-600 uppercase tracking-widest font-bold mb-1.5">
                                {product.brand}
                            </p>
                        )}
                        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight tracking-tight">{product.title}</h1>
                        {product.category && (
                            <div className="inline-block mt-2 px-2.5 py-0.5 bg-gray-50 rounded-full border border-gray-200 text-[10px] text-gray-500 capitalize font-medium uppercase tracking-wide">
                                {product.category}
                            </div>
                        )}
                    </div>

                    {/* Price Info Card */}
                    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
                        <div className="flex items-start justify-between mb-4">
                            <div>
                                <p className="text-sm text-gray-500 mb-1">Best Price</p>
                                <div className="text-3xl font-bold text-gray-900 tracking-tight">
                                    ₹{product.best_price?.toLocaleString()}
                                </div>
                            </div>
                        </div>

                        {bestStore && (
                            <div className="mt-4 flex items-center gap-2 text-xs text-gray-500 bg-gray-50 p-2 rounded-lg border border-gray-100">
                                <Store size={14} className="text-blue-500" />
                                <span>Best price available on <span className="font-bold text-gray-900 capitalize">{bestStore.platform}</span></span>
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3">
                        {bestStore && (
                            <a
                                href={bestStore.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-gray-900 text-white rounded-lg hover:bg-gray-800 font-semibold shadow-md hover:shadow-lg transition-all text-sm"
                            >
                                <span>Buy Now</span>
                                <ExternalLink size={16} />
                            </a>
                        )}

                        <button
                            onClick={handleAddToWatchlist}
                            disabled={isInWatchlist}
                            className={`px-4 py-3 rounded-lg font-semibold flex items-center gap-2 transition-all text-sm ${isInWatchlist
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200'
                                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:border-gray-300 shadow-sm'
                                }`}
                        >
                            <Heart size={18} fill={isInWatchlist ? 'currentColor' : 'none'} className={isInWatchlist ? 'text-red-500' : 'text-gray-400'} />
                            <span>{isInWatchlist ? 'Watching' : 'Watch'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Multi-Store Comparison */}
            {product.stores.length > 1 && (
                <div className="mt-8">
                    <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                        <Store className="text-gray-400 w-5 h-5" />
                        Available Stores
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {product.stores
                            .filter(store => store.is_available)
                            .sort((a, b) => (a.current_price || 0) - (b.current_price || 0))
                            .map((store) => (
                                <StoreCard
                                    key={store.id}
                                    store={store}
                                    isBestPrice={store.current_price === product.best_price}
                                />
                            ))}
                    </div>
                </div>
            )}

            {/* Cross-Site Price Comparison */}
            <div className="mt-8">
                <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Store className="text-gray-400 w-5 h-5" />
                    Price Comparison Across Sites
                </h2>
                {comparisonLoading ? (
                    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                        <p className="text-sm text-gray-500">Fetching comparison prices...</p>
                    </div>
                ) : comparison.length === 0 ? (
                    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                        <p className="text-sm text-gray-500">No comparison results available yet.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {comparison.map((item, idx) => (
                            <a
                                key={`${item.store}-${idx}`}
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block p-3 rounded-lg border transition-all hover:shadow-sm border-gray-200 bg-white hover:border-gray-300"
                            >
                                <div className="flex items-center gap-3 mb-2">
                                    <img
                                        src={item.image || 'https://placehold.co/80x80/png'}
                                        alt={item.title}
                                        className="w-12 h-12 object-contain rounded bg-white border border-gray-100"
                                    />
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 line-clamp-2">{item.title}</p>
                                        <p className="text-xs text-gray-500 capitalize">{item.store}</p>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-lg font-bold text-gray-900 tracking-tight">
                                        {formatPrice(item.price)}
                                    </span>
                                    <span className="text-blue-600 text-xs font-medium flex items-center gap-1 group-hover:underline">
                                        View <ExternalLink size={10} />
                                    </span>
                                </div>
                            </a>
                        ))}
                    </div>
                )}
            </div>

            {/* External Price History (ProductHistory.in) */}
            <div className="mt-8 bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
                    <h2 className="text-lg font-bold text-gray-900">Price History (ProductHistory.in)</h2>
                    <a
                        href={historyEmbedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                        Open in new tab
                    </a>
                </div>
                <p className="text-xs text-gray-500 mb-4">
                    We don't store price history in our database. We try to auto-resolve a ProductHistory graph; if it fails,
                    the embed shows the search page.
                </p>
                <p className="text-xs text-gray-500 mb-4">
                    {externalHistoryLoading
                        ? 'Finding the best ProductHistory graph...'
                        : externalHistory?.resolved
                            ? 'Graph loaded from ProductHistory.'
                            : 'Auto-lookup failed. Use the product URL below.'}
                </p>
                {historyStore?.url && (
                    <div className="mb-4">
                        <p className="text-xs text-gray-500 mb-1">Product URL</p>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                            <input
                                type="text"
                                value={historyStore.url}
                                readOnly
                                className="flex-1 px-3 py-2 text-xs border border-gray-200 rounded-lg bg-gray-50 text-gray-700"
                            />
                            <button
                                onClick={handleCopyHistoryUrl}
                                className="px-3 py-2 text-xs font-semibold border border-gray-200 rounded-lg bg-white hover:bg-gray-50 text-gray-700"
                            >
                                Copy URL
                            </button>
                        </div>
                    </div>
                )}
                <div className="h-[420px] rounded-lg border border-gray-100 overflow-hidden bg-gray-50">
                    <iframe
                        title="ProductHistory.in price history"
                        src={historyEmbedUrl}
                        className="w-full h-full"
                        loading="lazy"
                        referrerPolicy="no-referrer"
                    />
                </div>
            </div>
        </div>
    );
};

// Store Card Component
interface StoreCardProps {
    store: ProductStore;
    isBestPrice: boolean;
}

const StoreCard = ({ store, isBestPrice }: StoreCardProps) => {
    return (
        <a
            href={store.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`block p-3 rounded-lg border transition-all hover:shadow-sm ${isBestPrice
                ? 'border-green-200 bg-green-50/50'
                : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
        >
            <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold capitalize text-gray-900">{store.platform}</span>
                {isBestPrice && (
                    <span className="px-1.5 py-0.5 bg-green-500 text-white text-[9px] uppercase font-bold rounded tracking-wide">
                        Best Price
                    </span>
                )}
            </div>

            <div className="text-lg font-bold text-gray-900 tracking-tight">
                ₹{store.current_price?.toLocaleString()}
            </div>

            <div className="flex items-center justify-between mt-2">
                <span className="text-[10px] text-gray-400">
                    Checked: {new Date(store.last_checked).toLocaleDateString()}
                </span>
                <span className="text-blue-600 text-xs font-medium flex items-center gap-1 group-hover:underline">
                    View <ExternalLink size={10} />
                </span>
            </div>
        </a>
    );
};
