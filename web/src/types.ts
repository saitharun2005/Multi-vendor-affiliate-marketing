export interface Deal {
    id: string;
    title: string;
    description?: string;
    price: string | null;
    profit_link: string;
    original_link: string;
    image_url: string;
    merchant_url: string; // Store name/domain
    platform: Platform;
    posted_by: string | null;
    username?: string; // Stored display name of the poster
    deal_type: 'user_direct' | 'user_converted' | 'admin';
    clicks: number;
    is_premium: boolean;
    status: 'pending' | 'approved' | 'rejected' | 'verified';
    created_at: string;
    channel_id?: string | null;
    channel_name?: string; // For display purposes
    // New fields for advanced features
    product_id?: string;
    quality_score?: number;
    engagement_count?: number;
    is_expired?: boolean;
    expired_at?: string;
    likes_count?: number;
    saves_count?: number;
    shares_count?: number;
    // Client-side flags
    is_liked?: boolean;
    is_saved?: boolean;
}


export type Platform = 'amazon' | 'flipkart' | 'myntra' | 'ajio' | 'meesho' | 'jiomart' | 'croma' | 'reliancedigital' | 'tatacliq' | 'nykaa' | 'generic' | 'unknown';

export interface ProductData {
    title: string;
    image: string;
    price: number | null;
    currency: string;
    store: Platform;
    url: string;
}

export interface ErrorResponse {
    error: string;
    detail?: string;
}

export interface PreviewRequest {
    url: string;
}

export interface Channel {
    id: string;
    name: string;
    description?: string;
    avatar_url?: string;
    created_by: string;
    creator_username?: string;
    subscriber_count: number;
    deal_count: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    is_subscribed?: boolean; // Client-side flag
}

export interface ChannelSubscription {
    id: string;
    channel_id: string;
    user_id: string;
    subscribed_at: string;
}

export type NotificationType = 'channel_deal' | 'price_alert' | 'promo' | 'system';

export interface UserNotification {
    id: string;
    user_id: string;
    type: NotificationType;
    title: string;
    body: string | null;
    data: Record<string, unknown>;
    read_at: string | null;
    created_at: string;
}

// ============================================
// ADVANCED FEATURES TYPES
// ============================================

export interface Product {
    id: string;
    title: string;
    normalized_title: string;
    primary_image: string;
    brand?: string;
    category?: string;
    fingerprint: string;
    created_at: string;
    updated_at: string;
}

export interface ProductStore {
    id: string;
    product_id: string;
    platform: Platform;
    current_price: number | null;
    currency: string;
    is_available: boolean;
    url: string;
    last_checked: string;
}

export interface PriceHistory {
    id: string;
    product_id: string;
    platform: Platform;
    price: number;
    currency: string;
    is_available: boolean;
    recorded_at: string;
}

export interface PriceTrend {
    current_price: number | null;
    lowest_price: number | null;
    highest_price: number | null;
    average_price: number | null;
    median_price: number | null;
    trend: 'increasing' | 'decreasing' | 'stable' | 'unavailable';
    change_percentage: number;
    data_points: number;
}

export interface PriceChartData {
    date: string;
    price: number;
    platform: Platform;
    available: boolean;
}

export interface WatchlistItem {
    id: string;
    user_id: string;
    product_id: string;
    added_at: string;
    product?: Product;
    current_price?: number;
    best_platform?: Platform;
    available_stores?: number;
}

export interface PriceAlert {
    id: string;
    user_id: string;
    product_id: string;
    platform: Platform | 'any';
    target_price: number;
    is_active: boolean;
    triggered_at?: string;
    created_at: string;
    product?: Product;
}

export interface EngagementStatus {
    deal_id: string;
    likes_count: number;
    saves_count: number;
    shares_count: number;
    engagement_count: number;
    quality_score: number;
    is_liked?: boolean;
    is_saved?: boolean;
}

export interface ProductResponse {
    id: string;
    title: string;
    primary_image: string;
    brand?: string;
    category?: string;
    stores: ProductStore[];
    best_price: number | null;
    best_platform: Platform | null;
    created_at: string;
}

export interface PriceHistoryResponse {
    product_id: string;
    history: PriceHistory[];
    trend: PriceTrend;
    chart_data: PriceChartData[];
}

export interface ExternalPriceHistoryResponse {
    provider: string;
    embed_url: string | null;
    search_url: string;
    resolved: boolean;
}

export type AISource = 'database' | 'database_relaxed' | 'web' | 'none';

export interface AIProductResult {
    id: string;
    title: string;
    price: string;
    profit_link: string;
    original_link?: string;
    image_url: string;
    platform: Platform | string;
    merchant_url?: string;
    is_premium?: boolean;
    source?: AISource | 'web';
    match_score?: number;
}

export interface AIChatResponse {
    success: boolean;
    response: string;
    products: AIProductResult[];
    source?: AISource;
    applied_filters?: {
        query?: string;
        category?: string | null;
        brand?: string | null;
        min_price?: number | null;
        max_price?: number | null;
    };
    used_relaxed_filters?: boolean;
    suggestions?: string[];
    next_actions?: string[];
    stats?: {
        db_count: number;
        web_count: number;
        total_count: number;
    };
}

export interface AIChatOptions {
    categories: string[];
    brands: string[];
}


// ============================================
// RICH PRODUCT DATA (from POST /extract)
// ============================================

export interface RichReview {
    title: string;
    body: string;
}

export interface RichVariant {
    name: string | null;
    value: string | null;
    price: number | null;
}

export type RichSpecificationValue = string | number | boolean | null;

export interface RichProductData {
    // Identity
    title: string | null;
    brand: string | null;
    store: string | null;
    url: string | null;
    // Pricing
    original_price: number | null;
    discounted_price: number | null;
    discount_percent: number | null;
    discount_amount: number | null;
    offer_label: string | null;
    all_offers: string[] | null;
    emi_options: string | null;
    // Media
    image: string | null;
    all_images: string[] | null;
    product_video_url: string | null;
    // Product Info
    short_description: string | null;
    long_description: string | null;
    category: string | null;
    subcategory: string | null;
    sub_subcategory: string | null;
    tags: string[] | null;
    product_id: string | null;
    color: string | null;
    size: string | null;
    all_variants: RichVariant[] | null;
    // Ratings & Reviews
    average_rating: number | null;
    total_ratings_count: number | null;
    total_reviews_count: number | null;
    rating_breakdown: Record<string, number> | null;
    top_positive_review: RichReview | null;
    top_critical_review: RichReview | null;
    // Stock & Delivery
    in_stock: boolean | null;
    stock_left: string | null;
    delivery_estimate: string | null;
    free_delivery: boolean | null;
    delivery_charge: number | null;
    pincode_based_delivery: boolean | null;
    // Seller
    seller_name: string | null;
    seller_rating: string | null;
    sold_by: string | null;
    fulfilled_by: string | null;
    // Badges
    badges: string[] | null;
    sponsored: boolean | null;
    // Specifications
    full_specifications: Record<string, RichSpecificationValue> | null;
}
