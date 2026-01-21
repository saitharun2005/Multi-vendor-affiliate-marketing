
import React from 'react';
import { UserCircle } from 'lucide-react';

const Profile: React.FC = () => {
    return (
        <div className="text-center py-20 space-y-6">
            <div className="w-24 h-24 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 border-2 border-white/10">
                <UserCircle className="w-12 h-12 text-gray-500" />
            </div>
            <h2 className="text-3xl font-bold text-white">Your Profile</h2>
            <p className="text-gray-400 max-w-md mx-auto">
                Manage your posted deals and account settings here.
            </p>
            <div className="inline-block px-4 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm mt-4">
                Login Integration Coming Soon
            </div>
        </div>
    );
};

export default Profile;
