import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, ArrowRight, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function Login() {
    const navigate = useNavigate();
    const { signInWithGoogle, sendLoginLink, completeLoginWithLink, loading: authLoading } = useAuth();

    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [emailSent, setEmailSent] = useState(false);
    const [verifying, setVerifying] = useState(false);

    useEffect(() => {
        // Handle Email Link Sign-in
        const handleEmailLink = async () => {
            if (window.location.search.includes('finishSignUp')) {
                setVerifying(true);
                // Retrieve email from storage or prompt user
                let emailForSignIn = window.localStorage.getItem('emailForSignIn');
                if (!emailForSignIn) {
                    // In a real app, you might show a modal to ask for email
                    // For now, checking if we can get it from prompt (not ideal in React)
                    // Or we just fail and ask them to input email again to confirm.
                    emailForSignIn = window.prompt('Please provide your email for confirmation');
                }

                if (emailForSignIn) {
                    try {
                        await completeLoginWithLink(emailForSignIn, window.location.href);
                        navigate('/'); // Redirect to home on success
                    } catch (err: any) {
                        console.error('Email link handling error:', err);
                        setError('Failed to verify login link. It might be expired or already used.');
                    }
                } else {
                    setError('Email is required to complete sign in.');
                }
                setVerifying(false);
            }
        };

        handleEmailLink();
    }, [completeLoginWithLink, navigate]);

    const handleGoogleLogin = async () => {
        try {
            setError('');
            await signInWithGoogle();
            // Auth state change will handle redirect if wrapped in protected route or listener
            // But we can also force navigate
            navigate('/');
        } catch (err: any) {
            console.error('Google login error:', err);
            setError('Failed to sign in with Google.');
        }
    };

    const handleEmailLogin = async (e: React.FormEvent) => {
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
            console.error('Login sending error:', err);
            setError(err.message || 'Failed to send login link.');
        } finally {
            setLoading(false);
        }
    };

    if (verifying) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-900">
                <div className="text-white text-xl">Verifying your login...</div>
            </div>
        );
    }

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
                        Click the link to sign in.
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
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-50 rounded-full blur-[100px] -z-10 opacity-60" />
            <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-50 rounded-full blur-[100px] -z-10 opacity-60" />

            {/* Left Side - Typography */}
            <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
                className="hidden lg:flex lg:w-1/2 relative items-center justify-center p-12 bg-gray-50 border-r border-gray-100"
            >
                <div className="relative max-w-lg">
                    <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="text-7xl font-black mb-6 leading-tight text-gray-900"
                    >
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
                            Find Amazing
                        </span>
                        <br />
                        <span className="text-gray-900">
                            Deals Daily
                        </span>
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="text-2xl text-gray-500 mb-8 font-light"
                    >
                        Save big on your favorite products from top e-commerce platforms
                    </motion.p>
                </div>
            </motion.div>

            {/* Right Side - Login Form */}
            <div className="w-full lg:w-1/2 relative flex items-center justify-center p-6 lg:p-12">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.2 }}
                    className="w-full max-w-md"
                >
                    <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
                        <div className="text-center mb-8">
                            <h1 className="text-4xl font-bold text-gray-900 mb-2">
                                Welcome Back
                            </h1>
                            <p className="text-gray-500">Sign in to continue to DealDrop</p>
                        </div>

                        {error && (
                            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm">
                                {error}
                            </div>
                        )}

                        <div className="space-y-4">
                            <button
                                onClick={handleGoogleLogin}
                                disabled={loading || authLoading}
                                className="w-full py-4 px-6 bg-white border border-gray-200 text-gray-900 hover:bg-gray-50 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
                                Sign in with Google
                            </button>

                            <div className="relative flex items-center gap-4 py-2">
                                <div className="h-px bg-gray-200 flex-1" />
                                <span className="text-gray-400 text-sm">OR</span>
                                <div className="h-px bg-gray-200 flex-1" />
                            </div>

                            <form onSubmit={handleEmailLogin} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        Email Address
                                    </label>
                                    <div className="relative">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => {
                                                setEmail(e.target.value);
                                                setError('');
                                            }}
                                            required
                                            placeholder="you@example.com"
                                            className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-gray-900 placeholder-gray-400 transition-all"
                                        />
                                    </div>
                                </div>

                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    type="submit"
                                    disabled={loading || authLoading}
                                    className="w-full py-4 px-6 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading ? 'Sending Link...' : 'Send Login Link'}
                                    <ArrowRight className="w-5 h-5" />
                                </motion.button>
                            </form>
                        </div>

                        <div className="mt-8 text-center">
                            <p className="text-gray-500">
                                Don't have an account?{' '}
                                <Link to="/signup" className="text-blue-600 hover:text-blue-700 font-semibold transition-colors">
                                    Sign up
                                </Link>
                            </p>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
