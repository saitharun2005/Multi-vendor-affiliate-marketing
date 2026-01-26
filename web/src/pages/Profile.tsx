import React from 'react';
import { UserCircle, LogOut, Mail, Calendar } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const Profile: React.FC = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
        } catch (error) {
            console.error("Failed to log out", error);
        }
    };

    const formatDate = (dateString: string | undefined) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    if (!user) {
        return (
            <div className="min-h-[calc(100vh-12rem)] flex items-center justify-center">
                <div className="text-center space-y-8 max-w-lg">
                    <div className="w-32 h-32 bg-white/5 rounded-full flex items-center justify-center mx-auto border-2 border-white/10">
                        <UserCircle className="w-16 h-16 text-gray-500" />
                    </div>
                    <div className="space-y-4">
                        <h2 className="text-4xl font-bold text-white">Welcome, Guest</h2>
                        <p className="text-gray-400 text-lg">
                            Please log in to manage your profile and deals.
                        </p>
                    </div>
                    <button
                        onClick={() => navigate('/login')}
                        className="px-8 py-3 rounded-xl bg-purple-600 text-white font-medium hover:bg-purple-700 transition-all hover:scale-105 shadow-lg shadow-purple-900/30"
                    >
                        Log In
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-[calc(100vh-12rem)] w-full">
            {/* Profile Card - Top Right */}
            <div className="flex justify-end">
                <div className="w-[340px]">
                    <div className="bg-white/5 border border-white/10 rounded-2xl backdrop-blur-xl shadow-xl p-6">

                        {/* Profile Picture */}
                        <div className="flex items-start gap-4 mb-6">
                            <div className="relative w-20 h-20 flex-shrink-0">
                                {user.photoURL ? (
                                    <img
                                        src={user.photoURL}
                                        alt="Profile"
                                        className="w-full h-full rounded-xl object-cover border-2 border-white/20"
                                    />
                                ) : (
                                    <div className="w-full h-full bg-white/10 rounded-xl flex items-center justify-center border-2 border-white/20">
                                        <UserCircle className="w-12 h-12 text-gray-300" />
                                    </div>
                                )}
                            </div>

                            <div className="flex-1 min-w-0">
                                {/* Name */}
                                <h2 className="text-xl font-medium text-white mb-1 truncate">
                                    {user.displayName || 'User'}
                                </h2>

                                {/* Verification Badge */}
                                {user.emailVerified && (
                                    <span className="inline-block px-2 py-0.5 bg-green-500/20 text-green-300 text-xs font-medium rounded-md border border-green-500/30">
                                        ✓ Verified
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Email */}
                        <div className="space-y-3 mb-6">
                            <div className="flex items-center gap-3 text-gray-300">
                                <Mail className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                <span className="text-sm truncate">{user.email}</span>
                            </div>

                            {/* Created Date */}
                            <div className="flex items-center gap-3 text-gray-300">
                                <Calendar className="w-4 h-4 text-gray-400 flex-shrink-0" />
                                <span className="text-sm">
                                    Joined {formatDate(user.metadata.creationTime)}
                                </span>
                            </div>
                        </div>

                        {/* Sign Out Button */}
                        <button
                            onClick={handleLogout}
                            className="w-full py-2.5 px-4 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all flex items-center justify-center gap-2 font-medium text-sm"
                        >
                            <LogOut className="w-4 h-4" />
                            Sign Out
                        </button>
                    </div>
                </div>
            </div>

            {/* Empty space below for future content */}
            <div className="mt-6">
                {/* Future content will go here */}
            </div>
        </div>
    );
};

export default Profile;

