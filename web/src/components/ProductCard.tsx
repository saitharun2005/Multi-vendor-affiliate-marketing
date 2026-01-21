
import { ExternalLink, Tag, Trash2, Edit2, Copy, Check, Share2 } from 'lucide-react';
import { useState } from 'react';
import type { ProductData } from '../types';

interface ProductCardProps {
    product: ProductData;
    onDelete?: () => void;
    onEdit?: () => void;
    layout?: 'grid' | 'list';
}

const platformLogos: Record<string, string> = {
    amazon: 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Amazon_icon.svg',
    flipkart: 'https://uxwing.com/wp-content/themes/uxwing/download/brands-and-social-media/flipkart-icon.png',
    myntra: 'https://upload.wikimedia.org/wikipedia/commons/d/d5/Myntra_logo.png', // Fallback/Added for consistency
    ajio: 'https://assets.ajio.com/static/img/Ajio-Logo.svg', // Fallback
    meesho: 'https://meesho.com/_next/static/media/meesho-logo-white.a6b999.png', // Might need better one, but user focused on Amz/Flip
};

const platformNames: Record<string, string> = {
    amazon: 'Amazon',
    flipkart: 'Flipkart',
    myntra: 'Myntra',
    ajio: 'Ajio',
    meesho: 'Meesho',
};

export default function ProductCard({ product, onDelete, onEdit, layout = 'list' }: ProductCardProps) {
    const [copied, setCopied] = useState(false);

    const formatPrice = (price: number | null) => {
        if (price === null) return 'Price not available';
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(price);
    };

    const handleCopyLink = (e: React.MouseEvent) => {
        e.preventDefault();
        navigator.clipboard.writeText(product.url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const handleShare = async (e: React.MouseEvent) => {
        e.preventDefault();
        if (navigator.share) {
            try {
                await navigator.share({
                    title: product.title,
                    text: `Check out this deal: ${product.title} - ${formatPrice(product.price)}`,
                    url: product.url,
                });
            } catch (err) {
                console.log('Error sharing:', err);
            }
        } else {
            handleCopyLink(e);
        }
    };

    return (
        <div className="group w-full bg-slate-800/50 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 relative flex h-48">
            {/* Action Buttons (Overlay) */}
            {(onDelete || onEdit) && (
                <div className="absolute top-2 left-2 z-20 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    {onEdit && (
                        <button onClick={(e) => { e.preventDefault(); onEdit(); }} className="p-1.5 bg-blue-500/80 text-white rounded-full shadow-lg hover:scale-110 transition-transform">
                            <Edit2 size={14} />
                        </button>
                    )}
                    {onDelete && (
                        <button onClick={(e) => { e.preventDefault(); onDelete(); }} className="p-1.5 bg-red-500/80 text-white rounded-full shadow-lg hover:scale-110 transition-transform">
                            <Trash2 size={14} />
                        </button>
                    )}
                </div>
            )}

            {/* Image Section (Left - 40%) */}
            <div className="w-[40%] bg-white flex-shrink-0 p-3 flex items-center justify-center relative">
                <div className="absolute top-2 left-2 z-10 transition-transform duration-300 group-hover:scale-110" title={platformNames[product.store]}>
                    {['amazon', 'flipkart'].includes(product.store) ? (
                        <img
                            src={platformLogos[product.store]}
                            alt={product.store}
                            className="w-5 h-5 object-contain drop-shadow-md"
                        />
                    ) : (
                        <span className="text-xl drop-shadow-md filter grayscale opacity-80">
                            {product.store === 'myntra' ? '👗' : product.store === 'ajio' ? '👔' : '🏪'}
                        </span>
                    )}
                </div>
                <img
                    src={product.image}
                    alt={product.title}
                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                />
            </div>

            {/* Content Section (Right - 60%) */}
            <div className="w-[60%] p-3 flex flex-col justify-between relative bg-slate-800/40">
                <div>
                    <h3 className="text-sm font-semibold text-white line-clamp-3 leading-snug mb-1" title={product.title}>
                        {product.title}
                    </h3>
                    <div className="flex items-baseline gap-2">
                        {product.price !== null ? (
                            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
                                {formatPrice(product.price)}
                            </span>
                        ) : (
                            <span className="text-xs italic text-gray-400">Price N/A</span>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-4 gap-2 mt-auto">
                    <a
                        href={product.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="col-span-4 bg-white text-gray-900 px-3 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-2 hover:bg-gray-100 transition-colors shadow-lg active:scale-95"
                    >
                        Grab Deal <ExternalLink size={14} />
                    </a>
                    <button
                        onClick={handleCopyLink}
                        className="col-span-2 flex items-center justify-center gap-1.5 px-2 py-1.5 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-gray-300 transition-colors text-xs font-medium"
                        title="Copy Link"
                    >
                        {copied ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                        <span>Copy</span>
                    </button>
                    <button
                        onClick={handleShare}
                        className="col-span-2 flex items-center justify-center gap-1.5 px-2 py-1.5 bg-white/5 border border-white/10 rounded-lg hover:bg-white/10 text-gray-300 transition-colors text-xs font-medium"
                        title="Share Deal"
                    >
                        <Share2 size={12} />
                        <span>Share</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
