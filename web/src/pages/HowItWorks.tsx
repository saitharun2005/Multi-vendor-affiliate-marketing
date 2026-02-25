import React from 'react';
import { UserCircle, Link as LinkIcon, DollarSign, Gift } from 'lucide-react';

const HowItWorks: React.FC = () => {
    return (
        <div className="max-w-3xl mx-auto py-8 px-4">
            <h1 className="text-3xl font-bold text-gray-900 mb-6 tracking-tighter">How DealDrop Works</h1>

            <div className="space-y-8">
                <p className="text-base text-gray-600">
                    DealDrop is a community-driven platform where users discover and share shopping deals. Here's how it works:
                </p>

                <div className="space-y-6">
                    {/* Step 1 */}
                    <div className="flex gap-4 items-start">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                            <UserCircle className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 mb-1">1. Sign In</h3>
                            <p className="text-gray-600 text-sm">
                                Users sign in to DealDrop using Google Sign-In. This provides a secure and convenient way to access the platform without creating a new password.
                            </p>
                        </div>
                    </div>

                    {/* Step 2 */}
                    <div className="flex gap-4 items-start">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                            <LinkIcon className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 mb-1">2. Submit a Deal</h3>
                            <p className="text-gray-600 text-sm">
                                Any logged-in user can submit a deal by pasting a product link from a supported e-commerce platform (Amazon, Flipkart, Myntra, AJIO, etc.).
                            </p>
                        </div>
                    </div>

                    {/* Step 3 */}
                    <div className="flex gap-4 items-start">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                            <span className="text-xl">🔍</span>
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 mb-1">3. Automatic Product Details</h3>
                            <p className="text-gray-600 text-sm">
                                DealDrop automatically retrieves publicly available product information such as product name, price, and store name for display purposes.
                            </p>
                        </div>
                    </div>

                    {/* Step 4 */}
                    <div className="flex gap-4 items-start">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                            <DollarSign className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 mb-1">4. Affiliate Link Conversion</h3>
                            <p className="text-gray-600 text-sm">
                                Submitted product links may be converted into affiliate tracking links. This allows DealDrop to earn commissions when purchases are made through these links.
                            </p>
                        </div>
                    </div>

                    {/* Step 5 */}
                    <div className="flex gap-4 items-start">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                            <span className="text-xl">🛒</span>
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 mb-1">5. Purchase & Commission</h3>
                            <p className="text-gray-600 text-sm">
                                If a user makes a purchase through an affiliate link, DealDrop may earn a commission from the respective affiliate network.
                            </p>
                        </div>
                    </div>

                    {/* Step 6 */}
                    <div className="flex gap-4 items-start">
                        <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center">
                            <Gift className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-gray-900 mb-1">6. Reward Sharing</h3>
                            <p className="text-gray-600 text-sm">
                                A portion of the earned commission is shared with the user who submitted the deal, according to DealDrop's reward policy (up to 60% of the commission).
                            </p>
                        </div>
                    </div>
                </div>

                <div className="bg-blue-50 border border-blue-100 rounded-lg p-5 mt-6">
                    <h3 className="text-base font-bold text-gray-900 mb-2">Important Notes</h3>
                    <ul className="list-disc list-inside space-y-1 text-gray-600 text-sm pl-2 marker:text-blue-500">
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
