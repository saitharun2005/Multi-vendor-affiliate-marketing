import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, X, ChevronDown, Flame, BadgeCheck, Clock4 } from 'lucide-react';

type SectionKey = 'platforms' | 'discounts' | 'categories' | 'priceRange';

const filters: Record<SectionKey, string[]> = {
    platforms: ['Amazon', 'Flipkart', 'Myntra', 'Ajio', 'Meesho'],
    discounts: ['20% +', '40% +', '60% +', 'Flash drop'],
    categories: ['Electronics', 'Fashion', 'Home', 'Beauty', 'Grocery'],
    priceRange: ['Under 500', '500 - 2,000', '2,000 - 10,000', 'Premium'],
};

export const PremiumFilterSystem: React.FC = () => {
    const [activeTab, setActiveTab] = useState('hot');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<Record<SectionKey, string[]>>({
        platforms: [],
        discounts: [],
        categories: [],
        priceRange: [],
    });

    const tabs = [
        { id: 'hot', label: 'Top picks', icon: Flame },
        { id: 'verified', label: 'Verified', icon: BadgeCheck },
        { id: 'new', label: 'New arrivals', icon: Clock4 },
    ];

    const toggleItem = (section: SectionKey, item: string) => {
        setSelected((prev) => {
            const exists = prev[section].includes(item);
            return {
                ...prev,
                [section]: exists ? prev[section].filter((value) => value !== item) : [...prev[section], item],
            };
        });
    };

    const selectedCount = Object.values(selected).reduce((total, items) => total + items.length, 0);

    return (
        <div className="sticky top-[5.5rem] z-30 space-y-4">
            <div className="ecom-card p-3 md:p-4 space-y-3">
                <div className="flex flex-col md:flex-row gap-3 items-center">
                    <div className="relative w-full md:flex-1 group">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <Search className="w-5 h-5 text-slate-400 group-focus-within:text-[#2a47b6] transition-colors" />
                        </div>
                        <input
                            type="text"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search brand, category, or deal type"
                            className="w-full h-12 pl-12 pr-10 rounded-2xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                        />
                        {search && (
                            <button
                                onClick={() => setSearch('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-slate-100"
                            >
                                <X className="w-4 h-4 text-slate-400" />
                            </button>
                        )}
                    </div>

                    <button
                        onClick={() => setIsFilterOpen((value) => !value)}
                        className={`h-12 px-4 rounded-2xl border text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                            isFilterOpen
                                ? 'bg-[#243fbd] border-[#243fbd] text-white'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                        <Filter className="w-4 h-4" />
                        Filters
                        {selectedCount > 0 && (
                            <span className="min-w-5 h-5 px-1 rounded-full bg-white/25 text-xs inline-flex items-center justify-center">
                                {selectedCount}
                            </span>
                        )}
                        <ChevronDown className={`w-4 h-4 transition-transform ${isFilterOpen ? 'rotate-180' : ''}`} />
                    </button>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
                    {tabs.map((tab) => (
                        <motion.button
                            key={tab.id}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-4 py-2 rounded-full text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors ${
                                activeTab === tab.id
                                    ? 'bg-[#e8edff] text-[#1f3bb8]'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            <tab.icon className="w-4 h-4" />
                            {tab.label}
                        </motion.button>
                    ))}
                </div>
            </div>

            <AnimatePresence>
                {isFilterOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -8, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: 'auto' }}
                        exit={{ opacity: 0, y: -8, height: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="ecom-card p-4 md:p-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                            <FilterSection
                                title="Platforms"
                                items={filters.platforms}
                                selected={selected.platforms}
                                onToggle={(item) => toggleItem('platforms', item)}
                            />
                            <FilterSection
                                title="Discount"
                                items={filters.discounts}
                                selected={selected.discounts}
                                onToggle={(item) => toggleItem('discounts', item)}
                            />
                            <FilterSection
                                title="Categories"
                                items={filters.categories}
                                selected={selected.categories}
                                onToggle={(item) => toggleItem('categories', item)}
                            />
                            <FilterSection
                                title="Price"
                                items={filters.priceRange}
                                selected={selected.priceRange}
                                onToggle={(item) => toggleItem('priceRange', item)}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const FilterSection = ({
    title,
    items,
    selected,
    onToggle,
}: {
    title: string;
    items: string[];
    selected: string[];
    onToggle: (item: string) => void;
}) => (
    <div className="space-y-3">
        <h5 className="text-[11px] uppercase font-semibold tracking-[0.16em] text-slate-400">{title}</h5>
        <div className="flex flex-wrap gap-2">
            {items.map((item) => {
                const active = selected.includes(item);
                return (
                    <button
                        key={item}
                        onClick={() => onToggle(item)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                            active
                                ? 'bg-orange-50 border-orange-200 text-orange-700'
                                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                    >
                        {item}
                    </button>
                );
            })}
        </div>
    </div>
);
