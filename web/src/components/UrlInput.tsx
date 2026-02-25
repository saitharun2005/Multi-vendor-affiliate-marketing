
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
        <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto space-y-3 animate-fade-in text-left">
            <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Search className="w-4 h-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                </div>

                <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste product URL from Amazon, Flipkart, etc."
                    disabled={isLoading}
                    className="w-full bg-white border border-gray-200 rounded-xl py-2.5 pl-10 pr-24 text-gray-900 placeholder:text-gray-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all shadow-sm focus:shadow-md text-sm"
                    required
                />

                <div className="absolute inset-y-0 right-1.5 flex items-center gap-1">
                    {url ? (
                        <button
                            type="button"
                            onClick={() => setUrl('')}
                            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Clear"
                        >
                            <X size={16} />
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={handlePaste}
                            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-500 hover:text-gray-800 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg transition-all"
                            title="Paste from clipboard"
                        >
                            <Clipboard size={12} />
                            <span>Paste</span>
                        </button>
                    )}
                </div>
            </div>

            <button
                type="submit"
                disabled={isLoading || !url.trim()}
                className="w-full bg-blue-600 text-white font-bold py-2.5 rounded-xl shadow-md shadow-blue-500/20 hover:bg-blue-700 hover:shadow-blue-500/30 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 group text-sm"
            >
                {isLoading ? (
                    <>
                        <Loader2 className="animate-spin" size={16} />
                        <span>Fetching Preview...</span>
                    </>
                ) : (
                    <>
                        <span>Preview Deal</span>
                    </>
                )}
            </button>
        </form>
    );
}
