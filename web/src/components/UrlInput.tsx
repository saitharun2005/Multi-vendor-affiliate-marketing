import React, { useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import './UrlInput.css';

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
        }
    };

    return (
        <form onSubmit={handleSubmit} className="url-input-container animate-fadeIn">
            <div className="input-wrapper glass">
                <Search className="search-icon" size={20} />
                <input
                    type="url"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="Paste product URL from Amazon, Flipkart, etc."
                    disabled={isLoading}
                    className="url-input"
                    required
                />
                {url && !isLoading && (
                    <button
                        type="button"
                        onClick={() => setUrl('')}
                        className="clear-btn"
                        aria-label="Clear"
                    >
                        ×
                    </button>
                )}
            </div>

            <div className="button-group">
                <button
                    type="submit"
                    disabled={isLoading || !url.trim()}
                    className="preview-btn"
                >
                    {isLoading ? (
                        <>
                            <Loader2 className="spinner" size={20} />
                            Loading...
                        </>
                    ) : (
                        'Get Preview'
                    )}
                </button>

                <button
                    type="button"
                    onClick={handlePaste}
                    disabled={isLoading}
                    className="paste-btn"
                >
                    Paste
                </button>
            </div>
        </form>
    );
}
