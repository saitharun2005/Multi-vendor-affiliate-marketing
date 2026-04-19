import React, { useEffect, useRef, useState } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
    Home,
    PlusCircle,
    BadgePercent,
    User,
    LogOut,
    ChevronDown,
    Heart,
    Search,
    Bell,
    LayoutGrid,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import Magnetic from '../components/Magnetic';
import { triggerHaptic } from '../utils/haptic';

interface NavItem {
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
    { to: '/deals', label: 'Deals', icon: BadgePercent },
    { to: '/channels', label: 'Channels', icon: LayoutGrid },
    { to: '/post', label: 'Post', icon: PlusCircle },
    { to: '/watchlist', label: 'Watchlist', icon: Heart },
];

const AppLayout: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const dropdownRef = useRef<HTMLDivElement>(null);
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const [searchText, setSearchText] = useState('');

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const isActive = (path: string) => {
        if (path === '/') return location.pathname === '/';
        return location.pathname === path || location.pathname.startsWith(`${path}/`);
    };

    const onSearchSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        const query = searchText.trim();
        if (!query) return;
        navigate(`/deals?query=${encodeURIComponent(query)}`);
    };

    const handleLogout = () => {
        logout();
        setIsDropdownOpen(false);
        navigate('/login');
    };

    return (
        <div className="min-h-screen flex flex-col font-sans text-[#151a2d] app-bg">
            <header className="sticky top-0 z-40 border-b border-white/80 bg-white/85 backdrop-blur-xl">
                <nav className="max-w-7xl mx-auto h-16 px-4 md:px-6 flex items-center gap-4 justify-between">
                    <Magnetic>
                        <Link to="/" className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-primary-dark text-white flex items-center justify-center shadow-lg shadow-orange-300/40">
                                <BadgePercent className="w-4.5 h-4.5" />
                            </div>
                            <div className="hidden sm:block leading-tight">
                                <p className="text-[11px] uppercase tracking-[0.22em] text-slate-400 font-semibold">Ecommerce Deals</p>
                                <p className="font-display text-lg font-semibold text-[#111426]">DealDrop</p>
                            </div>
                        </Link>
                    </Magnetic>

                    <div className="hidden lg:flex items-center gap-1 rounded-full p-1 bg-[#f5f7ff] border border-slate-200/80">
                        {navItems.map((item) => (
                            <DesktopNavLink key={item.to} {...item} active={isActive(item.to)} />
                        ))}
                    </div>

                    <div className="flex items-center gap-3 ml-auto">
                        <form onSubmit={onSearchSubmit} className="hidden md:flex items-center">
                            <div className="flex items-center h-10 px-4 rounded-full border border-slate-200 bg-white shadow-sm min-w-[220px] lg:min-w-[290px]">
                                <Search className="w-4 h-4 text-slate-400" />
                                <input
                                    value={searchText}
                                    onChange={(event) => setSearchText(event.target.value)}
                                    placeholder="Search products, brands, keywords"
                                    className="ml-2 w-full bg-transparent border-none focus:ring-0 text-sm placeholder:text-slate-400"
                                />
                            </div>
                        </form>

                        <Link to="/notifications" className="h-10 w-10 rounded-full border border-slate-200 bg-white shadow-sm grid place-items-center hover:bg-slate-50">
                            <Bell className="w-4 h-4 text-slate-600" />
                        </Link>

                        {user ? (
                            <div className="relative" ref={dropdownRef}>
                                <button
                                    onClick={() => setIsDropdownOpen((value) => !value)}
                                    className="h-10 px-2.5 pr-3 rounded-full border border-slate-200 bg-white shadow-sm inline-flex items-center gap-2"
                                >
                                    <div className="w-8 h-8 rounded-full bg-[#1d2a4d] text-white grid place-items-center">
                                        <User className="w-4 h-4" />
                                    </div>
                                    <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                </button>

                                <AnimatePresence>
                                    {isDropdownOpen && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 10 }}
                                            className="absolute right-0 mt-3 w-56 rounded-2xl border border-slate-200 bg-white shadow-xl p-2 z-50"
                                        >
                                            <div className="px-3 py-2 border-b border-slate-100 mb-1">
                                                <p className="text-[11px] uppercase tracking-[0.18em] font-semibold text-slate-400">My Account</p>
                                            </div>
                                            <Link to="/profile" className="block px-3 py-2 rounded-xl text-sm hover:bg-slate-50">Profile</Link>
                                            <Link to="/my-deals" className="block px-3 py-2 rounded-xl text-sm hover:bg-slate-50">My Deals</Link>
                                            <Link to="/notifications" className="block px-3 py-2 rounded-xl text-sm hover:bg-slate-50">Notifications</Link>
                                            <button
                                                onClick={handleLogout}
                                                className="w-full mt-1 px-3 py-2 rounded-xl text-sm text-rose-600 hover:bg-rose-50 flex items-center"
                                            >
                                                <LogOut className="w-4 h-4 mr-2" /> Log out
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ) : (
                            <Link to="/login" className="h-10 px-5 rounded-full ecom-button-primary text-sm inline-flex items-center">
                                Log in
                            </Link>
                        )}
                    </div>
                </nav>
            </header>

            <main className="flex-1 pt-6 md:pt-8 pb-28 md:pb-14 px-4 md:px-6">
                <div className="max-w-7xl mx-auto">
                    <Outlet />
                </div>
            </main>

            <div className="md:hidden fixed bottom-4 left-4 right-4 z-50">
                <div className="glass-strong rounded-[2rem] border-white/80 px-3 py-2 flex items-center justify-between shadow-xl">
                    <MobileNavLink to="/" icon={Home} label="Home" active={isActive('/')} />
                    <MobileNavLink to="/deals" icon={BadgePercent} label="Deals" active={isActive('/deals')} />
                    <MobileNavLink to="/post" icon={PlusCircle} label="Post" active={isActive('/post')} isMain />
                    <MobileNavLink to="/watchlist" icon={Heart} label="Saved" active={isActive('/watchlist')} />
                    <MobileNavLink to="/profile" icon={User} label="Me" active={isActive('/profile')} />
                </div>
            </div>

            <footer className="mt-auto border-t border-white/80 bg-white/70">
                <div className="max-w-7xl mx-auto px-4 md:px-6 py-9 flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
                    <div>
                        <p className="font-display text-lg font-semibold text-[#111426]">DealDrop</p>
                        <p className="text-sm text-slate-500">Real-time prices. Verified offers. Faster shopping decisions.</p>
                    </div>
                    <div className="flex items-center gap-5 text-sm text-slate-500 font-medium">
                        <Link to="/privacy-policy" className="hover:text-slate-900">Privacy</Link>
                        <Link to="/terms-and-conditions" className="hover:text-slate-900">Terms</Link>
                        <Link to="/affiliate-disclosure" className="hover:text-slate-900">Advertising</Link>
                    </div>
                    <p className="text-xs text-slate-400">©{new Date().getFullYear()} DealDrop</p>
                </div>
            </footer>
        </div>
    );
};

const DesktopNavLink: React.FC<NavItem & { active: boolean }> = ({ to, label, icon: Icon, active }) => (
    <Link
        to={to}
        className={`relative px-4 py-2 rounded-full text-sm font-semibold transition-colors inline-flex items-center gap-2 ${
            active ? 'text-[#1f3bb8]' : 'text-slate-500 hover:text-slate-800'
        }`}
    >
        {active && <motion.div layoutId="desktop-nav-pill" className="absolute inset-0 rounded-full bg-[#e8edff]" />}
        <Icon className="w-4 h-4 relative z-10" />
        <span className="relative z-10">{label}</span>
    </Link>
);

const MobileNavLink = ({
    to,
    icon: Icon,
    label,
    active,
    isMain,
}: {
    to: string;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    active: boolean;
    isMain?: boolean;
}) => {
    const handleClick = () => triggerHaptic(true);

    return (
        <Link
            to={to}
            onClick={handleClick}
            className={`relative flex flex-col items-center justify-center rounded-2xl px-2 py-2 transition-all ${
                isMain
                    ? 'bg-gradient-to-br from-primary to-primary-dark text-white w-[64px] -mt-8 shadow-xl shadow-orange-300/50 border-4 border-white'
                    : active
                        ? 'text-[#1f3bb8]'
                        : 'text-slate-500'
            }`}
        >
            <Icon className="w-5 h-5" />
            {!isMain && <span className="text-[10px] font-semibold mt-1">{label}</span>}
            {active && !isMain && <span className="absolute -bottom-1 w-1.5 h-1.5 rounded-full bg-primary" />}
        </Link>
    );
};

export default AppLayout;
