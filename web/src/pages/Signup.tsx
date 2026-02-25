import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ArrowRight, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Signup() {
    const { signInWithGoogle, sendLoginLink, loading: authLoading } = useAuth();

    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [emailSent, setEmailSent] = useState(false);

    const handleGoogleSignup = async () => {
        try {
            setError('');
            await signInWithGoogle();
            // Redirect handled by Firebase/AuthContext/Router automatically usually, 
            // or we might need to navigate. But signInWithPopup resolves when done.
            // If we need to redirect, we can add useNavigate here. 
            // The AuthContext doesn't auto-redirect in signInWithGoogle currently, 
            // but the AuthState listener in App causes re-render. 
            // We'll rely on global auth state redirection (if App handles it)
            // or manual redirection if needed.
        } catch (err: any) {
            console.error('Google signup error:', err);
            setError('Failed to sign in with Google.');
        }
    };

    const handleEmailSignup = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) {
            setError('Please enter a valid email address');
            return;
        }

        try {
            setLoading(true);
            setError('');
            await sendLoginLink(email);
            setEmailSent(true);
        } catch (err: any) {
            console.error('Signup error:', err);
            setError(err.message || 'Failed to send login link. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (emailSent) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-900 p-6">
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="max-w-md w-full glass rounded-3xl p-8 shadow-2xl text-center"
                >
                    <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
                        <CheckCircle className="w-8 h-8 text-green-400" />
                    </div>
                    <h2 className="text-3xl font-bold text-white mb-4">Check your inbox</h2>
                    <p className="text-gray-300 mb-8">
                        We sent a magic link to <span className="text-purple-400 font-semibold">{email}</span>.
                        Click the link to complete your sign up.
                    </p>
                    <button
                        onClick={() => setEmailSent(false)}
                        className="text-purple-400 hover:text-purple-300 font-medium"
                    >
                        Try a different email
                    </button>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex relative overflow-hidden bg-white">
            {/* Background Decoration */}
            <div className="absolute inset-0 bg-white" />
            <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-pink-50 rounded-full blur-[100px] -z-10 opacity-60" />
            <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-blue-50 rounded-full blur-[100px] -z-10 opacity-60" />

            {/* Left Side - Typography */}
            <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="hidden lg:flex lg:w-1/2 relative items-center justify-center p-8 bg-gray-50 border-r border-gray-100"
            >
                <div className="relative max-w-lg text-center lg:text-left">
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="text-5xl font-black mb-4 leading-tight text-gray-900"
                    >
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-purple-500">
                            Join the
                        </span>
                        <br />
                        <span className="text-gray-900">
                            Revolution
                        </span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="text-xl text-gray-500 mb-6 font-light max-w-md"
                    >
                        Experience the simplified way to shop and save.
                    </motion.p>
                </div>
            </motion.div>

            {/* Right Side - Signup Form */}
            <div className="w-full lg:w-1/2 relative flex items-center justify-center p-4 lg:p-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="w-full max-w-[400px]"
                >
                    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                        <div className="text-center mb-6">
                            <h1 className="text-2xl font-bold text-gray-900 mb-1.5">
                                Create Account
                            </h1>
                            <p className="text-xs text-gray-500 font-medium">Join DealDrop today</p>
                        </div>

                        {error && (
                            <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-lg text-red-600 text-xs font-medium">
                                {error}
                            </div>
                        )}

                        <div className="space-y-3">
                            <button
                                onClick={handleGoogleSignup}
                                disabled={loading || authLoading}
                                className="w-full py-2.5 px-4 bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                            >
                                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-4 h-4" />
                                Sign up with Google
                            </button>

                            <div className="relative flex items-center gap-4 py-1">
                                <div className="h-px bg-gray-200 flex-1" />
                                <span className="text-gray-400 text-xs uppercase font-bold tracking-wider">OR</span>
                                <div className="h-px bg-gray-200 flex-1" />
                            </div>

                            <form onSubmit={handleEmailSignup} className="space-y-3">
                                <div>
                                    <label className="block text-xs font-bold text-gray-700 mb-1.5 uppercase tracking-wide">
                                        Email Address
                                    </label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => {
                                                setEmail(e.target.value);
                                                setError('');
                                            }}
                                            required
                                            placeholder="you@example.com"
                                            className="w-full pl-10 pr-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400 transition-all text-sm font-medium"
                                        />
                                    </div>
                                </div>

                                <motion.button
                                    whileHover={{ scale: 1.01 }}
                                    whileTap={{ scale: 0.99 }}
                                    type="submit"
                                    disabled={loading || authLoading}
                                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold flex items-center justify-center gap-2 transition-all shadow-sm shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                >
                                    {loading ? 'Sending Link...' : 'Send Login Link'}
                                    <ArrowRight className="w-4 h-4" />
                                </motion.button>
                            </form>
                        </div>

                        <div className="mt-6 text-center">
                            <p className="text-xs text-gray-500 font-medium">
                                Already have an account?{' '}
                                <Link to="/login" className="text-blue-600 hover:text-blue-700 font-bold transition-colors">
                                    Sign in
                                </Link>
                            </p>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
