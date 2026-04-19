import type { AIChatOptions, AIChatResponse } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://dealdropbackend.onrender.com';
const CHAT_CACHE_TTL_MS = 90_000;
const OPTIONS_CACHE_TTL_MS = 10 * 60 * 1000;

interface CacheEntry<T> {
    data: T;
    expiresAt: number;
}

const chatCache = new Map<string, CacheEntry<AIChatResponse>>();
const inFlightChats = new Map<string, Promise<AIChatResponse>>();
let optionsCache: CacheEntry<AIChatOptions> | null = null;
let inFlightOptions: Promise<AIChatOptions> | null = null;

export interface AIChatPayload {
    query: string;
    category?: string;
    brand?: string;
    min_price?: number;
    max_price?: number;
    limit?: number;
    strict_filters?: boolean;
    allow_web_fallback?: boolean;
}

const parseError = async (response: Response): Promise<string> => {
    try {
        const data = await response.json();
        return data.detail || data.error || 'Request failed';
    } catch {
        return 'Request failed';
    }
};

const stablePayloadKey = (payload: AIChatPayload): string => {
    const normalized: Record<string, unknown> = {
        allow_web_fallback: payload.allow_web_fallback ?? true,
        brand: payload.brand ?? '',
        category: payload.category ?? '',
        limit: payload.limit ?? 8,
        max_price: payload.max_price ?? null,
        min_price: payload.min_price ?? null,
        query: payload.query.trim().toLowerCase(),
        strict_filters: payload.strict_filters ?? false,
    };

    const keys = Object.keys(normalized).sort();
    return keys.map((key) => `${key}:${String(normalized[key])}`).join('|');
};

export const aiChatService = {
    async chat(payload: AIChatPayload): Promise<AIChatResponse> {
        const key = stablePayloadKey(payload);
        const now = Date.now();
        const cached = chatCache.get(key);
        if (cached && cached.expiresAt > now) {
            return cached.data;
        }

        const inFlight = inFlightChats.get(key);
        if (inFlight) {
            return inFlight;
        }

        const request = (async () => {
            const response = await fetch(`${API_BASE_URL}/api/ai/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                throw new Error(await parseError(response));
            }

            const data: AIChatResponse = await response.json();
            chatCache.set(key, { data, expiresAt: now + CHAT_CACHE_TTL_MS });
            return data;
        })();

        inFlightChats.set(key, request);
        try {
            return await request;
        } finally {
            inFlightChats.delete(key);
        }
    },

    async getOptions(): Promise<AIChatOptions> {
        const now = Date.now();
        if (optionsCache && optionsCache.expiresAt > now) {
            return optionsCache.data;
        }

        if (inFlightOptions) {
            return inFlightOptions;
        }

        inFlightOptions = (async () => {
            const response = await fetch(`${API_BASE_URL}/api/ai/options`);
            if (!response.ok) {
                throw new Error(await parseError(response));
            }
            const data: AIChatOptions = await response.json();
            optionsCache = { data, expiresAt: now + OPTIONS_CACHE_TTL_MS };
            return data;
        })();

        try {
            return await inFlightOptions;
        } finally {
            inFlightOptions = null;
        }
    },
};
