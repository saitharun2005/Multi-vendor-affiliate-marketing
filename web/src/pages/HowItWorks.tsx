import React from 'react';
import { UserCircle, Link as LinkIcon, DollarSign, Gift } from 'lucide-react';

const HowItWorks: React.FC = () => {
    return (
        <div className="max-w-4xl mx-auto py-12 px-6">
            <h1 className="text-4xl font-bold text-white mb-8">How DealDrop Works</h1>

            <div className="space-y-8">
                <p className="text-xl text-gray-300">
                    DealDrop is a community-driven platform where users discover and share shopping deals. Here's how it works:
                </p>

                <div className="space-y-6">
                    {/* Step 1 */}
                    <div className="flex gap-6 items-start">
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                            <UserCircle className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">1. Sign In</h3>
                            <p className="text-gray-300">
                                Users sign in to DealDrop using Google Sign-In. This provides a secure and convenient way to access the platform without creating a new password.
                            </p>
                        </div>
                    </div>

                    {/* Step 2 */}
                    <div className="flex gap-6 items-start">
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                            <LinkIcon className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">2. Submit a Deal</h3>
                            <p className="text-gray-300">
                                Any logged-in user can submit a deal by pasting a product link from a supported e-commerce platform (Amazon, Flipkart, Myntra, AJIO, etc.).
                            </p>
                        </div>
                    </div>

                    {/* Step 3 */}
                    <div className="flex gap-6 items-start">
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                            <span className="text-2xl">🔍</span>
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">3. Automatic Product Details</h3>
                            <p className="text-gray-300">
                                DealDrop automatically retrieves publicly available product information such as product name, price, and store name for display purposes.
                            </p>
                        </div>
                    </div>

                    {/* Step 4 */}
                    <div className="flex gap-6 items-start">
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                            <DollarSign className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">4. Affiliate Link Conversion</h3>
                            <p className="text-gray-300">
                                Submitted product links may be converted into affiliate tracking links. This allows DealDrop to earn commissions when purchases are made through these links.
                            </p>
                        </div>
                    </div>

                    {/* Step 5 */}
                    <div className="flex gap-6 items-start">
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                            <span className="text-2xl">🛒</span>
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">5. Purchase & Commission</h3>
                            <p className="text-gray-300">
                                If a user makes a purchase through an affiliate link, DealDrop may earn a commission from the respective affiliate network.
                            </p>
                        </div>
                    </div>

                    {/* Step 6 */}
                    <div className="flex gap-6 items-start">
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center">
                            <Gift className="w-6 h-6 text-purple-400" />
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">6. Reward Sharing</h3>
                            <p className="text-gray-300">
                                A portion of the earned commission is shared with the user who submitted the deal, according to DealDrop's reward policy (up to 60% of the commission).
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-6 mt-8">
                    <h3 className="text-xl font-bold text-white mb-3">Important Notes</h3>
                    <ul className="list-disc list-inside space-y-2 text-gray-300">
                        <li>DealDrop does not sell products directly</li>
                        <li>All purchases are made through the respective e-commerce platforms</li>
                        <li>Commission approval depends on the affiliate network</li>
                        <li>Rewards are subject to order confirmation and validation</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default HowItWorks;
