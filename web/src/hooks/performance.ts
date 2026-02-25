import { useState, useEffect, useMemo, useCallback } from 'react';

/**
 * useVirtualList - A high-performance virtualization hook
 * Handles thousands of items by rendering only those in the viewport.
 */
export function useVirtualList<T>({
    items,
    itemHeight,
    containerHeight,
    overscan = 5,
}: {
    items: T[];
    itemHeight: number;
    containerHeight: number;
    overscan?: number;
}) {
    const [scrollTop, setScrollTop] = useState(0);

    const onScroll = useCallback((e: React.UIEvent<HTMLElement>) => {
        setScrollTop(e.currentTarget.scrollTop);
    }, []);

    const totalHeight = items.length * itemHeight;

    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
        items.length - 1,
        Math.floor((scrollTop + containerHeight) / itemHeight) + overscan
    );

    const virtualItems = useMemo(() => {
        const range = [];
        for (let i = startIndex; i <= endIndex; i++) {
            range.push({
                index: i,
                data: items[i],
                offsetTop: i * itemHeight,
            });
        }
        return range;
    }, [startIndex, endIndex, items, itemHeight]);

    return {
        virtualItems,
        totalHeight,
        onScroll,
        startIndex,
        endIndex,
    };
}

/**
 * useImagePreload - Predictive loader for images
 */
export function useImagePreload(urls: string[]) {
    const [loaded, setLoaded] = useState<Record<string, boolean>>({});

    useEffect(() => {
        urls.forEach((url) => {
            if (!url || loaded[url]) return;
            const img = new Image();
            img.src = url;
            img.onload = () => setLoaded((prev) => ({ ...prev, [url]: true }));
        });
    }, [urls]);

    return loaded;
}

/**
 * useOptimisticUpdate - Immediate UI feedback with background sync
 */
export function useOptimisticUpdate<T>(
    initialData: T,
    onUpdate: (newData: T) => Promise<void>
) {
    const [data, setData] = useState<T>(initialData);
    const [isSyncing, setIsSyncing] = useState(false);

    const update = useCallback(async (newData: T) => {
        const previousData = data;
        setData(newData); // Optimistic update
        setIsSyncing(true);

        try {
            await onUpdate(newData);
        } catch (error) {
            console.error("Sync failed, rolling back", error);
            setData(previousData); // Rollback
        } finally {
            setIsSyncing(false);
        }
    }, [data, onUpdate]);

    return [data, update, isSyncing] as const;
}
