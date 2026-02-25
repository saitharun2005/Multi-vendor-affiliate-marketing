import React from 'react';
import { Mail, MessageCircle } from 'lucide-react';

const Contact: React.FC = () => {
    return (
        <div className="max-w-3xl mx-auto py-8 px-4">
            <h1 className="text-3xl font-bold text-gray-900 mb-6 tracking-tighter">Contact Us</h1>

            <div className="space-y-6">
                <p className="text-base text-gray-600">
                    Have questions, feedback, or need support? We're here to help!
                </p>

                <div className="grid md:grid-cols-2 gap-4">
                    {/* Email Contact */}
                    <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-all">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                                <Mail className="w-5 h-5 text-blue-600" />
                            </div>
                            <h2 className="text-lg font-bold text-gray-900">Email Support</h2>
                        </div>
                        <p className="text-gray-500 mb-3 text-sm">
                            For general inquiries, support requests, or feedback, please email us at:
                        </p>
                        <a
                            href="mailto:saitharunusirikapalli@gmail.com"
                            className="text-blue-600 hover:text-blue-700 text-base font-semibold"
                        >
                            saitharunusirikapalli@gmail.com
                        </a>
                    </div>

                    {/* Response Time */}
                    <div className="bg-gray-50 border border-gray-100 rounded-lg p-6">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                                <MessageCircle className="w-5 h-5 text-gray-600" />
                            </div>
                            <h2 className="text-lg font-bold text-gray-900">Response Time</h2>
                        </div>
                        <p className="text-gray-500 text-sm">
                            We typically respond to all inquiries within 24-48 hours during business days.
                        </p>
                    </div>
                </div>

                <div className="bg-blue-50 border border-blue-100 rounded-lg p-5 mt-6">
                    <h3 className="text-base font-bold text-gray-900 mb-2">What We Can Help With</h3>
                    <ul className="list-disc list-inside space-y-1 text-gray-600 text-sm pl-2 marker:text-blue-500">
                        <li>Account-related questions</li>
                        <li>Technical support</li>
                        <li>Rewards and commission inquiries</li>
                        <li>Deal submission issues</li>
                        <li>General platform questions</li>
                        <li>Partnership opportunities</li>
                    </ul>
                </div>

                <div className="bg-gray-50 border border-gray-100 rounded-lg p-5">
                    <h3 className="text-base font-bold text-gray-900 mb-2">Before You Contact Us</h3>
                    <p className="text-gray-600 mb-2 text-sm">
                        Please check our other pages for quick answers:
                    </p>
                    <ul className="list-disc list-inside space-y-1 text-gray-600 text-sm pl-2 marker:text-gray-400">
                        <li><a href="/how-it-works" className="text-blue-600 hover:text-blue-700">How It Works</a> - Learn about the platform</li>
                        <li><a href="/rewards-policy" className="text-blue-600 hover:text-blue-700">Rewards Policy</a> - Commission sharing details</li>
                        <li><a href="/privacy-policy" className="text-blue-600 hover:text-blue-700">Privacy Policy</a> - Data and privacy information</li>
                        <li><a href="/terms-and-conditions" className="text-blue-600 hover:text-blue-700">Terms & Conditions</a> - Platform rules and guidelines</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default Contact;
