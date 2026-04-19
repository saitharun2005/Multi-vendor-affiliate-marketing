import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Database, Globe, Loader2, SendHorizontal, SlidersHorizontal, Sparkles, Wand2 } from 'lucide-react';
import type { AIChatOptions, AIProductResult, Deal } from '../types';
import { aiChatService } from '../services/aiChatService';
import ProductCard from '../components/ProductCard';
import { PageTransition } from '../components/PageTransitions';

type ChatRole = 'user' | 'assistant';

interface ChatMessage {
    id: number;
    role: ChatRole;
    text: string;
    source?: string;
    products?: AIProductResult[];
    suggestions?: string[];
    nextActions?: string[];
    usedRelaxedFilters?: boolean;
}

interface FilterState {
    category: string;
    brand: string;
    minPrice: string;
    maxPrice: string;
    strictFilters: boolean;
    allowWebFallback: boolean;
}

const QUICK_PROMPTS = [
    'Best phones under 20000',
    'Running shoes from nike',
    'Wireless earbuds under 3000',
    'Face serum deals',
];

const DEFAULT_OPTIONS: AIChatOptions = {
    categories: ['electronics', 'fashion', 'beauty', 'appliances', 'home', 'sports'],
    brands: [],
};
const MAX_PRODUCTS_PER_MESSAGE = 6;

const toDeal = (product: AIProductResult): Deal => {
    const platform = String(product.platform || 'unknown').toLowerCase() as Deal['platform'];
    const price = product.price && product.price !== 'Price N/A' ? product.price : '0';
    const link = product.profit_link || product.original_link || '#';

    return {
        id: product.id,
        title: product.title,
        description: product.source ? `Source: ${product.source}` : undefined,
        price,
        profit_link: link,
        original_link: product.original_link || link,
        image_url: product.image_url || '',
        merchant_url: product.merchant_url || platform,
        platform,
        posted_by: 'ai-assistant',
        username: 'AI Assistant',
        deal_type: 'admin',
        clicks: 0,
        is_premium: Boolean(product.is_premium),
        status: 'verified',
        created_at: new Date().toISOString(),
    };
};

const parseNumber = (value: string): number | undefined => {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : undefined;
};

const MessageProducts: React.FC<{ products: AIProductResult[] }> = React.memo(({ products }) => {
    const deals = useMemo(() => {
        return products.slice(0, MAX_PRODUCTS_PER_MESSAGE).map((product) => toDeal(product));
    }, [products]);

    if (deals.length === 0) return null;

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {deals.map((deal, index) => (
                <ProductCard key={`${deal.id}-${index}`} product={deal} index={index} />
            ))}
        </div>
    );
});

interface ChatMessageBlockProps {
    message: ChatMessage;
    onSuggestionPick: (suggestion: string) => void;
}

const ChatMessageBlock: React.FC<ChatMessageBlockProps> = React.memo(({ message, onSuggestionPick }) => {
    return (
        <div className={`space-y-3 ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
            <div
                className={`inline-block max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    message.role === 'user'
                        ? 'bg-gray-900 text-white'
                        : 'bg-indigo-50 text-gray-800 border border-indigo-100'
                }`}
            >
                {message.text}
            </div>

            {message.source && message.role === 'assistant' && (
                <div className="flex items-center gap-2 text-xs text-gray-500">
                    {message.source === 'web' ? (
                        <Globe className="w-3.5 h-3.5" />
                    ) : (
                        <Database className="w-3.5 h-3.5" />
                    )}
                    <span className="font-semibold uppercase tracking-[0.08em]">
                        Source: {message.source}
                    </span>
                    {message.usedRelaxedFilters && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                            Relaxed filters
                        </span>
                    )}
                </div>
            )}

            {message.suggestions && message.suggestions.length > 0 && message.role === 'assistant' && (
                <div className="flex flex-wrap gap-2">
                    {message.suggestions.map((suggestion) => (
                        <button
                            key={suggestion}
                            onClick={() => onSuggestionPick(suggestion)}
                            className="text-xs px-3 py-1.5 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                        >
                            {suggestion}
                        </button>
                    ))}
                </div>
            )}

            {message.products && message.products.length > 0 && <MessageProducts products={message.products} />}
        </div>
    );
});

const AIAssistant: React.FC = () => {
    const [options, setOptions] = useState<AIChatOptions>(DEFAULT_OPTIONS);
    const [filters, setFilters] = useState<FilterState>({
        category: '',
        brand: '',
        minPrice: '',
        maxPrice: '',
        strictFilters: false,
        allowWebFallback: true,
    });
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([
        {
            id: 1,
            role: 'assistant',
            text: 'Tell me what you want to buy. I will search DealDrop products first, then fallback to web results if needed.',
        },
    ]);
    const messageEndRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        let cancelled = false;
        const loadOptions = async () => {
            try {
                const data = await aiChatService.getOptions();
                if (cancelled) return;
                setOptions({
                    categories: data.categories.length ? data.categories : DEFAULT_OPTIONS.categories,
                    brands: data.brands,
                });
            } catch {
                if (cancelled) return;
                setOptions(DEFAULT_OPTIONS);
            }
        };
        void loadOptions();
        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        messageEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isLoading]);

    const lastAssistantActions = useMemo(() => {
        const last = [...messages].reverse().find((msg) => msg.role === 'assistant');
        return last?.nextActions ?? [];
    }, [messages]);

    const sendMessage = useCallback(async (textOverride?: string) => {
        const query = (textOverride ?? input).trim();
        if (!query || isLoading) return;

        const userMessage: ChatMessage = {
            id: Date.now(),
            role: 'user',
            text: query,
        };
        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setError(null);
        setIsLoading(true);

        try {
            const response = await aiChatService.chat({
                query,
                category: filters.category || undefined,
                brand: filters.brand || undefined,
                min_price: parseNumber(filters.minPrice),
                max_price: parseNumber(filters.maxPrice),
                strict_filters: filters.strictFilters,
                allow_web_fallback: filters.allowWebFallback,
                limit: 8,
            });

            const assistantMessage: ChatMessage = {
                id: Date.now() + 1,
                role: 'assistant',
                text: response.response || 'I could not generate a response.',
                source: response.source,
                products: response.products || [],
                suggestions: response.suggestions || [],
                nextActions: response.next_actions || [],
                usedRelaxedFilters: Boolean(response.used_relaxed_filters),
            };
            setMessages((prev) => [...prev, assistantMessage]);
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to search products';
            setError(message);
            setMessages((prev) => [
                ...prev,
                {
                    id: Date.now() + 2,
                    role: 'assistant',
                    text: `Search failed: ${message}`,
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    }, [filters.allowWebFallback, filters.brand, filters.category, filters.maxPrice, filters.minPrice, filters.strictFilters, input, isLoading]);

    const onQuickPrompt = useCallback((prompt: string) => {
        setInput(prompt);
        void sendMessage(prompt);
    }, [sendMessage]);

    const onFilterChange = useCallback((key: keyof FilterState, value: string | boolean) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
    }, []);

    const onSuggestionPick = useCallback((suggestion: string) => {
        setInput(suggestion);
    }, []);

    const onActionAppend = useCallback((action: string) => {
        setInput((prev) => {
            const base = prev.trim();
            return base ? `${base} ${action}` : action;
        });
    }, []);

    const resetFilters = useCallback(() => {
        setFilters({
            category: '',
            brand: '',
            minPrice: '',
            maxPrice: '',
            strictFilters: false,
            allowWebFallback: true,
        });
    }, []);

    const renderedMessages = useMemo(() => {
        return messages.map((message) => (
            <ChatMessageBlock key={message.id} message={message} onSuggestionPick={onSuggestionPick} />
        ));
    }, [messages, onSuggestionPick]);

    return (
        <PageTransition>
            <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-[320px,1fr] gap-6 pb-20">
                <aside className="space-y-4">
                    <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-2 mb-4">
                            <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
                            <h2 className="text-sm font-black uppercase tracking-[0.12em] text-gray-700">Smart Filters</h2>
                        </div>

                        <div className="space-y-3">
                            <label className="block">
                                <span className="text-xs font-semibold text-gray-500">Category</span>
                                <select
                                    value={filters.category}
                                    onChange={(event) => onFilterChange('category', event.target.value)}
                                    className="mt-1 w-full h-11 rounded-xl border border-gray-200 px-3 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
                                >
                                    <option value="">Any category</option>
                                    {options.categories.map((category) => (
                                        <option key={category} value={category}>
                                            {category}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="block">
                                <span className="text-xs font-semibold text-gray-500">Brand</span>
                                <input
                                    list="ai-brand-options"
                                    value={filters.brand}
                                    onChange={(event) => onFilterChange('brand', event.target.value)}
                                    placeholder="Any brand"
                                    className="mt-1 w-full h-11 rounded-xl border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
                                />
                                <datalist id="ai-brand-options">
                                    {options.brands.map((brand) => (
                                        <option key={brand} value={brand} />
                                    ))}
                                </datalist>
                            </label>

                            <div className="grid grid-cols-2 gap-2">
                                <label className="block">
                                    <span className="text-xs font-semibold text-gray-500">Min Price</span>
                                    <input
                                        value={filters.minPrice}
                                        onChange={(event) => onFilterChange('minPrice', event.target.value)}
                                        inputMode="decimal"
                                        placeholder="0"
                                        className="mt-1 w-full h-11 rounded-xl border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
                                    />
                                </label>
                                <label className="block">
                                    <span className="text-xs font-semibold text-gray-500">Max Price</span>
                                    <input
                                        value={filters.maxPrice}
                                        onChange={(event) => onFilterChange('maxPrice', event.target.value)}
                                        inputMode="decimal"
                                        placeholder="50000"
                                        className="mt-1 w-full h-11 rounded-xl border border-gray-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
                                    />
                                </label>
                            </div>

                            <label className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2">
                                <span className="text-xs font-semibold text-gray-600">Strict filters</span>
                                <input
                                    type="checkbox"
                                    checked={filters.strictFilters}
                                    onChange={(event) => onFilterChange('strictFilters', event.target.checked)}
                                    className="h-4 w-4"
                                />
                            </label>

                            <label className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2">
                                <span className="text-xs font-semibold text-gray-600">Web fallback</span>
                                <input
                                    type="checkbox"
                                    checked={filters.allowWebFallback}
                                    onChange={(event) => onFilterChange('allowWebFallback', event.target.checked)}
                                    className="h-4 w-4"
                                />
                            </label>

                            <button
                                onClick={resetFilters}
                                className="w-full h-10 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
                            >
                                Reset Filters
                            </button>
                        </div>
                    </div>

                    <div className="rounded-3xl border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-2 mb-3">
                            <Wand2 className="w-4 h-4 text-indigo-600" />
                            <h3 className="text-sm font-black uppercase tracking-[0.12em] text-gray-700">Quick Prompts</h3>
                        </div>
                        <div className="space-y-2">
                            {QUICK_PROMPTS.map((prompt) => (
                                <button
                                    key={prompt}
                                    onClick={() => onQuickPrompt(prompt)}
                                    className="w-full text-left px-3 py-2 rounded-xl border border-gray-200 hover:border-indigo-200 hover:bg-indigo-50/50 text-sm text-gray-700 transition-colors"
                                >
                                    {prompt}
                                </button>
                            ))}
                        </div>
                    </div>
                </aside>

                <section className="rounded-3xl border border-gray-200 bg-white shadow-sm min-h-[75vh] flex flex-col">
                    <div className="px-5 md:px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white grid place-items-center">
                                <Sparkles className="w-5 h-5" />
                            </div>
                            <div>
                                <h1 className="text-lg font-black tracking-tight text-gray-900">AI Shopping Assistant</h1>
                                <p className="text-xs text-gray-500">DB-first search with automatic web fallback</p>
                            </div>
                        </div>
                        {error && <p className="text-xs text-rose-500 font-semibold">{error}</p>}
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5">
                        {renderedMessages}

                        {isLoading && (
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <Loader2 className="w-4 h-4 animate-spin" />
                                Searching products...
                            </div>
                        )}
                        <div ref={messageEndRef} />
                    </div>

                    <div className="p-4 md:p-5 border-t border-gray-100 space-y-3">
                        {lastAssistantActions.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {lastAssistantActions.map((action) => (
                                    <button
                                        key={action}
                                        onClick={() => onActionAppend(action)}
                                        className="px-3 py-1.5 text-xs rounded-full border border-gray-200 hover:border-indigo-200 hover:bg-indigo-50 transition-colors"
                                    >
                                        {action}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div className="flex items-center gap-2">
                            <input
                                value={input}
                                onChange={(event) => setInput(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') {
                                        event.preventDefault();
                                        void sendMessage();
                                    }
                                }}
                                placeholder="Ask for products, e.g. iPhone under 60000"
                                className="flex-1 h-12 rounded-2xl border border-gray-200 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100"
                            />
                            <button
                                onClick={() => {
                                    void sendMessage();
                                }}
                                disabled={isLoading || !input.trim()}
                                className="h-12 px-5 rounded-2xl bg-indigo-600 text-white font-semibold disabled:opacity-50 hover:bg-indigo-700 transition-colors inline-flex items-center gap-2"
                            >
                                <SendHorizontal className="w-4 h-4" />
                                Send
                            </button>
                        </div>
                    </div>
                </section>
            </div>
        </PageTransition>
    );
};

export default AIAssistant;
