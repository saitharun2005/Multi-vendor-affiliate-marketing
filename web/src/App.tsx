import { useState } from 'react';
import { AlertCircle, Sparkles } from 'lucide-react';
import UrlInput from './components/UrlInput';
import ProductPreview from './components/ProductPreview';
import { fetchProductPreview } from './services/api';
import type { ProductData } from './types';
import './App.css';

function App() {
    const [product, setProduct] = useState<ProductData | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleUrlSubmit = async (url: string) => {
        setIsLoading(true);
        setError(null);
        setProduct(null);

        try {
            const data = await fetchProductPreview(url);
            setProduct(data);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch product preview');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="app">
            {/* Header */}
            <header className="header">
                <div className="header-content">
                    <div className="logo">
                        <Sparkles className="logo-icon" size={32} />
                        <h1 className="logo-text gradient-text">DealDrop</h1>
                    </div>
                    <p className="tagline">Preview products instantly from any e-commerce link</p>
                </div>
            </header>

            {/* Main Content */}
            <main className="main-content">
                <div className="container">
                    {/* URL Input */}
                    <UrlInput onSubmit={handleUrlSubmit} isLoading={isLoading} />

                    {/* Error Message */}
                    {error && (
                        <div className="error-message glass animate-fadeIn">
                            <AlertCircle size={20} />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Product Preview */}
                    {product && !error && (
                        <div className="preview-section">
                            <ProductPreview product={product} />
                        </div>
                    )}

                    {/* Empty State */}
                    {!product && !error && !isLoading && (
                        <div className="empty-state animate-fadeIn">
                            <div className="empty-icon">🔍</div>
                            <h2 className="empty-title">Ready to preview</h2>
                            <p className="empty-description">
                                Paste a product URL from Amazon, Flipkart, or other supported platforms to see instant preview
                            </p>
                            <div className="supported-platforms">
                                <span className="platform-badge">Amazon</span>
                                <span className="platform-badge">Flipkart</span>
                                <span className="platform-badge">Myntra</span>
                                <span className="platform-badge">Ajio</span>
                                <span className="platform-badge">Meesho</span>
                            </div>
                        </div>
                    )}
                </div>
            </main>

            {/* Footer */}
            <footer className="footer">
                <p>Built with ❤️ using FastAPI + React</p>
            </footer>
        </div>
    );
}

export default App;
