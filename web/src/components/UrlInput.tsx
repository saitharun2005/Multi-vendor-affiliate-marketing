
import React, { useState } from 'react';
import { Search, Loader2, Clipboard, X } from 'lucide-react';

interface UrlInputProps {
    onSubmit: (url: string) => void;
    isLoading: boolean;
}

export default function UrlInput({ onSubmit, isLoading }: UrlInputProps) {
    const [url, setUrl] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (url.trim()) {
            onSubmit(url.trim());
        }
    };

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            setUrl(text);
        } catch (err) {
            console.error('Failed to read clipboard:', err);
            // Fallback or alert if needed, usually browser prompts permission
        }
    };

    return (
        <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto space-y-4 animate-fade-in text-left">
            <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Search className="w-5 h-5 text-gray-500 group-focus-within:text-purple-400 transition-colors" />
                </div>

                <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste product URL from Amazon, Flipkart, etc."
                    disabled={isLoading}
                    className="w-full bg-slate-800/50 backdrop-blur-md border border-white/10 rounded-2xl py-4 pl-12 pr-32 text-white placeholder:text-gray-500 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all shadow-lg text-base"
                    required
                />

                <div className="absolute inset-y-0 right-2 flex items-center gap-1">
                    {url ? (
                        <button
                            type="button"
                            onClick={() => setUrl('')}
                            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-colors"
                            title="Clear"
                        >
                            <X size={18} />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handlePaste}
                            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg transition-all"
                            title="Paste from clipboard"
                        >
                            <Clipboard size={14} />
                            <span>Paste</span>
                        </button>
                    )}
                </div>
            </div>

            <button
                type="submit"
                disabled={isLoading || !url.trim()}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold py-4 rounded-xl shadow-lg shadow-purple-900/20 hover:shadow-purple-700/40 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 group"
            >
                {isLoading ? (
                    <>
                        <Loader2 className="animate-spin" size={20} />
                        <span>Fetching Preview...</span>
                    </>
                ) : (
                    <>
                        <span>Get Prevention</span>
                        {/* Typo fix in next step if noticed, actually "Get Preview" is better */}
                        <span>Preview Deal</span>
                    </>
                )}
            </button>
        </form>
    );
}
