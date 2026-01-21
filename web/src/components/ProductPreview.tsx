import { ExternalLink, Tag } from 'lucide-react';
import type { ProductData } from '../types';
import './ProductPreview.css';

interface ProductPreviewProps {
    product: ProductData;
}

const platformLogos: Record<string, string> = {
    amazon: '🛒',
    flipkart: '🛍️',
    myntra: '👗',
    ajio: '👔',
    meesho: '🏪',
};

const platformNames: Record<string, string> = {
    amazon: 'Amazon',
    flipkart: 'Flipkart',
    myntra: 'Myntra',
    ajio: 'Ajio',
    meesho: 'Meesho',
};

export default function ProductPreview({ product }: ProductPreviewProps) {
    const formatPrice = (price: number | null) => {
        if (price === null) return 'Price not available';
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0,
        }).format(price);
    };

    return (
        <div className="product-preview glass animate-fadeIn hover-lift">
            {/* Store Badge */}
            <div className="store-badge">
                <span className="store-icon">{platformLogos[product.store] || '🛒'}</span>
                <span className="store-name">{platformNames[product.store] || product.store}</span>
            </div>

            {/* Product Image */}
            <div className="image-container">
                <img
                    src={product.image}
                    alt={product.title}
                    className="product-image"
                    loading="lazy"
                />
            </div>

            {/* Product Info */}
            <div className="product-info">
                <h3 className="product-title">{product.title}</h3>

                <div className="price-container">
                    {product.price !== null ? (
                        <>
                            <span className="price">{formatPrice(product.price)}</span>
                            <Tag className="price-icon" size={18} />
                        </>
                    ) : (
                        <span className="price-unavailable">Price not available</span>
                    )}
                </div>

                <a
                    href={product.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="grab-deal-btn"
                >
                    <span>Grab Deal</span>
                    <ExternalLink size={18} />
                </a>
            </div>
        </div>
    );
}
