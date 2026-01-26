import React from 'react';

const AffiliateDisclosure: React.FC = () => {
    return (
        <div className="max-w-4xl mx-auto py-12 px-6">
            <h1 className="text-4xl font-bold text-white mb-8">Affiliate Disclosure</h1>

            <div className="space-y-6 text-gray-300">
                <p>
                    DealDrop participates in affiliate marketing programs. Some links on this website are affiliate links, which means DealDrop may earn a commission if a purchase is made through those links, at no additional cost to the buyer.
                </p>

                <p>
                    Product prices, availability, discounts, and offers are controlled by the respective e-commerce platforms and may change at any time.
                </p>

                <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-6 mt-8">
                    <h2 className="text-xl font-bold text-white mb-3">What This Means</h2>
                    <ul className="list-disc list-inside space-y-2">
                        <li>When you click on certain product links, you may be redirected through an affiliate tracking system</li>
                        <li>If you make a purchase, DealDrop may receive a small commission from the merchant</li>
                        <li>This commission does not increase the price you pay</li>
                        <li>A portion of the commission may be shared with the user who submitted the deal</li>
                    </ul>
                </div>

                <div className="mt-8">
                    <h2 className="text-2xl font-bold text-white mb-4">Our Commitment</h2>
                    <p>
                        DealDrop is committed to transparency. We only share deals that we believe offer genuine value to our community. Our affiliate relationships do not influence which deals are displayed or promoted on the platform.
                    </p>
                </div>

                <div className="mt-8">
                    <h2 className="text-2xl font-bold text-white mb-4">Questions?</h2>
                    <p>
                        If you have any questions about our affiliate relationships, please contact us at:{' '}
                        <a href="mailto:saitharunusirikapalli@gmail.com" className="text-purple-400 hover:text-purple-300">
                            saitharunusirikapalli@gmail.com
                        </a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AffiliateDisclosure;
