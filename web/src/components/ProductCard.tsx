import React, { useMemo } from 'react';
import type { ProductData, ProductResponse, Deal } from '../types';
import { EliteCard } from './cards/EliteCard';
import { EliteCardSkeleton } from './cards/EliteCardSkeleton';

interface ProductCardProps {
    product: ProductData | ProductResponse | Deal;
    onDelete?: () => void;
    onEdit?: () => void;
    index?: number;
    isLoading?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
    product,
    index = 0,
    onDelete,
    onEdit,
    isLoading = false
}) => {
    // Normalization Layer: Convert various types to the standard Deal format for EliteCard
    const normalizedDeal = useMemo((): Deal => {
        // If it's already a Deal (has 'image_url' and 'profit_link')
        if ('image_url' in product && 'profit_link' in product) {
            return product as Deal;
        }

        // If it's ProductData (from preview)
        if ('image' in product && 'store' in product) {
            const p = product as ProductData;
            return {
                id: 'preview',
                title: p.title,
                image_url: p.image,
                price: p.price?.toString() || '0',
                platform: p.store,
                profit_link: p.url,
                original_link: p.url,
                merchant_url: p.store,
                posted_by: 'system',
                deal_type: 'admin',
                clicks: 0,
                is_premium: false,
                status: 'verified',
                created_at: new Date().toISOString()
            };
        }

        // If it's ProductResponse (from advanced search)
        const resp = product as ProductResponse;
        return {
            id: resp.id,
            title: resp.title,
            image_url: resp.primary_image,
            price: resp.best_price?.toString() || '0',
            platform: resp.best_platform || 'unknown',
            profit_link: '#',
            original_link: '#',
            merchant_url: resp.best_platform || 'unknown',
            posted_by: 'system',
            deal_type: 'admin',
            clicks: 0,
            is_premium: false,
            status: 'verified',
            created_at: resp.created_at
        };
    }, [product]);

    if (isLoading) return <EliteCardSkeleton />;

    return (
        <EliteCard
            deal={normalizedDeal}
            index={index}
            onDelete={onDelete}
            onEdit={onEdit}
        />
    );
};

export default React.memo(ProductCard);
