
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
        <div className="flex justify-center items-center h-64 text-white">
            <Loader className="animate-spin w-8 h-8" />
        </div>
    );

    return (
        <div className="max-w-2xl mx-auto space-y-8 animate-fade-in">
            <button
                onClick={() => navigate('/deals')}
                className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
            >
                <ArrowLeft size={20} /> Back to Deals
            </button>

            <div className="bg-slate-800/50 backdrop-blur-md border border-white/10 p-8 rounded-3xl shadow-xl">
                <h1 className="text-3xl font-bold text-white mb-6">Edit Deal</h1>

                {error && (
                    <div className="bg-red-500/20 text-red-300 p-4 rounded-xl mb-6 border border-red-500/30">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSave} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">Deal Title</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-400 mb-2">Price (₹)</label>
                        <input
                            type="number"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            className="w-full bg-slate-900/50 border border-white/10 rounded-xl px-4 py-3 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold py-4 rounded-xl hover:shadow-lg hover:shadow-purple-500/20 transition-all active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {saving ? (
                            <>
                                <Loader className="animate-spin w-5 h-5" /> Saving...
                            </>
                        ) : (
                            <>
                                <Save className="w-5 h-5" /> Save Changes
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default EditDeal;
