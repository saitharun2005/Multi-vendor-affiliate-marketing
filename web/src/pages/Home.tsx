
import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, ShieldCheck, Zap, Info } from 'lucide-react';

const Home: React.FC = () => {
    return (
        <div className="space-y-16 py-8">
            {/* Hero Section */}
            <section className="text-center space-y-6 relative overflow-hidden">
                {/* Background decorative elements */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[100px] -z-10 animate-pulse-slow"></div>

                <div className="space-y-4 max-w-3xl mx-auto">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-sm font-medium mb-4 backdrop-blur-sm">
                        <Sparkles className="w-3 h-3" />
                        <span>Community-Driven Deals Platform</span>
                    </div>

                    <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
                        Discover & Share <br />
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-400 via-pink-400 to-blue-400 animate-gradient">
                            Shopping Deals
                        </span>
                    </h1>

                    <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
                        DealDrop is a community-driven deals platform where users discover and share shopping deals from popular e-commerce platforms such as Amazon, Flipkart, Myntra, and AJIO.
                    </p>

                    <p className="text-base text-gray-500 max-w-2xl mx-auto">
                        Users can submit product links, and DealDrop automatically fetches relevant product details like product name, price, and store to present the deal in a clean and user-friendly format.
                    </p>

                    <div className="pt-8 flex flex-col sm:flex-row gap-4 justify-center items-center">
                        <Link
                            to="/post"
                            className="px-8 py-4 rounded-xl bg-white text-gray-900 font-bold text-lg hover:scale-105 transition-all duration-300 shadow-xl shadow-white/10 flex items-center gap-2"
                        >
                            Post a Deal <ArrowRight className="w-5 h-5" />
                        </Link>
                        <Link
                            to="/deals"
                            className="px-8 py-4 rounded-xl bg-white/5 border border-white/10 text-white font-medium hover:bg-white/10 transition-all duration-300 backdrop-blur-sm"
                        >
                            Browse Verified Deals
                        </Link>
                    </div>
                </div>
            </section>

            {/* Affiliate Disclosure Notice */}
            <section className="max-w-3xl mx-auto">
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-6">
                    <div className="flex items-start gap-3">
                        <Info className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                        <div>
                            <h3 className="text-white font-semibold mb-2">Affiliate Disclosure</h3>
                            <p className="text-gray-300 text-sm leading-relaxed">
                                Some links on DealDrop are affiliate links. This means that if a purchase is made through these links, DealDrop may earn a commission at no additional cost to the buyer. A portion of the commission is shared with users who submit deals.{' '}
                                <Link to="/affiliate-disclosure" className="text-blue-400 hover:text-blue-300 underline">
                                    Learn more
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Partners Banner */}
            <section className="border-y border-white/5 bg-black/20 backdrop-blur-sm py-12 -mx-4 sm:-mx-6 lg:-mx-8">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <p className="text-gray-500 text-sm font-medium tracking-wider uppercase mb-8">Trusted by smart shoppers on</p>
                    <div className="flex flex-wrap justify-center items-center gap-12 md:gap-24 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
                        {/* Text-based logos for simplicity/speed without assets, styled to look like logos */}
                        <span className="text-2xl font-bold font-sans text-white">amazon.in</span>
                        <span className="text-2xl font-bold font-sans text-blue-500">Flipkart</span>
                        <span className="text-2xl font-bold font-sans text-pink-500">Myntra</span>
                        <span className="text-2xl font-bold font-sans text-black bg-white px-2 py-0.5 rounded">AJIO</span>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section className="grid md:grid-cols-3 gap-6">
                <FeatureCard
                    icon={ShieldCheck}
                    title="Verified Deals"
                    description="Every deal is manually verified or AI-checked to ensure the price drop is real."
                />
                <FeatureCard
                    icon={Zap}
                    title="Instant Updates"
                    description="Prices are updated in real-time. Never miss a lightning deal again."
                />
                <FeatureCard
                    icon={Sparkles}
                    title="Price History"
                    description="See historical price data to know if you're actually getting a good bargain."
                />
            </section>
        </div>
    );
};

const FeatureCard = ({ icon: Icon, title, description }: any) => (
    <div className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:border-purple-500/30 hover:bg-white/10 transition-all duration-300 group">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
            <Icon className="w-6 h-6 text-purple-400 group-hover:text-purple-300" />
        </div>
        <h3 className="text-xl font-bold text-white mb-2">{title}</h3>
        <p className="text-gray-400 leading-relaxed">{description}</p>
    </div>
);

export default Home;
