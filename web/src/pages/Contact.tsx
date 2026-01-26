import React from 'react';
import { Mail, MessageCircle } from 'lucide-react';

const Contact: React.FC = () => {
    return (
        <div className="max-w-4xl mx-auto py-12 px-6">
            <h1 className="text-4xl font-bold text-white mb-8">Contact Us</h1>

            <div className="space-y-8">
                <p className="text-xl text-gray-300">
                    Have questions, feedback, or need support? We're here to help!
                </p>

                <div className="grid md:grid-cols-2 gap-6">
                    {/* Email Contact */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-8 hover:border-purple-500/30 transition-all">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                                <Mail className="w-6 h-6 text-purple-400" />
                            </div>
                            <h2 className="text-2xl font-bold text-white">Email Support</h2>
                        </div>
                        <p className="text-gray-300 mb-4">
                            For general inquiries, support requests, or feedback, please email us at:
                        </p>
                        <a
                            href="mailto:saitharunusirikapalli@gmail.com"
                            className="text-purple-400 hover:text-purple-300 text-lg font-semibold"
                        >
                            saitharunusirikapalli@gmail.com
                        </a>
                    </div>

                    {/* Response Time */}
                    <div className="bg-white/5 border border-white/10 rounded-2xl p-8">
                        <div className="flex items-center gap-4 mb-4">
                            <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                                <MessageCircle className="w-6 h-6 text-blue-400" />
                            </div>
                            <h2 className="text-2xl font-bold text-white">Response Time</h2>
                        </div>
                        <p className="text-gray-300">
                            We typically respond to all inquiries within 24-48 hours during business days.
                        </p>
                    </div>
                </div>

                <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-6 mt-8">
                    <h3 className="text-xl font-bold text-white mb-3">What We Can Help With</h3>
                    <ul className="list-disc list-inside space-y-2 text-gray-300">
                        <li>Account-related questions</li>
                        <li>Technical support</li>
                        <li>Rewards and commission inquiries</li>
                        <li>Deal submission issues</li>
                        <li>General platform questions</li>
                        <li>Partnership opportunities</li>
                    </ul>
                </div>

                <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-6">
                    <h3 className="text-xl font-bold text-white mb-3">Before You Contact Us</h3>
                    <p className="text-gray-300 mb-3">
                        Please check our other pages for quick answers:
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-gray-300">
                        <li><a href="/how-it-works" className="text-purple-400 hover:text-purple-300">How It Works</a> - Learn about the platform</li>
                        <li><a href="/rewards-policy" className="text-purple-400 hover:text-purple-300">Rewards Policy</a> - Commission sharing details</li>
                        <li><a href="/privacy-policy" className="text-purple-400 hover:text-purple-300">Privacy Policy</a> - Data and privacy information</li>
                        <li><a href="/terms-and-conditions" className="text-purple-400 hover:text-purple-300">Terms & Conditions</a> - Platform rules and guidelines</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default Contact;
