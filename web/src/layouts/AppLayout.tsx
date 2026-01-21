
import React from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Home, PlusCircle, CheckCircle, User } from 'lucide-react';

const AppLayout: React.FC = () => {
    const location = useLocation();

    const isActive = (path: string) => location.pathname === path;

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
                            <NavLink to="/" icon={Home} label="Home" active={isActive('/')} />
                            <NavLink to="/post" icon={PlusCircle} label="Post Deal" active={isActive('/post')} />
                            <NavLink to="/deals" icon={CheckCircle} label="Verified" active={isActive('/deals')} />
                            <NavLink to="/profile" icon={User} label="Profile" active={isActive('/profile')} />
                        </div>

                        {/* Mobile Menu Button - Simplified for MVP, could add drawer later */}
                        <div className="md:hidden flex items-center gap-4">
                            {/* Mobile bottom nav logic is handled below in a separate block usually, 
                   but for simplicity we can keep top nav or just rely on desktop style for now 
                   as per request "in navbar have one screen to post affliaet links" 
                   For a truly mobile-first app, a bottom bar is better. Let's stick to top bar for now.
               */}
                            <Link to="/profile" className="p-2 rounded-full hover:bg-white/10 transition-colors">
                                <User className="w-5 h-5" />
                            </Link>
                        </div>
                    </div>
                </div>
            </nav>

            {/* Mobile Bottom Navigation (Optional but good for mobile view) */}
            <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-gray-900/90 backdrop-blur-xl border-t border-white/10 pb-safe">
                <div className="flex justify-around items-center h-16">
                    <MobileNavLink to="/" icon={Home} label="Home" active={isActive('/')} />
                    <MobileNavLink to="/post" icon={PlusCircle} label="Post" active={isActive('/post')} />
                    <MobileNavLink to="/deals" icon={CheckCircle} label="Verified" active={isActive('/deals')} />
                    <MobileNavLink to="/profile" icon={User} label="Profile" active={isActive('/profile')} />
                </div>
            </div>

            {/* Main Content */}
            <main className="flex-1 pt-20 pb-20 md:pb-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
                <Outlet />
            </main>

            {/* Footer - Only visible on desktop/large screens to avoid clutter on mobile */}
            <footer className="hidden md:block py-8 border-t border-white/5 bg-black/20 mt-auto">
                <div className="max-w-7xl mx-auto px-4 text-center text-gray-500 text-sm">
                    <p>© {new Date().getFullYear()} DealDrop. All rights reserved.</p>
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
