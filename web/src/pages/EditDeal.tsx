
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { ArrowLeft, Loader, Save } from 'lucide-react';

const EditDeal: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [title, setTitle] = useState('');
    const [price, setPrice] = useState('');
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchDeal();
    }, [id]);

    const fetchDeal = async () => {
        if (!id) return;
        try {
            const { data, error } = await supabase
                .from('deals')
                .select('*')
                .eq('id', id)
                .single();

            if (error) throw error;
            if (data) {
                setTitle(data.title);
                setPrice(data.price || '');
            }
        } catch (err: any) {
            console.error('Error fetching deal:', err);
            setError('Could not load deal details');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const { error } = await supabase
                .from('deals')
                .update({ title, price })
                .eq('id', id);

            if (error) throw error;
            navigate('/deals');
        } catch (err: any) {
            console.error('Error updating deal:', err);
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (loading) return (
        <div className="flex justify-center items-center h-64 text-blue-600">
            <Loader className="animate-spin w-8 h-8" />
        </div>
    );

    return (
        <div className="max-w-xl mx-auto space-y-6 animate-fade-in content-container py-8">
            <button
                onClick={() => navigate('/deals')}
                className="flex items-center gap-1.5 text-gray-500 hover:text-gray-900 transition-colors text-sm font-medium"
            >
                <ArrowLeft size={16} /> Back to Deals
            </button>

            <div className="bg-white border border-gray-200 p-6 rounded-2xl shadow-sm">
                <h1 className="text-2xl font-bold text-gray-900 mb-5">Edit Deal</h1>

                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-5 border border-red-100 text-sm font-medium">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSave} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide">Deal Title</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm font-medium"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide">Price (₹)</label>
                        <input
                            type="number"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2.5 text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-sm font-medium"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 hover:shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 text-sm mt-2"
                    >
                        {saving ? (
                            <>
                                <Loader className="animate-spin w-4 h-4" /> Saving...
                            </>
                        ) : (
                            <>
                                <Save className="w-4 h-4" /> Save Changes
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default EditDeal;
