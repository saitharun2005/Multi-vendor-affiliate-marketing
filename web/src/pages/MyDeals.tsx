import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { Deal } from '../types';
import { dealToProductData, normalizeDeal } from '../utils/deals';
import ProductCard from '../components/ProductCard';
import { useAuth } from '../contexts/AuthContext';
import { Loader, AlertCircle, Ghost, Package } from 'lucide-react';

const MyDeals: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [deals, setDeals] = useState<Deal[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (user) {
            fetchMyDeals();
        }
    }, [user]);

    const fetchMyDeals = async () => {
        if (!user) return;

        try {
            setLoading(true);
            const { data, error } = await supabase
                .from('deals')
                .select('*')
                .eq('posted_by', user.uid)
                .order('created_at', { ascending: false });

            if (error) throw error;

            const typedDeals = (data || []).map((d: Deal) => normalizeDeal(d));

            setDeals(typedDeals);
        } catch (err: any) {
            console.error('Error fetching my deals:', err);
            setError('Failed to load your deals. Please try again later.');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!window.confirm('Are you sure you want to delete this deal?')) return;

        try {
            const { error } = await supabase.from('deals').delete().eq('id', id);
            if (error) throw error;
            // Optimistic update
            setDeals(deals.filter(d => d.id !== id));
        } catch (err: any) {
            console.error('Error deleting deal:', err);
            alert('Failed to delete deal: ' + err.message);
        }
    };

    if (!user) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh] text-center space-y-4">
                <p className="text-gray-600 text-lg font-medium">Please log in to view your deals.</p>
                <button
                    onClick={() => navigate('/login')}
                    className="px-6 py-2 bg-blue-600 rounded-lg text-white font-bold hover:bg-blue-700 transition"
                >
                    Log In
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            <div className="text-left space-y-2">
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                    My Posted Deals
                    <span className="text-sm font-bold px-3 py-1 bg-blue-50 text-blue-600 rounded-full border border-blue-100">
                        {deals.length} Total
                    </span>
                </h1>
                <p className="text-gray-500 font-medium">Manage all the deals you have shared with the community.</p>
            </div>

            {error ? (
                <div className="bg-red-50 border border-red-100 rounded-2xl p-6 text-center text-red-600 max-w-lg mx-auto">
                    <AlertCircle className="w-10 h-10 mx-auto mb-2" />
                    <p className="font-medium">{error}</p>
                    <button
                        onClick={fetchMyDeals}
                        className="mt-4 px-4 py-2 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors font-medium"
                    >
                        Retry
                    </button>
                </div>
            ) : loading ? (
                <div className="flex flex-col items-center justify-center py-20 text-blue-600">
                    <Loader className="w-10 h-10 animate-spin mb-4" />
                    <p className="font-medium text-gray-600">Loading your deals...</p>
                </div>
            ) : deals.length === 0 ? (
                <div className="text-center py-20 text-gray-500 space-y-4 bg-white rounded-2xl border border-gray-200 shadow-sm">
                    <Package className="w-16 h-16 mx-auto text-gray-300" />
                    <h3 className="text-xl font-bold text-gray-900">You haven't posted any deals yet</h3>
                    <p className="text-gray-500">Share your first deal and start earning rewards!</p>
                    <button
                        onClick={() => navigate('/post')}
                        className="inline-block mt-4 px-6 py-3 bg-blue-600 rounded-xl text-white font-bold hover:bg-blue-700 transition shadow-lg hover:shadow-blue-500/25"
                    >
                        Post a Deal
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                    {deals.map((deal) => (
                        <div key={deal.id} className="h-full">
                            <ProductCard
                                product={dealToProductData(deal)}
                                onDelete={() => handleDelete(deal.id)}
                                onEdit={() => window.location.href = `/edit/${deal.id}`}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MyDeals;
