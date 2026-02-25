import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    ArrowLeft,
    ExternalLink,
    Heart,
    Star,
    StarHalf,
    Package,
    Truck,
    Tag,
    ShieldCheck,
    ChevronDown,
    ChevronUp,
    Images,
    Info,
    Award,
    PlayCircle,
    Layers3,
    Hash,
    MapPin,
    RefreshCw,
} from 'lucide-react';
import { productService } from '../services/productService';
import { AmazonProductDetail, AjioProductDetail, CromaProductDetail, FlipkartProductDetail, MeeshoProductDetail, MyntraProductDetail, NykaaProductDetail, RelianceDigitalProductDetail, TataCliqProductDetail } from '../components/product-details';
import type { Deal, RichProductData } from '../types';

const fmt = (n: number | null | undefined) =>
    n != null
        ? new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(n)
        : null;

const StarRating = ({ rating }: { rating: number }) => {
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5;
    return (
        <div className="flex items-center gap-0.5">
            {Array.from({ length: 5 }).map((_, i) =>
                i < full
                    ? <Star key={i} size={14} className="text-amber-400 fill-amber-400" />
                    : (i === full && half)
                        ? <StarHalf key={i} size={14} className="text-amber-400 fill-amber-400" />
                        : <Star key={i} size={14} className="text-gray-200 fill-gray-200" />
            )}
        </div>
    );
};

export const DealDetailPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const state = location.state as { deal?: Deal; productUrl?: string } | null;

    const deal = state?.deal;
    const productUrl = state?.productUrl || deal?.profit_link || deal?.original_link;

    const [rich, setRich] = useState<RichProductData | null>(null);
    const [richLoading, setRichLoading] = useState(false);
    const [richError, setRichError] = useState<string | null>(null);
    const [activeImage, setActiveImage] = useState<string | null>(null);
    const [showFullDesc, setShowFullDesc] = useState(false);
    const [showAllSpecs, setShowAllSpecs] = useState(false);

    useEffect(() => {
        if (!productUrl) return;
        let cancelled = false;

        const load = async () => {
            setRichLoading(true);
            setRichError(null);
            try {
                const data = await productService.extractRich(productUrl);
                if (!cancelled) {
                    setRich(data);
                    setActiveImage(data.image || data.all_images?.[0] || deal?.image_url || null);
                }
            } catch (e: any) {
                if (!cancelled) setRichError(e.message || 'Could not load full product details');
            } finally {
                if (!cancelled) setRichLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [productUrl, deal?.image_url]);

    const handleRefresh = async () => {
        if (!productUrl || richLoading) return;
        setRichLoading(true);
        setRichError(null);
        try {
            const data = await productService.extractRich(productUrl, { refresh: true });
            setRich(data);
            setActiveImage(data.image || data.all_images?.[0] || deal?.image_url || null);
        } catch (e: any) {
            setRichError(e.message || 'Could not refresh product details');
        } finally {
            setRichLoading(false);
        }
    };

    const mainImage = activeImage || rich?.image || rich?.all_images?.[0] || deal?.image_url;
    const allImages = rich?.all_images?.length ? rich.all_images : (mainImage ? [mainImage] : []);

    const displayTitle = rich?.title || deal?.title || 'Product Details';
    const displayPrice = rich?.discounted_price ?? (deal?.price ? parseFloat(deal.price) : null);
    const displayOriginal = rich?.original_price;
    const displayStore = rich?.store || deal?.platform;
    const isAmazon = displayStore === 'amazon';
    const isFlipkart = displayStore === 'flipkart';
    const isMyntra = displayStore === 'myntra';
    const isAjio = displayStore === 'ajio';
    const isCroma = displayStore === 'croma';
    const isMeesho = displayStore === 'meesho';
    const isNykaa = displayStore === 'nykaa';
    const isRelianceDigital = displayStore === 'reliancedigital';
    const isTataCliq = displayStore === 'tatacliq';

    const specsEntries = Object.entries(rich?.full_specifications || {});
    const visibleSpecs = showAllSpecs ? specsEntries : specsEntries.slice(0, 10);
    const variantEntries = rich?.all_variants || [];
    const tags = rich?.tags || [];

    if (isAmazon) {
        return (
            <AmazonProductDetail
                rich={rich}
                deal={deal ?? undefined}
                productUrl={productUrl}
                onBack={() => navigate(-1)}
                onRefresh={handleRefresh}
                richError={richError}
                richLoading={richLoading}
            />
        );
    }

    if (isFlipkart) {
        return (
            <FlipkartProductDetail
                rich={rich}
                deal={deal ?? undefined}
                productUrl={productUrl}
                onBack={() => navigate(-1)}
                onRefresh={handleRefresh}
                richError={richError}
                richLoading={richLoading}
            />
        );
    }

    if (isMyntra) {
        return (
            <MyntraProductDetail
                rich={rich}
                deal={deal ?? undefined}
                productUrl={productUrl}
                onBack={() => navigate(-1)}
                onRefresh={handleRefresh}
                richError={richError}
                richLoading={richLoading}
            />
        );
    }

    if (isAjio) {
        return (
            <AjioProductDetail
                rich={rich}
                deal={deal ?? undefined}
                productUrl={productUrl}
                onBack={() => navigate(-1)}
                onRefresh={handleRefresh}
                richError={richError}
                richLoading={richLoading}
            />
        );
    }

    if (isCroma) {
        return (
            <CromaProductDetail
                rich={rich}
                deal={deal ?? undefined}
                productUrl={productUrl}
                onBack={() => navigate(-1)}
                onRefresh={handleRefresh}
                richError={richError}
                richLoading={richLoading}
            />
        );
    }

    if (isMeesho) {
        return (
            <MeeshoProductDetail
                rich={rich}
                deal={deal ?? undefined}
                productUrl={productUrl}
                onBack={() => navigate(-1)}
                onRefresh={handleRefresh}
                richError={richError}
                richLoading={richLoading}
            />
        );
    }

    if (isNykaa) {
        return (
            <NykaaProductDetail
                rich={rich}
                deal={deal ?? undefined}
                productUrl={productUrl}
                onBack={() => navigate(-1)}
                onRefresh={handleRefresh}
                richError={richError}
                richLoading={richLoading}
            />
        );
    }

    if (isRelianceDigital) {
        return (
            <RelianceDigitalProductDetail
                rich={rich}
                deal={deal ?? undefined}
                productUrl={productUrl}
                onBack={() => navigate(-1)}
                onRefresh={handleRefresh}
                richError={richError}
                richLoading={richLoading}
            />
        );
    }

    if (isTataCliq) {
        return (
            <TataCliqProductDetail
                rich={rich}
                deal={deal ?? undefined}
                productUrl={productUrl}
                onBack={() => navigate(-1)}
                onRefresh={handleRefresh}
                richError={richError}
                richLoading={richLoading}
            />
        );
    }

    // Generic product detail for other platforms
    return (
        <div className="min-h-screen bg-gray-50 pb-16">
            <div className="bg-white/95 border-b border-gray-100 sticky top-0 z-10 backdrop-blur">
                <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <span className="text-sm font-semibold text-gray-700 truncate flex-1">{displayTitle}</span>
                    <button
                        onClick={handleRefresh}
                        disabled={richLoading}
                        className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors disabled:opacity-50"
                        title="Refresh price and details"
                    >
                        <RefreshCw size={18} className={richLoading ? 'animate-spin' : ''} />
                    </button>
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
                {richLoading && (
                    <div className="fixed inset-0 z-40 flex items-end justify-center pb-8 pointer-events-none">
                        <div className="bg-gray-900/90 text-white text-xs font-medium px-4 py-2 rounded-full shadow-lg flex items-center gap-2 animate-pulse">
                            <div className="w-3 h-3 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                            Loading full product details...
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-3">
                        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden h-[340px] flex items-center justify-center p-6">
                            {mainImage ? (
                                <img
                                    src={mainImage}
                                    alt={displayTitle}
                                    className="w-full h-full object-contain mix-blend-multiply hover:scale-105 transition-transform duration-500"
                                />
                            ) : (
                                <div className="flex flex-col items-center gap-2 text-gray-300">
                                    <Images size={40} />
                                    <span className="text-xs">No image available</span>
                                </div>
                            )}
                        </div>

                        {allImages.length > 1 && (
                            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                                {allImages.slice(0, 8).map((img, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setActiveImage(img)}
                                        className={`flex-shrink-0 w-14 h-14 rounded-xl border-2 overflow-hidden transition-all ${activeImage === img ? 'border-indigo-500' : 'border-gray-200 hover:border-gray-300'}`}
                                    >
                                        <img src={img} alt={`View ${i + 1}`} className="w-full h-full object-contain p-1 mix-blend-multiply" />
                                    </button>
                                ))}
                            </div>
                        )}

                        {rich?.product_video_url && (
                            <a
                                href={rich.product_video_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg hover:bg-indigo-100 transition-colors"
                            >
                                <PlayCircle size={14} />
                                Watch Product Video
                            </a>
                        )}
                    </div>

                    <div className="space-y-4">
                        {((rich?.badges && rich.badges.length > 0) || rich?.sponsored) && (
                            <div className="flex flex-wrap gap-2 text-xs">
                                {(rich?.badges || []).map((b, i) => (
                                    <span key={i} className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100">
                                        {b}
                                    </span>
                                ))}
                                {rich?.sponsored && (
                                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                        Sponsored
                                    </span>
                                )}
                            </div>
                        )}

                        {(rich?.brand || deal?.platform) && (
                            <p className="text-xs font-medium tracking-[0.18em] uppercase text-indigo-600">
                                {rich?.brand || deal?.platform}
                            </p>
                        )}

                        <h1 className="text-lg md:text-2xl font-semibold text-gray-900 leading-snug">{displayTitle}</h1>

                        {rich?.category && (
                            <div className="flex items-center gap-1.5 text-xs text-gray-400 flex-wrap">
                                <span className="bg-gray-100 rounded-md px-2 py-0.5">{rich.category}</span>
                                {rich.subcategory && (
                                    <>
                                        <span>/</span>
                                        <span className="bg-gray-100 rounded-md px-2 py-0.5">{rich.subcategory}</span>
                                    </>
                                )}
                                {rich.sub_subcategory && (
                                    <>
                                        <span>/</span>
                                        <span className="bg-gray-100 rounded-md px-2 py-0.5">{rich.sub_subcategory}</span>
                                    </>
                                )}
                            </div>
                        )}

                        {rich?.average_rating && (
                            <div className="flex items-center gap-3 text-sm">
                                <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 rounded-full border border-emerald-100">
                                    <span className="font-bold text-emerald-700 text-sm">{rich.average_rating.toFixed(1)}</span>
                                    <Star size={13} className="text-emerald-500 fill-emerald-500" />
                                </div>
                                <StarRating rating={rich.average_rating} />
                                {rich.total_ratings_count && (
                                    <span className="text-xs text-gray-400">
                                        {rich.total_ratings_count.toLocaleString()} ratings
                                        {rich.total_reviews_count && rich.total_reviews_count !== rich.total_ratings_count
                                            ? ` · ${rich.total_reviews_count.toLocaleString()} reviews`
                                            : ''}
                                    </span>
                                )}
                            </div>
                        )}

                        <div className="bg-white rounded-xl border border-gray-100 p-4 space-y-3">
                            <div className="flex items-end gap-3 flex-wrap">
                                {displayPrice && (
                                    <span className="text-2xl md:text-3xl font-semibold text-gray-900">
                                        {fmt(displayPrice)}
                                    </span>
                                )}
                                {displayOriginal && displayOriginal !== displayPrice && (
                                    <span className="text-sm text-gray-400 line-through">{fmt(displayOriginal)}</span>
                                )}
                                {rich?.discount_percent && (
                                    <span className="px-2 py-0.5 bg-red-50 text-red-600 text-xs font-medium rounded-full border border-red-100">
                                        {rich.discount_percent}% OFF
                                    </span>
                                )}
                            </div>

                            {rich?.discount_amount && (
                                <p className="text-xs text-emerald-600">
                                    You save {fmt(rich.discount_amount)}
                                </p>
                            )}

                            {rich?.offer_label && (
                                <div className="flex items-center gap-2 text-xs text-orange-700 bg-orange-50 rounded-lg px-3 py-2 border border-orange-100">
                                    <Tag size={12} />
                                    <span>{rich.offer_label}</span>
                                </div>
                            )}

                            {rich?.emi_options && (
                                <p className="text-xs text-gray-500 flex items-center gap-1">
                                    <span className="text-indigo-500 font-semibold">EMI</span> {rich.emi_options}
                                </p>
                            )}
                        </div>

                        {(rich?.color || rich?.size || rich?.product_id) && (
                            <div className="flex flex-wrap gap-3 text-xs text-gray-600">
                                {rich?.color && (
                                    <span className="px-3 py-1 bg-white border border-gray-200 rounded-full">
                                        Color: <span className="font-medium">{rich.color}</span>
                                    </span>
                                )}
                                {rich?.size && (
                                    <span className="px-3 py-1 bg-white border border-gray-200 rounded-full">
                                        Variant: <span className="font-medium">{rich.size}</span>
                                    </span>
                                )}
                                {rich?.product_id && (
                                    <span className="px-3 py-1 bg-white border border-gray-200 rounded-full font-mono text-[10px]">
                                        SKU: {rich.product_id}
                                    </span>
                                )}
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <div className={`flex items-center gap-2 text-xs font-semibold ${rich?.in_stock !== false ? 'text-emerald-600' : 'text-red-500'}`}>
                                <Package size={13} />
                                {rich ? (rich.in_stock !== false ? 'In Stock' : 'Out of Stock') : ''}
                                {rich?.stock_left && <span className="text-orange-500 font-normal">- {rich.stock_left}</span>}
                            </div>

                            {rich?.delivery_estimate && (
                                <div className="flex items-center gap-2 text-xs text-gray-600">
                                    <Truck size={13} className="text-indigo-400" />
                                    {rich.delivery_estimate}
                                    {rich.free_delivery && <span className="text-emerald-600 font-semibold">(Free)</span>}
                                </div>
                            )}

                            {!rich?.free_delivery && rich?.delivery_charge != null && rich.delivery_charge > 0 && (
                                <div className="flex items-center gap-2 text-xs text-gray-600">
                                    <Truck size={13} className="text-indigo-400" />
                                    Delivery charge: {fmt(rich.delivery_charge)}
                                </div>
                            )}

                            {rich?.pincode_based_delivery && (
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                    <MapPin size={13} />
                                    Delivery availability depends on pincode
                                </div>
                            )}
                        </div>

                        <div className="flex gap-3 pt-2">
                            {productUrl && (
                                <a
                                    href={productUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex-1 flex items-center justify-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-sm shadow-sm transition-colors"
                                >
                                    Buy Now <ExternalLink size={15} />
                                </a>
                            )}
                            <button className="p-3 rounded-xl border border-gray-200 text-gray-400 hover:text-rose-500 hover:border-rose-200 bg-white transition-all">
                                <Heart size={18} />
                            </button>
                        </div>
                    </div>
                </div>

                {(rich?.seller_name || rich?.sold_by || rich?.fulfilled_by) && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <ShieldCheck size={15} className="text-indigo-400" /> Seller Info
                        </h2>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-gray-600">
                            {rich.seller_name && (
                                <div>
                                    <p className="text-gray-400 mb-0.5">Seller</p>
                                    <p className="font-semibold text-gray-800">{rich.seller_name}</p>
                                    {rich.seller_rating && <p className="text-amber-500">{rich.seller_rating}</p>}
                                </div>
                            )}
                            {rich.sold_by && rich.sold_by !== rich.seller_name && (
                                <div>
                                    <p className="text-gray-400 mb-0.5">Sold by</p>
                                    <p className="font-semibold text-gray-800">{rich.sold_by}</p>
                                </div>
                            )}
                            {rich.fulfilled_by && (
                                <div>
                                    <p className="text-gray-400 mb-0.5">Fulfilled by</p>
                                    <p className="font-semibold text-gray-800">{rich.fulfilled_by}</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {rich?.all_offers && rich.all_offers.length > 0 && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <Tag size={15} className="text-orange-400" /> Available Offers
                        </h2>
                        <ul className="space-y-2">
                            {rich.all_offers.map((offer, i) => (
                                <li key={i} className="flex items-start gap-2 text-xs text-gray-700">
                                    <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-orange-400 flex-shrink-0" />
                                    {offer}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {variantEntries.length > 0 && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <Layers3 size={15} className="text-indigo-400" /> Available Variants
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {variantEntries.slice(0, 24).map((variant, i) => (
                                <div key={`${variant.name || 'variant'}-${variant.value || i}-${i}`} className="rounded-xl border border-gray-100 bg-gray-50 px-3 py-2">
                                    <p className="text-[11px] uppercase tracking-wide text-gray-500 font-semibold">{variant.name || 'Variant'}</p>
                                    <p className="text-sm text-gray-800 font-medium">{variant.value || '-'}</p>
                                    {variant.price != null && (
                                        <p className="text-xs text-emerald-600 font-semibold mt-1">{fmt(variant.price)}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {(rich?.long_description || rich?.short_description) && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <Info size={15} className="text-indigo-400" /> About this Product
                        </h2>
                        <div className={`text-sm text-gray-600 leading-relaxed whitespace-pre-line ${!showFullDesc ? 'line-clamp-6' : ''}`}>
                            {rich.long_description || rich.short_description}
                        </div>
                        {(rich.long_description?.length || 0) > 300 && (
                            <button
                                onClick={() => setShowFullDesc(v => !v)}
                                className="mt-2 text-xs text-indigo-600 font-semibold flex items-center gap-1"
                            >
                                {showFullDesc
                                    ? <><ChevronUp size={13} /> Show less</>
                                    : <><ChevronDown size={13} /> Read more</>}
                            </button>
                        )}
                    </div>
                )}

                {tags.length > 0 && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <Hash size={15} className="text-indigo-400" /> Tags
                        </h2>
                        <div className="flex flex-wrap gap-2">
                            {tags.slice(0, 24).map((tag, idx) => (
                                <span key={`${tag}-${idx}`} className="px-2.5 py-1 text-[11px] font-medium bg-gray-100 text-gray-700 rounded-full border border-gray-200">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>
                )}

                {rich?.rating_breakdown && Object.keys(rich.rating_breakdown).length > 0 && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <Star size={15} className="text-amber-400 fill-amber-400" /> Customer Ratings
                        </h2>
                        <div className="flex gap-8 flex-wrap">
                            {rich.average_rating && (
                                <div className="text-center">
                                    <div className="text-5xl font-black text-gray-900">{rich.average_rating.toFixed(1)}</div>
                                    <StarRating rating={rich.average_rating} />
                                    {rich.total_ratings_count && (
                                        <p className="text-xs text-gray-400 mt-1">{rich.total_ratings_count.toLocaleString()} ratings</p>
                                    )}
                                </div>
                            )}

                            <div className="flex-1 min-w-[180px] space-y-2">
                                {[5, 4, 3, 2, 1].map(star => {
                                    const val = rich.rating_breakdown?.[String(star)] ?? 0;
                                    return (
                                        <div key={star} className="flex items-center gap-2 text-xs text-gray-600">
                                            <span className="w-4 text-right">{star}</span>
                                            <Star size={11} className="text-amber-400 fill-amber-400" />
                                            <div className="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                                                <div
                                                    className="h-full bg-amber-400 rounded-full transition-all"
                                                    style={{ width: `${Math.min(val, 100)}%` }}
                                                />
                                            </div>
                                            <span className="w-10 text-gray-400">{val > 0 ? `${val}%` : ''}</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {(rich.top_positive_review || rich.top_critical_review) && (
                            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {rich.top_positive_review && (
                                    <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-100">
                                        <div className="flex items-center gap-1.5 mb-2">
                                            <span className="text-[9px] font-bold uppercase tracking-wide text-emerald-700 bg-emerald-100 rounded-full px-2 py-0.5">Top Positive</span>
                                        </div>
                                        <p className="text-xs font-semibold text-gray-800 mb-1">{rich.top_positive_review.title}</p>
                                        <p className="text-xs text-gray-600 line-clamp-4">{rich.top_positive_review.body}</p>
                                    </div>
                                )}
                                {rich.top_critical_review && (
                                    <div className="bg-red-50 rounded-xl p-4 border border-red-100">
                                        <div className="flex items-center gap-1.5 mb-2">
                                            <span className="text-[9px] font-bold uppercase tracking-wide text-red-700 bg-red-100 rounded-full px-2 py-0.5">Critical Review</span>
                                        </div>
                                        <p className="text-xs font-semibold text-gray-800 mb-1">{rich.top_critical_review.title}</p>
                                        <p className="text-xs text-gray-600 line-clamp-4">{rich.top_critical_review.body}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {specsEntries.length > 0 && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <Award size={15} className="text-indigo-400" /> Specifications
                        </h2>
                        <div className="divide-y divide-gray-50">
                            {visibleSpecs.map(([k, v]) => (
                                <div key={k} className="flex py-2 gap-4">
                                    <span className="text-xs text-gray-500 w-36 flex-shrink-0 font-medium">{k}</span>
                                    <span className="text-xs text-gray-800 flex-1">{String(v ?? '-')}</span>
                                </div>
                            ))}
                        </div>
                        {specsEntries.length > 10 && (
                            <button
                                onClick={() => setShowAllSpecs(v => !v)}
                                className="mt-3 text-xs text-indigo-600 font-semibold flex items-center gap-1"
                            >
                                {showAllSpecs
                                    ? <><ChevronUp size={13} /> Show less</>
                                    : <><ChevronDown size={13} /> Show all {specsEntries.length} specs</>}
                            </button>
                        )}
                    </div>
                )}

                {richError && !richLoading && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-700">
                        <span className="font-semibold">Note:</span> Could not fetch full product details ({richError}). Showing basic info only.
                    </div>
                )}

                {displayStore && (
                    <p className="text-center text-[10px] text-gray-300 uppercase tracking-widest pt-2">
                        Listed on {displayStore}
                    </p>
                )}
            </div>
        </div>
    );
};

export default DealDetailPage;
