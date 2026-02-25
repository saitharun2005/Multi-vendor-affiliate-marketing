import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, X, ChevronDown, Flame, Zap, Clock } from 'lucide-react';

export const PremiumFilterSystem: React.FC = () => {
    const [activeTab, setActiveTab] = useState('hot');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [search, setSearch] = useState('');

    const tabs = [
        { id: 'hot', label: '🔥 Hot Deals', icon: Flame },
        { id: 'verified', label: '⚡ Verified', icon: Zap },
        { id: 'new', label: '🕒 Recently Added', icon: Clock },
    ];

    return (
        <div className="sticky top-20 z-40 space-y-4 mb-8">
            {/* Search & Tabs Row */}
            <div className="flex flex-col md:flex-row gap-4 items-center">
                {/* Advanced Search Bar */}
                <div className="relative w-full md:flex-1 group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Search className="w-5 h-5 text-gray-400 group-focus-within:text-primary transition-colors" />
                    </div>
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search premium deals, platforms, or brands..."
                        className="w-full h-14 pl-12 pr-6 rounded-2xl glass-v2-panel text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all font-medium text-lg"
                    />
                    {search && (
                        <button onClick={() => setSearch('')} className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-gray-100 transition-colors">
                            <X className="w-4 h-4 text-gray-400" />
                        </button>
                    )}
                </div>

                {/* Action Buttons */}
                <div className="flex w-full md:w-auto items-center gap-2">
                    <button
                        onClick={() => setIsFilterOpen(!isFilterOpen)}
                        className={`flex items-center gap-2 h-14 px-6 rounded-2xl glass-v2 border transition-all font-bold ${isFilterOpen ? 'bg-primary text-white border-primary shadow-lg' : 'bg-white/50 text-gray-700 hover:bg-white border-white/50'}`}
                    >
                        <Filter className="w-5 h-5" />
                        <span>Filters</span>
                        <ChevronDown className={`w-4 h-4 transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
                    </button>
                </div>
            </div>

            {/* Categories / Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
                {tabs.map((tab) => (
                    <motion.button
                        key={tab.id}
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-6 py-3 rounded-xl border-2 transition-all whitespace-nowrap font-bold text-sm ${activeTab === tab.id
                            ? 'bg-gray-900 border-gray-900 text-white shadow-xl'
                            : 'bg-white/50 border-white text-gray-500 hover:border-gray-200 hover:bg-white'
                            }`}
                    >
                        <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-primary-light' : ''}`} />
                        {tab.label}
                    </motion.button>
                ))}
            </div>

            {/* Advanced Filter Panel (Collapsible) */}
            <AnimatePresence>
                {isFilterOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0, y: -20 }}
                        animate={{ opacity: 1, height: 'auto', y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -20 }}
                        className="overflow-hidden"
                    >
                        <div className="glass-v2 p-8 rounded-3xl border border-white/50 grid grid-cols-2 md:grid-cols-4 gap-8">
                            <FilterSection title="Platforms" items={['Amazon', 'Flipkart', 'Myntra', 'Ajio']} />
                            <FilterSection title="Discount" items={['30%+ Off', '50%+ Off', '70%+ Off', 'Flash Sales']} />
                            <FilterSection title="Categories" items={['Electronics', 'Fashion', 'Home', 'Groceries']} />
                            <FilterSection title="Price Range" items={['Under ₹500', '₹500 - ₹2k', '₹2k - ₹10k', 'Flagship Deals']} />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const FilterSection = ({ title, items }: any) => (
    <div className="space-y-4">
        <h5 className="text-[10px] uppercase font-black tracking-widest text-gray-400">{title}</h5>
        <div className="flex flex-col gap-2">
            {items.map((item: string) => (
                <label key={item} className="flex items-center gap-2 group cursor-pointer">
                    <div className="w-5 h-5 rounded-md border-2 border-gray-200 flex items-center justify-center group-hover:border-primary transition-colors">
                        <div className="w-2.5 h-2.5 rounded-sm bg-primary scale-0 group-hover:scale-100 transition-transform" />
                    </div>
                    <span className="text-sm font-bold text-gray-600 group-hover:text-gray-900">{item}</span>
                </label>
            ))}
        </div>
    </div>
);
