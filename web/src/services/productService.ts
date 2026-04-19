import type {
    ProductResponse,
    PriceHistoryResponse,
    Product,
    ProductData,
    ExternalPriceHistoryResponse,
    RichProductData,
    RichVariant,
    RichSpecificationValue,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://dealdropbackend.onrender.com';

const asString = (value: unknown): string | null => {
    if (typeof value !== 'string') return null;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
};

const asNumber = (value: unknown): number | null => {
    if (value === null || value === undefined || value === '') return null;
    if (typeof value === 'number') return Number.isFinite(value) ? value : null;
    const parsed = Number(String(value).replace(/,/g, '').trim());
    return Number.isFinite(parsed) ? parsed : null;
};

const asBoolean = (value: unknown): boolean | null => {
    if (value === null || value === undefined) return null;
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
        const text = value.trim().toLowerCase();
        if (text === 'true') return true;
        if (text === 'false') return false;
    }
    return null;
};

const asStringArray = (value: unknown): string[] | null => {
    if (!Array.isArray(value)) return null;
    const out = value.map(v => asString(v)).filter((v): v is string => Boolean(v));
    return out.length > 0 ? out : null;
};

const asVariants = (value: unknown): RichVariant[] | null => {
    if (!Array.isArray(value)) return null;
    const variants: RichVariant[] = value
        .map((item): RichVariant | null => {
            if (!item || typeof item !== 'object') return null;
            const obj = item as Record<string, unknown>;
            const name = asString(obj.name);
            const variantValue = asString(obj.value);
            const price = asNumber(obj.price);
            if (!name && !variantValue && price === null) return null;
            return { name, value: variantValue, price };
        })
        .filter((v): v is RichVariant => Boolean(v));
    return variants.length > 0 ? variants : null;
};

const asRatingBreakdown = (value: unknown): Record<string, number> | null => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        const n = asNumber(v);
        if (n !== null) out[k] = n;
    }
    return Object.keys(out).length > 0 ? out : null;
};

const asReview = (value: unknown): { title: string; body: string } | null => {
    if (!value || typeof value !== 'object') return null;
    const obj = value as Record<string, unknown>;
    const title = asString(obj.title);
    const body = asString(obj.body);
    if (!title && !body) return null;
    return { title: title || '', body: body || '' };
};

const asSpecifications = (value: unknown): Record<string, RichSpecificationValue> | null => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const out: Record<string, RichSpecificationValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
            out[k] = v;
            continue;
        }
        if (Array.isArray(v)) {
            out[k] = v.map(x => String(x)).join(', ');
            continue;
        }
        out[k] = JSON.stringify(v);
    }
    return Object.keys(out).length > 0 ? out : null;
};

const normalizeRichProductData = (raw: unknown): RichProductData => {
    const data = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    return {
        title: asString(data.title),
        brand: asString(data.brand),
        store: asString(data.store),
        url: asString(data.url),
        original_price: asNumber(data.original_price),
        discounted_price: asNumber(data.discounted_price),
        discount_percent: asNumber(data.discount_percent),
        discount_amount: asNumber(data.discount_amount),
        offer_label: asString(data.offer_label),
        all_offers: asStringArray(data.all_offers),
        emi_options: asString(data.emi_options),
        image: asString(data.image),
        all_images: asStringArray(data.all_images),
        product_video_url: asString(data.product_video_url),
        short_description: asString(data.short_description),
        long_description: asString(data.long_description),
        category: asString(data.category),
        subcategory: asString(data.subcategory),
        sub_subcategory: asString(data.sub_subcategory),
        tags: asStringArray(data.tags),
        product_id: asString(data.product_id),
        color: asString(data.color),
        size: asString(data.size),
        all_variants: asVariants(data.all_variants),
        average_rating: asNumber(data.average_rating),
        total_ratings_count: asNumber(data.total_ratings_count),
        total_reviews_count: asNumber(data.total_reviews_count),
        rating_breakdown: asRatingBreakdown(data.rating_breakdown),
        top_positive_review: asReview(data.top_positive_review),
        top_critical_review: asReview(data.top_critical_review),
        in_stock: asBoolean(data.in_stock),
        stock_left: asString(data.stock_left),
        delivery_estimate: asString(data.delivery_estimate),
        free_delivery: asBoolean(data.free_delivery),
        delivery_charge: asNumber(data.delivery_charge),
        pincode_based_delivery: asBoolean(data.pincode_based_delivery),
        seller_name: asString(data.seller_name),
        seller_rating: asString(data.seller_rating),
        sold_by: asString(data.sold_by),
        fulfilled_by: asString(data.fulfilled_by),
        badges: asStringArray(data.badges),
        sponsored: asBoolean(data.sponsored),
        full_specifications: asSpecifications(data.full_specifications),
    };
};

export const productService = {
    /**
     * Process a product URL and create/update product
     */
    async processUrl(url: string, userId?: string): Promise<ProductResponse> {
        const response = await fetch(`${API_BASE_URL}/api/products/process`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url, user_id: userId }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to process URL');
        }

        return response.json();
    },

    /**
     * Get product details with all stores
     */
    async getProduct(productId: string): Promise<ProductResponse> {
        const response = await fetch(`${API_BASE_URL}/api/products/${productId}`);

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to get product');
        }

        return response.json();
    },

    /**
     * Get price history for a product
     */
    async getPriceHistory(productId: string, days: number = 30): Promise<PriceHistoryResponse> {
        const response = await fetch(
            `${API_BASE_URL}/api/products/${productId}/history?days=${days}`
        );

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to get price history');
        }

        return response.json();
    },

    /**
     * Get all deals for a product
     */
    async getProductDeals(productId: string): Promise<{ product_id: string; deals: any[] }> {
        const response = await fetch(`${API_BASE_URL}/api/products/${productId}/deals`);

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to get product deals');
        }

        return response.json();
    },

    /**
     * Search products with filters
     */
    async searchProducts(params: {
        query?: string;
        category?: string;
        brand?: string;
        min_price?: number;
        max_price?: number;
        limit?: number;
    }): Promise<{
        query: string;
        filters: any;
        results: Product[];
        count: number;
    }> {
        const queryParams = new URLSearchParams();

        if (params.query) queryParams.append('query', params.query);
        if (params.category) queryParams.append('category', params.category);
        if (params.brand) queryParams.append('brand', params.brand);
        if (params.min_price !== undefined) queryParams.append('min_price', params.min_price.toString());
        if (params.max_price !== undefined) queryParams.append('max_price', params.max_price.toString());
        if (params.limit) queryParams.append('limit', params.limit.toString());

        const response = await fetch(`${API_BASE_URL}/api/products/search?${queryParams}`);

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to search products');
        }

        return response.json();
    },

    /**
     * Merge duplicate products (admin only)
     */
    async mergeProducts(primaryProductId: string, duplicateProductId: string): Promise<{
        success: boolean;
        message: string;
        primary_product_id: string;
    }> {
        const response = await fetch(`${API_BASE_URL}/api/products/merge`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                primary_product_id: primaryProductId,
                duplicate_product_id: duplicateProductId,
            }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to merge products');
        }

        return response.json();
    },

    /**
     * Resolve external price history embed URL (ProductHistory.in)
     */
    async getExternalPriceHistory(params: {
        url: string;
        platform?: string;
        title?: string;
    }): Promise<ExternalPriceHistoryResponse> {
        const queryParams = new URLSearchParams();
        queryParams.append('url', params.url);
        if (params.platform) queryParams.append('platform', params.platform);
        if (params.title) queryParams.append('title', params.title);

        const response = await fetch(`${API_BASE_URL}/api/products/external-history?${queryParams}`);

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to resolve external price history');
        }

        return response.json();
    },

    /**
     * Compare prices across stores by query
     */
    async compareProducts(query: string): Promise<ProductData[]> {
        const response = await fetch(`${API_BASE_URL}/compare`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to compare products');
        }

        return response.json();
    },

    /**
     * Extract rich product data (40+ fields) from a product URL.
     * @param refresh - If true, bypass cache and fetch fresh data (e.g. for latest price).
     */
    async extractRich(url: string, options?: { refresh?: boolean }): Promise<RichProductData> {
        const body: { url: string; refresh?: boolean } = { url };
        if (options?.refresh) body.refresh = true;
        const response = await fetch(`${API_BASE_URL}/extract`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error((error as any).detail || 'Failed to extract product data');
        }
        const raw = await response.json();
        return normalizeRichProductData(raw);
    },
};
