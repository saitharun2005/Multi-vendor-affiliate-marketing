export const triggerHaptic = (success = true) => {
    if (!window.navigator.vibrate) return;

    if (success) {
        window.navigator.vibrate([10, 30, 10]); // Subtle double tap
    } else {
        window.navigator.vibrate([50, 100, 50]); // Error vibration
    }
};

export const useHaptic = () => {
    return { triggerHaptic };
};
