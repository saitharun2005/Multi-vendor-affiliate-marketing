/**
 * Meesho-specific product detail view.
 * Same pattern as other store details: clean layout, offers closed by default,
 * placeholder/junk filtered, seller sanitized, Refresh button.
 */
import { useState, useEffect } from 'react';
import {
    ArrowLeft,
    ExternalLink,
    Heart,
    Star,
    StarHalf,
    Package,
    Tag,
    ShieldCheck,
    ChevronDown,
    ChevronUp,
    Images,
    Info,
    Award,
    PlayCircle,
    RefreshCw,
} from 'lucide-react';
import type { Deal, RichProductData } from '../../types';

const MEESHO_PINK = '#e91e8c';

const PLACEHOLDER_REG = /NO_OF_HOURS|NO_OF_MINUTES|NO_OF_SECONDS|NO_OF_DAYS/i;
const CARD_PLACEHOLDER_REG = /\$\{cardName\}|not available for the seller that you chose/i;
function isPlaceholderOrJunk(text: string | null | undefined): boolean {
    if (!text || typeof text !== 'string') return true;
    if (PLACEHOLDER_REG.test(text)) return true;
    if (CARD_PLACEHOLDER_REG.test(text)) return true;
    if (text.length > 80 && /LIMITED TIME DEAL/i.test(text) && !/\d{1,2}\s*(?:hours?|minutes?|seconds?|days?)/i.test(text))
        return true;
    return false;
}
function filterBadgesAndOffers(badges: string[] | null | undefined, offers: string[] | null | undefined) {
    return {
        badges: (badges || []).filter((b) => !isPlaceholderOrJunk(b)),
        offers: (offers || []).filter((o) => !isPlaceholderOrJunk(o)),
    };
}

function sanitizeSellerDisplay(s: string | null | undefined): string | null {
    if (!s || typeof s !== 'string') return null;
    const trimmed = s.trim();
    const idx = trimmed.search(/\s+Name and address of\s+/i);
    if (idx > 0) return trimmed.slice(0, idx).trim();
    return trimmed || null;
}

function isRealReview(review: { title?: string | null; body?: string | null } | null): boolean {
    if (!review) return false;
    const t = (review.title || '').trim();
    const b = (review.body || '').trim();
    const looksLikeRatingOnly = (s: string) => {
        if (!s) return true;
        if (/^[\d.\s]*out\s+of\s+5\s*(?:stars?)?[\d.\s]*$/i.test(s)) return true;
        if (s.length < 60 && /[\d.]+\s*out\s+of\s+5/i.test(s) && !/[a-z]{20,}/i.test(s)) return true;
        return false;
    };
    if (looksLikeRatingOnly(t) || looksLikeRatingOnly(b)) return false;
    if (t.length < 10 && b.length < 10) return false;
    if (t === b && t.length < 50) return false;
    return true;
}

const fmt = (n: number | null | undefined) =>
    n != null
        ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)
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

export interface MeeshoProductDetailProps {
    rich: RichProductData | null;
    deal: Deal | null | undefined;
    productUrl: string | null | undefined;
    onBack?: () => void;
    onRefresh?: () => void | Promise<void>;
    richError?: string | null;
    richLoading?: boolean;
}

export function MeeshoProductDetail({
    rich,
    deal,
    productUrl,
    onBack,
    onRefresh,
    richError,
    richLoading,
}: MeeshoProductDetailProps) {
    const [activeImage, setActiveImage] = useState<string | null>(null);
    const [showFullDesc, setShowFullDesc] = useState(false);
    const [showAllSpecs, setShowAllSpecs] = useState(false);
    const [showOffersOpen, setShowOffersOpen] = useState(false);

    useEffect(() => {
        const first = rich?.image || rich?.all_images?.[0] || deal?.image_url;
        if (first && !activeImage) setActiveImage(first);
    }, [rich?.image, rich?.all_images, deal?.image_url]);

    const mainImage = activeImage || rich?.image || rich?.all_images?.[0] || deal?.image_url;
    const allImages = rich?.all_images?.length ? rich.all_images : (mainImage ? [mainImage] : []);

    const displayTitle = rich?.title || deal?.title || 'Product Details';
    const displayPrice = rich?.discounted_price ?? (deal?.price ? parseFloat(deal.price) : null);
    const displayOriginal = rich?.original_price;
    const displayDiscountPercent =
        rich?.discount_percent ??
        (displayOriginal != null && displayPrice != null && displayOriginal > displayPrice
            ? Math.round(((displayOriginal - displayPrice) / displayOriginal) * 100)
            : null);
    const displayDiscountAmount =
        rich?.discount_amount ??
        (displayOriginal != null && displayPrice != null && displayOriginal > displayPrice
            ? displayOriginal - displayPrice
            : null);

    const specsEntries = Object.entries(rich?.full_specifications || {});
    const visibleSpecs = showAllSpecs ? specsEntries : specsEntries.slice(0, 10);

    const { offers: displayOffers } = filterBadgesAndOffers(rich?.badges ?? null, rich?.all_offers ?? null);

    const displaySoldBy = sanitizeSellerDisplay(rich?.sold_by);
    const displaySellerName = sanitizeSellerDisplay(rich?.seller_name);
    const displayFulfilledBy = sanitizeSellerDisplay(rich?.fulfilled_by);
    const showSellerSection = displaySoldBy || (displaySellerName && displaySellerName !== displaySoldBy) || displayFulfilledBy;

    return (
        <div className="min-h-screen bg-[#fafafa] pb-16">
            <div className="border-b border-gray-200 sticky top-0 z-10 bg-white shadow-sm">
                <div className="max-w-5xl mx-auto px-4 py-3 flex items-center gap-3">
                    {onBack && (
                        <button onClick={onBack} className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors">
                            <ArrowLeft size={18} />
                        </button>
                    )}
                    <span className="text-sm font-semibold text-gray-800 truncate flex-1">{displayTitle}</span>
                    {onRefresh && (
                        <button
                            onClick={() => onRefresh()}
                            disabled={richLoading}
                            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition-colors disabled:opacity-50"
                            title="Refresh price and details"
                        >
                            <RefreshCw size={18} className={richLoading ? 'animate-spin' : ''} />
                        </button>
                    )}
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
                {richLoading && (
                    <div className="fixed inset-0 z-40 flex items-end justify-center pb-8 pointer-events-none">
                        <div className="bg-white border border-gray-200 text-gray-700 text-xs font-medium px-4 py-2 rounded shadow-lg flex items-center gap-2">
                            <div className="w-3 h-3 border-2 border-pink-200 border-t-[#e91e8c] rounded-full animate-spin" />
                            Loading Meesho product details...
                        </div>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-3">
                        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden h-[360px] flex items-center justify-center p-6">
                            {mainImage ? (
                                <img src={mainImage} alt={displayTitle} className="w-full h-full object-contain hover:scale-105 transition-transform duration-300" />
                            ) : (
                                <div className="flex flex-col items-center gap-2 text-gray-300">
                                    <Images size={40} />
                                    <span className="text-xs">No image available</span>
                                </div>
                            )}
                        </div>
                        {allImages.length > 1 && (
                            <div className="flex gap-2 overflow-x-auto pb-1">
                                {allImages.slice(0, 8).map((img, i) => (
                                    <button
                                        key={i}
                                        onClick={() => setActiveImage(img)}
                                        className={`flex-shrink-0 w-14 h-14 rounded-lg border-2 overflow-hidden transition-all ${activeImage === img ? 'border-[#e91e8c] ring-1 ring-[#e91e8c]/30' : 'border-gray-200 hover:border-gray-300'}`}
                                    >
                                        <img src={img} alt={`View ${i + 1}`} className="w-full h-full object-contain p-1" />
                                    </button>
                                ))}
                            </div>
                        )}
                        {rich?.product_video_url && (
                            <a
                                href={rich.product_video_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#e91e8c] bg-pink-50 rounded-lg border border-pink-100"
                            >
                                <PlayCircle size={14} /> Watch Product Video
                            </a>
                        )}
                    </div>

                    <div className="space-y-4">
                        {rich?.brand && (
                            <p className="text-xs font-bold uppercase tracking-widest text-[#e91e8c]">{rich.brand}</p>
                        )}
                        <h1 className="text-xl md:text-2xl font-bold text-gray-900 leading-tight">{displayTitle}</h1>
                        {rich?.category && (
                            <div className="flex items-center gap-1.5 text-xs text-gray-500 flex-wrap">
                                <span className="bg-gray-100 rounded-md px-2 py-0.5">{rich.category}</span>
                                {rich?.subcategory && (
                                    <>
                                        <span>/</span>
                                        <span className="bg-gray-100 rounded-md px-2 py-0.5">{rich.subcategory}</span>
                                    </>
                                )}
                            </div>
                        )}

                        {rich?.average_rating != null && (
                            <div className="flex items-center gap-3">
                                <a href="#reviews" className="flex items-center gap-1.5 px-2 py-1 rounded hover:bg-amber-50 transition-colors">
                                    <span className="font-bold text-amber-600 text-sm">{rich.average_rating.toFixed(1)}</span>
                                    <Star size={14} className="text-amber-500 fill-amber-500" />
                                </a>
                                <StarRating rating={rich.average_rating} />
                                {rich.total_ratings_count != null && (
                                    <a href="#reviews" className="text-xs text-[#e91e8c] hover:underline">
                                        {rich.total_ratings_count.toLocaleString()} ratings
                                    </a>
                                )}
                            </div>
                        )}

                        <div className="bg-white rounded-lg border border-gray-200 p-5 space-y-3">
                            <div className="flex items-end gap-3 flex-wrap">
                                {displayPrice != null && (
                                    <span className="text-2xl font-bold text-gray-900">{fmt(displayPrice)}</span>
                                )}
                                {displayOriginal != null && displayOriginal !== displayPrice && (
                                    <span className="text-sm text-gray-500 line-through">{fmt(displayOriginal)}</span>
                                )}
                                {displayDiscountPercent != null && displayDiscountPercent > 0 && (
                                    <span className="px-2 py-0.5 text-xs font-bold rounded text-white bg-gradient-to-r from-pink-400 to-purple-500">
                                        {displayDiscountPercent}% off
                                    </span>
                                )}
                            </div>
                            {displayDiscountAmount != null && displayDiscountAmount > 0 && (
                                <p className="text-sm text-pink-600 font-medium">You save {fmt(displayDiscountAmount)}</p>
                            )}
                            {rich?.offer_label && !isPlaceholderOrJunk(rich.offer_label) && (
                                <div className="flex items-center gap-2 text-xs rounded-lg px-3 py-2 border border-pink-100 bg-pink-50 text-gray-800">
                                    <Tag size={12} className="text-[#e91e8c]" />
                                    <span>{rich.offer_label}</span>
                                </div>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <div className={`flex items-center gap-2 text-sm font-medium ${rich?.in_stock !== false ? 'text-green-600' : 'text-red-600'}`}>
                                <Package size={14} />
                                {rich?.in_stock !== false ? 'In Stock' : 'Out of Stock'}
                                {rich?.stock_left && <span className="text-amber-600 font-normal">— {rich.stock_left}</span>}
                            </div>
                            {rich?.pincode_based_delivery && (
                                <p className="text-xs text-gray-500">Delivery depends on pincode</p>
                            )}
                        </div>

                        <div className="flex gap-3 pt-2">
                            {productUrl && (
                                <a
                                    href={productUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex-1 flex items-center justify-center gap-2 px-5 py-3 text-white rounded-lg font-bold text-sm shadow hover:opacity-95 transition-opacity bg-gradient-to-r from-pink-400 to-purple-500"
                                >
                                    Buy on Meesho <ExternalLink size={15} />
                                </a>
                            )}
                            <button className="p-3 rounded-lg border border-gray-200 text-gray-400 hover:text-rose-500 hover:border-rose-200 bg-white transition-colors">
                                <Heart size={18} />
                            </button>
                        </div>
                    </div>
                </div>

                {showSellerSection && (
                    <div className="bg-white rounded-lg border border-gray-200 p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <ShieldCheck size={15} className="text-[#e91e8c]" /> Seller
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-700">
                            {displaySoldBy && <div><p className="text-gray-500 text-xs mb-0.5">Sold by</p><p className="font-medium text-gray-900">{displaySoldBy}</p></div>}
                            {displaySellerName && displaySellerName !== displaySoldBy && (
                                <div><p className="text-gray-500 text-xs mb-0.5">Seller</p><p className="font-medium text-gray-900">{displaySellerName}</p></div>
                            )}
                            {displayFulfilledBy && <div><p className="text-gray-500 text-xs mb-0.5">Fulfilled by</p><p className="font-medium text-gray-900">{displayFulfilledBy}</p></div>}
                        </div>
                    </div>
                )}

                {displayOffers.length > 0 && (
                    <div className="bg-white rounded-lg border border-gray-200 p-5">
                        <button
                            type="button"
                            onClick={() => setShowOffersOpen((v) => !v)}
                            className="w-full flex items-center justify-between text-left text-sm font-bold text-gray-900 gap-2"
                        >
                            <span className="flex items-center gap-2">
                                <Tag size={15} className="text-[#e91e8c]" /> Available offers
                                <span className="text-xs font-normal text-gray-500">({displayOffers.length})</span>
                            </span>
                            {showOffersOpen ? <ChevronUp size={18} className="text-gray-500 flex-shrink-0" /> : <ChevronDown size={18} className="text-gray-500 flex-shrink-0" />}
                        </button>
                        {showOffersOpen && (
                            <ul className="space-y-2 mt-3">
                                {displayOffers.map((offer, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 bg-[#e91e8c]" />
                                        {offer}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}

                {(rich?.long_description || rich?.short_description) && (
                    <div id="about" className="bg-white rounded-lg border border-gray-200 p-5">
                        <h2 className="text-base font-bold text-gray-900 mb-3 flex items-center gap-2">
                            <Info size={16} className="text-[#e91e8c]" /> About this product
                        </h2>
                        <div className={`text-sm text-gray-700 leading-relaxed whitespace-pre-line ${!showFullDesc ? 'line-clamp-6' : ''}`}>
                            {rich.long_description || rich.short_description}
                        </div>
                        {(rich.long_description?.length || 0) > 300 && (
                            <button onClick={() => setShowFullDesc((v) => !v)} className="mt-2 text-sm font-medium text-[#e91e8c] flex items-center gap-1">
                                {showFullDesc ? <><ChevronUp size={14} /> Show less</> : <><ChevronDown size={14} /> Read more</>}
                            </button>
                        )}
                    </div>
                )}

                {(rich?.average_rating != null || isRealReview(rich?.top_positive_review) || isRealReview(rich?.top_critical_review)) && (
                    <div id="reviews" className="bg-white rounded-lg border border-gray-200 p-5">
                        <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <Star size={16} className="text-amber-400 fill-amber-400" /> Customer reviews
                        </h2>
                        {rich.average_rating != null && (
                            <div className="flex items-center gap-2 flex-wrap mb-4">
                                <span className="text-2xl font-bold text-gray-900">{rich.average_rating.toFixed(1)}</span>
                                <StarRating rating={rich.average_rating} />
                                {rich.total_ratings_count != null && (
                                    <span className="text-sm text-gray-500">{rich.total_ratings_count.toLocaleString()} ratings</span>
                                )}
                            </div>
                        )}
                        {(isRealReview(rich?.top_positive_review) || isRealReview(rich?.top_critical_review)) && (
                            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {rich?.top_positive_review && isRealReview(rich.top_positive_review) && (
                                    <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-100">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 mb-2">Top positive review</p>
                                        <p className="text-sm font-semibold text-gray-900 mb-1">{rich.top_positive_review.title}</p>
                                        <p className="text-sm text-gray-600 line-clamp-4">{rich.top_positive_review.body}</p>
                                    </div>
                                )}
                                {rich?.top_critical_review && isRealReview(rich.top_critical_review) && (
                                    <div className="bg-amber-50 rounded-lg p-4 border border-amber-100">
                                        <p className="text-[10px] font-bold uppercase tracking-wide text-amber-700 mb-2">Top critical review</p>
                                        <p className="text-sm font-semibold text-gray-900 mb-1">{rich.top_critical_review.title}</p>
                                        <p className="text-sm text-gray-600 line-clamp-4">{rich.top_critical_review.body}</p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {specsEntries.length > 0 && (
                    <div className="bg-white rounded-lg border border-gray-200 p-5">
                        <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <Award size={16} className="text-[#e91e8c]" /> Product details
                        </h2>
                        <div className="divide-y divide-gray-100">
                            {visibleSpecs.map(([k, v]) => (
                                <div key={k} className="flex py-2.5 gap-4">
                                    <span className="text-sm text-gray-500 w-40 flex-shrink-0 font-medium">{k}</span>
                                    <span className="text-sm text-gray-800 flex-1">{String(v ?? '—')}</span>
                                </div>
                            ))}
                        </div>
                        {specsEntries.length > 10 && (
                            <button onClick={() => setShowAllSpecs((v) => !v)} className="mt-3 text-sm font-medium text-[#e91e8c] flex items-center gap-1">
                                {showAllSpecs ? <><ChevronUp size={14} /> Show less</> : <><ChevronDown size={14} /> Show all {specsEntries.length} details</>}
                            </button>
                        )}
                    </div>
                )}

                {richError && !richLoading && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
                        <span className="font-semibold">Note:</span> Full details could not be loaded ({richError}). Showing available info.
                    </div>
                )}

                <p className="text-center text-xs text-gray-400 pt-2">Product information from Meesho. DealDrop is not the seller.</p>
            </div>
        </div>
    );
}

export default MeeshoProductDetail;
