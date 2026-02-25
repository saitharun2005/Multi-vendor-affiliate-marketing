import React from 'react';

const AffiliateDisclosure: React.FC = () => {
    return (
        <div className="max-w-3xl mx-auto py-8 px-4">
            <h1 className="text-3xl font-bold text-gray-900 mb-6 tracking-tighter">Affiliate Disclosure</h1>

            <div className="space-y-6 text-gray-600 text-sm leading-relaxed">
                <p>
                    DealDrop participates in affiliate marketing programs. Some links on this website are affiliate links, which means DealDrop may earn a commission if a purchase is made through those links, at no additional cost to the buyer.
                </p>

                <p>
                    Product prices, availability, discounts, and offers are controlled by the respective e-commerce platforms and may change at any time.
                </p>

                <div className="bg-blue-50 border border-blue-100 rounded-lg p-5 mt-6">
                    <h2 className="text-base font-bold text-gray-900 mb-3">What This Means</h2>
                    <ul className="list-disc list-inside space-y-1 pl-2 marker:text-blue-500">
                        <li>When you click on certain product links, you may be redirected through an affiliate tracking system</li>
                        <li>If you make a purchase, DealDrop may receive a small commission from the merchant</li>
                        <li>This commission does not increase the price you pay</li>
                        <li>A portion of the commission may be shared with the user who submitted the deal</li>
                    </ul>
                </div>

                <div className="mt-6">
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Our Commitment</h2>
                    <p>
                        DealDrop is committed to transparency. We only share deals that we believe offer genuine value to our community. Our affiliate relationships do not influence which deals are displayed or promoted on the platform.
                    </p>
                </div>

                <div className="mt-6">
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Questions?</h2>
                    <p>
                        If you have any questions about our affiliate relationships, please contact us at:{' '}
                        <a href="mailto:saitharunusirikapalli@gmail.com" className="text-blue-600 hover:text-blue-700 font-medium">
                            saitharunusirikapalli@gmail.com
                        </a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AffiliateDisclosure;
