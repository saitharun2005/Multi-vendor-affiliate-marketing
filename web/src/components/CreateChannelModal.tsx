import React, { useState } from 'react';
import { X, Loader2 } from 'lucide-react';

interface CreateChannelModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreate: (name: string, description: string) => Promise<void>;
}

const CreateChannelModal: React.FC<CreateChannelModalProps> = ({ isOpen, onClose, onCreate }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!name.trim()) {
            setError('Channel name is required');
            return;
        }

        if (name.length < 3) {
            setError('Channel name must be at least 3 characters');
            return;
        }

        if (name.length > 50) {
            setError('Channel name must be less than 50 characters');
            return;
        }

        setIsLoading(true);
        try {
            await onCreate(name.trim(), description.trim());
            setName('');
            setDescription('');
            onClose();
        } catch (err: any) {
            setError(err.message || 'Failed to create channel');
        } finally {
            setIsLoading(false);
        }
    };

    const handleClose = () => {
        if (!isLoading) {
            setName('');
            setDescription('');
            setError('');
            onClose();
        }
    };

    if (!isOpen) return null;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-900">Create New Channel</h2>
                    <button
                        onClick={handleClose}
                        disabled={isLoading}
                        className="p-2 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 text-gray-500 hover:text-gray-900"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {/* Channel Name */}
                    <div>
                        <label htmlFor="channel-name" className="block text-sm font-bold text-gray-700 mb-2">
                            Channel Name <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="channel-name"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="e.g., Tech Deals, Fashion Finds"
                            disabled={isLoading}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all disabled:opacity-50"
                            maxLength={50}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            {name.length}/50 characters
                        </p>
                    </div>

                    {/* Description */}
                    <div>
                        <label htmlFor="channel-description" className="block text-sm font-bold text-gray-700 mb-2">
                            Description
                        </label>
                        <textarea
                            id="channel-description"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Tell people what your channel is about..."
                            disabled={isLoading}
                            rows={4}
                            className="w-full px-4 py-3 bg-gray-50 border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none disabled:opacity-50"
                            maxLength={500}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            {description.length}/500 characters
                        </p>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="p-3 bg-red-50 border border-red-100 rounded-lg">
                            <p className="text-sm text-red-600 font-medium">{error}</p>
                        </div>
                    )}

                    {/* Buttons */}
                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={isLoading}
                            className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200 transition-colors disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isLoading || !name.trim()}
                            className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 shadow-lg hover:shadow-blue-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                'Create Channel'
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default CreateChannelModal;
