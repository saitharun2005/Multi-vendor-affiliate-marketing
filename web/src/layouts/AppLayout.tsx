
import React, { useState, useRef, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Home, PlusCircle, CheckCircle, User, Gift, LogOut, ChevronDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const AppLayout: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const isActive = (path: string) => location.pathname === path;

    // Close dropdown when clicking outside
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
        <div className="min-h-screen bg-gray-900 text-white flex flex-col font-sans selection:bg-purple-500/30">
            {/* Navbar */}
            <nav className="fixed top-0 left-0 right-0 z-50 bg-gray-900/80 backdrop-blur-md border-b border-white/10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <Link to="/" className="flex items-center gap-2 group">
                            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center text-white font-bold text-xl group-hover:scale-110 transition-transform duration-300 shadow-lg shadow-purple-900/20">
                                D
                            </div>
                            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
                                DealDrop
                            </span>
                        </Link>

                        {/* Desktop Navigation */}
                        <div className="hidden md:flex items-center gap-1">
                            <NavLink to="/deals" icon={CheckCircle} label="Deals" active={isActive('/deals')} />
                            <NavLink to="/post" icon={PlusCircle} label="Post Deal" active={isActive('/post')} />
                            <NavLink to="/rewards-policy" icon={Gift} label="Rewards" active={isActive('/rewards-policy')} />

                            {user ? (
                                <div className="relative" ref={dropdownRef}>
                                    <button
                                        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                                        className="flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 text-gray-400 hover:text-white hover:bg-white/5"
                                    >
                                        <User className="w-4 h-4" />
                                        <span>Profile</span>
                                        <ChevronDown className={`w-4 h-4 transition-transform ${isDropdownOpen ? 'rotate-180' : ''}`} />
                                    </button>

                                    {isDropdownOpen && (
                                        <div className="absolute right-0 mt-2 w-48 bg-gray-800 border border-white/10 rounded-xl shadow-xl overflow-hidden">
                                            <Link
                                                to="/profile"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="block px-4 py-3 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors"
                                            >
                                                My Profile
                                            </Link>
                                            <Link
                                                to="/how-it-works"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="block px-4 py-3 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors"
                                            >
                                                How It Works
                                            </Link>
                                            <Link
                                                to="/about"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="block px-4 py-3 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors"
                                            >
                                                About DealDrop
                                            </Link>
                                            <Link
                                                to="/contact"
                                                onClick={() => setIsDropdownOpen(false)}
                                                className="block px-4 py-3 text-sm text-gray-300 hover:bg-white/5 hover:text-white transition-colors"
                                            >
                                                Contact
                                            </Link>
                                            <div className="border-t border-white/10"></div>
                                            <button
                                                onClick={handleLogout}
                                                className="w-full text-left px-4 py-3 text-sm text-red-400 hover:bg-white/5 transition-colors flex items-center gap-2"
                                            >
                                                <LogOut className="w-4 h-4" />
                                                Logout
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <Link
                                    to="/login"
                                    className="flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 text-gray-400 hover:text-white hover:bg-white/5"
                                >
                                    <User className="w-4 h-4" />
                                    <span>Login</span>
                                </Link>
                            )}
                        </div>

                        {/* Mobile Menu Button */}
                        <div className="md:hidden flex items-center gap-4">
                            {user ? (
                                <Link to="/profile" className="p-2 rounded-full hover:bg-white/10 transition-colors">
                                    <User className="w-5 h-5" />
                                </Link>
                            ) : (
                                <Link to="/login" className="p-2 rounded-full hover:bg-white/10 transition-colors">
                                    <User className="w-5 h-5" />
                                </Link>
                            )}
                        </div>
                    </div>
                </div>
            </nav>

            {/* Mobile Bottom Navigation */}
            <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-gray-900/90 backdrop-blur-xl border-t border-white/10 pb-safe">
                <div className="flex justify-around items-center h-16">
                    <MobileNavLink to="/" icon={Home} label="Home" active={isActive('/')} />
                    <MobileNavLink to="/deals" icon={CheckCircle} label="Deals" active={isActive('/deals')} />
                    <MobileNavLink to="/post" icon={PlusCircle} label="Post" active={isActive('/post')} />
                    <MobileNavLink to={user ? "/profile" : "/login"} icon={User} label={user ? "Profile" : "Login"} active={isActive('/profile') || isActive('/login')} />
                </div>
            </div>

            {/* Main Content */}
            <main className="flex-1 pt-20 pb-20 md:pb-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
                <Outlet />
            </main>

            {/* Footer - Minimal Legal Links */}
            <footer className="py-6 border-t border-white/5 bg-black/20 mt-auto">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <p className="text-gray-500 text-xs">
                        <Link to="/privacy-policy" className="hover:text-gray-400 transition-colors">Privacy Policy</Link>
                        {' '}<span className="text-gray-700">|</span>{' '}
                        <Link to="/terms-and-conditions" className="hover:text-gray-400 transition-colors">Terms</Link>
                        {' '}<span className="text-gray-700">|</span>{' '}
                        <Link to="/affiliate-disclosure" className="hover:text-gray-400 transition-colors">Affiliate Disclosure</Link>
                    </p>
                    <p className="text-gray-600 text-xs mt-2">
                        © {new Date().getFullYear()} DealDrop. All rights reserved.
                    </p>
                </div>
            </footer>
        </div>
    );
};

const NavLink = ({ to, icon: Icon, label, active }: any) => (
    <Link
        to={to}
        className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 ${active
            ? 'bg-white/10 text-white font-medium shadow-inner shadow-white/5'
            : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
    >
        <Icon className={`w-4 h-4 ${active ? 'text-purple-400' : ''}`} />
        <span>{label}</span>
    </Link>
);

const MobileNavLink = ({ to, icon: Icon, label, active }: any) => (
    <Link
        to={to}
        className={`flex flex-col items-center justify-center w-full h-full gap-1 ${active ? 'text-purple-400' : 'text-gray-500'
            }`}
    >
        <Icon className={`w-5 h-5 ${active ? 'fill-purple-400/20' : ''}`} />
        <span className="text-[10px] font-medium">{label}</span>
    </Link>
);

export default AppLayout;
