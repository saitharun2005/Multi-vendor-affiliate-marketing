import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, PlusCircle, CheckCircle, User, LogOut, ChevronDown, Heart, Search, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Magnetic from '../components/Magnetic';
import { triggerHaptic } from '../utils/haptic';
import { motion, AnimatePresence } from 'framer-motion';

const AppLayout: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [isSearchOpen, setIsSearchOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const isActive = (path: string) => location.pathname === path;

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        logout();
        setIsDropdownOpen(false);
        navigate('/login');
    };

    return (
        <div className="min-h-screen flex flex-col font-sans bg-gray-50 text-gray-900">
            {/* Navbar */}
            <header className="sticky top-0 z-40 border-b border-gray-100 bg-white/90 backdrop-blur">
                <nav className="max-w-7xl mx-auto h-16 px-4 md:px-6 flex items-center justify-between gap-6">
                    <Magnetic>
                        <Link to="/" className="flex items-center gap-2 group">
                            <div className="w-9 h-9 rounded-xl bg-gray-900 flex items-center justify-center text-white shadow-sm group-hover:bg-indigo-600 transition-colors">
                                <Sparkles className="w-4 h-4" />
                            </div>
                            <span className="font-display text-xl font-semibold tracking-tight text-gray-900 hidden sm:block">
                                DealDrop
                            </span>
                        </Link>
                    </Magnetic>

                    {/* Desktop Nav */}
                    <div className="hidden md:flex items-center gap-1">
                        <NavLink to="/deals" label="Deals" active={isActive('/deals')} />
                        <NavLink to="/channels" label="Channels" active={isActive('/channels')} />
                        <NavLink to="/post" label="Post" active={isActive('/post')} />
                        <NavLink to="/rewards-policy" label="Rewards" active={isActive('/rewards-policy')} />
                    </div>

                    {/* Search & Actions */}
                    <div className="flex items-center gap-4 flex-1 justify-end">
                        <motion.div
                            initial={false}
                            animate={{ width: isSearchOpen ? 260 : 40 }}
                            className="relative h-10 hidden md:flex items-center"
                        >
                            <div
                                className={`absolute inset-0 rounded-full border border-gray-200 bg-white transition-all ${
                                    isSearchOpen ? 'px-4' : 'w-10 flex items-center justify-center'
                                }`}
                            >
                                <Search
                                    className="w-4 h-4 text-gray-400 cursor-pointer"
                                    onClick={() => setIsSearchOpen(!isSearchOpen)}
                                />
                                {isSearchOpen && (
                                    <input
                                        autoFocus
                                        placeholder="Search products or deals"
                                        className="flex-1 bg-transparent border-none focus:ring-0 ml-2 text-sm text-gray-900 placeholder:text-gray-400"
                                        onBlur={() => setIsSearchOpen(false)}
                                    />
                                )}
                            </div>
                        </motion.div>

                        {user ? (
                            <div className="relative" ref={dropdownRef}>
                                <button
                                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                    className="flex items-center gap-2 pl-1 pr-3 py-1.5 rounded-full border border-gray-200 bg-white hover:bg-gray-50 shadow-sm transition-colors"
                                >
                                    <div className="w-8 h-8 rounded-full bg-gray-900 flex items-center justify-center text-white text-xs">
                                        <User className="w-4 h-4" />
                                    </div>
                                    <ChevronDown
                                        className={`w-4 h-4 text-gray-400 transition-transform ${
                                            isDropdownOpen ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>

                                <AnimatePresence>
                                    {isDropdownOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 8 }}
                                            className="absolute right-0 mt-3 w-56 rounded-2xl bg-white shadow-lg border border-gray-100 p-2 z-50"
                                        >
                                            <div className="px-3 py-2 border-b border-gray-100 mb-1">
                                                <p className="text-[11px] font-medium text-gray-500 uppercase tracking-[0.16em]">
                                                    Account
                                                </p>
                                            </div>
                                            <Link
                                                to="/profile"
                                                className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-xl"
                                            >
                                                My Profile
                                            </Link>
                                            <Link
                                                to="/my-deals"
                                                className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-xl"
                                            >
                                                My Deals
                                            </Link>
                                            <Link
                                                to="/notifications"
                                                className="block px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-xl"
                                            >
                                                Notifications
                                            </Link>
                                            <button
                                                onClick={handleLogout}
                                                className="flex items-center w-full px-3 py-2 text-sm font-medium text-rose-500 hover:bg-rose-50 rounded-xl mt-1 border-t border-gray-100 pt-3"
                                            >
                                                <LogOut className="w-4 h-4 mr-2" /> Log out
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ) : (
                            <Link
                                to="/login"
                                className="px-4 py-2 rounded-full bg-gray-900 text-white text-sm font-medium shadow-sm hover:bg-black transition-colors"
                            >
                                Log in
                            </Link>
                        )}
                    </div>
                </nav>
            </header>

            {/* Main Content */}
            <main className="flex-1 pt-6 md:pt-8 pb-32 md:pb-16 px-4 md:px-6">
                <Outlet />
            </main>

            {/* Mobile Nav */}
            <div className="md:hidden fixed bottom-6 left-6 right-6 z-50">
                <div className="glass-strong border-white/50 rounded-[2.5rem] h-20 flex justify-around items-center px-4 shadow-2xl shadow-gray-200">
                    <MobileNavLink to="/" icon={Home} active={isActive('/')} />
                    <MobileNavLink to="/deals" icon={CheckCircle} active={isActive('/deals')} />
                    <MobileNavLink to="/post" icon={PlusCircle} active={isActive('/post')} isMain />
                    <MobileNavLink to="/watchlist" icon={Heart} active={isActive('/watchlist')} />
                    <MobileNavLink to="/profile" icon={User} active={isActive('/profile')} />
                </div>
            </div>

            {/* Footer */}
            <footer className="py-10 border-t border-gray-100 bg-white/70">
                <div className="max-w-7xl mx-auto px-4 md:px-6 text-center space-y-4">
                    <p className="text-[11px] font-medium text-gray-500 tracking-[0.2em] uppercase">
                        DealDrop
                    </p>
                    <div className="flex justify-center gap-6 text-xs md:text-sm font-medium text-gray-500">
                        <Link to="/privacy-policy" className="hover:text-gray-900 transition-colors">Privacy</Link>
                        <Link to="/terms-and-conditions" className="hover:text-gray-900 transition-colors">Terms</Link>
                        <Link to="/affiliate-disclosure" className="hover:text-gray-900 transition-colors">Advertising</Link>
                    </div>
                    <p className="text-xs text-gray-400">
                        ©{new Date().getFullYear()} DealDrop. All rights reserved.
                    </p>
                </div>
            </footer>
        </div>
    );
};

const NavLink = ({ to, label, active }: any) => (
    <Link
        to={to}
        className={`relative flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-colors ${
            active ? 'text-indigo-600' : 'text-gray-500 hover:text-gray-700'
        }`}
    >
        {active && (
            <motion.div
                layoutId="nav-bg"
                className="absolute inset-0 bg-indigo-50 rounded-full z-0"
                transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
            />
        )}
        <span className="relative z-10">{label}</span>
    </Link>
);

const MobileNavLink = ({ to, icon: Icon, active, isMain }: any) => {
    const handleClick = () => triggerHaptic(true);

    return (
        <Link
            to={to}
            onClick={handleClick}
            className={`relative flex flex-col items-center justify-center transition-all ${isMain ? 'w-16 h-16 bg-gray-900 rounded-3xl -mt-12 shadow-2xl border-4 border-white' : 'w-12 h-12'}`}
        >
            <Icon className={`w-6 h-6 ${isMain ? 'text-white' : active ? 'text-primary' : 'text-gray-400'}`} />
            {active && !isMain && (
                <motion.div
                    layoutId="mobile-dot"
                    className="absolute -bottom-2 w-1.5 h-1.5 rounded-full bg-primary"
                />
            )}
        </Link>
    );
};

export default AppLayout;
