import type { ProfilerOnRenderCallback } from 'react';

const RENDER_WARN_MS = Number(import.meta.env.VITE_REACT_COMMIT_WARN_MS ?? 16);
const LONG_TASK_WARN_MS = Number(import.meta.env.VITE_LONG_TASK_WARN_MS ?? 50);
const ENABLE_RUNTIME_PROFILING =
    import.meta.env.DEV || import.meta.env.VITE_ENABLE_RUNTIME_PROFILING === 'true';

let observerStarted = false;

export const isRuntimeProfilingEnabled = ENABLE_RUNTIME_PROFILING;

export const reactProfilerOnRender: ProfilerOnRenderCallback = (
    id,
    phase,
    actualDuration,
    baseDuration,
    startTime,
    commitTime,
) => {
    if (!ENABLE_RUNTIME_PROFILING) return;
    if (actualDuration < RENDER_WARN_MS) return;

    console.debug(
        `[perf][react] ${id} ${phase}: actual=${actualDuration.toFixed(2)}ms base=${baseDuration.toFixed(
            2,
        )}ms start=${startTime.toFixed(2)} commit=${commitTime.toFixed(2)}`,
    );
};

export const startRuntimeProfiler = (): void => {
    if (!ENABLE_RUNTIME_PROFILING || observerStarted || typeof window === 'undefined') return;
    observerStarted = true;

    if ('PerformanceObserver' in window) {
        try {
            const longTaskObserver = new PerformanceObserver((entries) => {
                for (const entry of entries.getEntries()) {
                    if (entry.duration >= LONG_TASK_WARN_MS) {
                        console.debug(
                            `[perf][longtask] ${entry.name || 'task'} ${entry.duration.toFixed(1)}ms`,
                        );
                    }
                }
            });
            longTaskObserver.observe({ type: 'longtask', buffered: true });
        } catch {
            // Browser does not support longtask timing.
        }

        try {
            const navigationObserver = new PerformanceObserver((entries) => {
                for (const entry of entries.getEntries()) {
                    if (entry.entryType === 'navigation') {
                        console.debug('[perf][navigation]', entry.toJSON());
                    }
                }
            });
            navigationObserver.observe({ type: 'navigation', buffered: true });
        } catch {
            // Navigation observer not supported.
        }
    }
};
