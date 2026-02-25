import React from 'react';

const RewardsPolicy: React.FC = () => {
    return (
        <div className="max-w-3xl mx-auto py-8 px-4">
            <h1 className="text-3xl font-bold text-gray-900 mb-6 tracking-tighter">Rewards Policy</h1>

            <div className="space-y-6 text-gray-600 text-sm leading-relaxed">
                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Revenue Model</h2>
                    <p className="mb-2">
                        DealDrop operates on an affiliate-based revenue model.
                    </p>
                    <p>
                        When a user-submitted deal results in a successful purchase through an affiliate link, DealDrop may earn a commission from the affiliate network.
                    </p>
                </section>

                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Commission Sharing</h2>
                    <p className="mb-3">From the commission received:</p>
                    <div className="bg-blue-50 border border-blue-100 rounded-lg p-5">
                        <ul className="space-y-2">
                            <li className="flex items-start">
                                <span className="text-blue-500 mr-2 font-bold">•</span>
                                <span><strong className="text-gray-900">Up to 60%</strong> of the commission may be shared with the user who submitted the deal</span>
                            </li>
                            <li className="flex items-start">
                                <span className="text-blue-500 mr-2 font-bold">•</span>
                                <span><strong className="text-gray-900">The remaining portion</strong> is retained by DealDrop to support platform operations</span>
                            </li>
                        </ul>
                    </div>
                </section>

                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Important Conditions</h2>
                    <p className="mb-2">Commission sharing is subject to:</p>
                    <ul className="list-disc list-inside space-y-1 mb-4 pl-2 marker:text-gray-400">
                        <li>Affiliate network validation</li>
                        <li>Order confirmation</li>
                        <li>Return or cancellation policies</li>
                        <li>Minimum payout thresholds</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">No Guarantees</h2>
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-5">
                        <p className="mb-2 text-yellow-800">
                            <strong className="text-yellow-900">Important:</strong> DealDrop does not guarantee commissions for every transaction, as final approval and payout depend entirely on the affiliate network.
                        </p>
                        <p className="text-yellow-800">
                            Commissions may be reversed or withheld if orders are cancelled, returned, or deemed invalid by the affiliate network.
                        </p>
                    </div>
                </section>

                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Payout Process</h2>
                    <ul className="list-disc list-inside space-y-1 pl-2 marker:text-gray-400">
                        <li>Rewards are calculated based on confirmed affiliate commissions</li>
                        <li>Payouts are processed according to our payout schedule</li>
                        <li>Minimum payout thresholds may apply</li>
                        <li>Users will be notified of their earnings through their account dashboard</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Contact</h2>
                    <p>
                        For questions about rewards or commissions, contact:{' '}
                        <a href="mailto:saitharunusirikapalli@gmail.com" className="text-blue-600 hover:text-blue-700 font-medium">
                            saitharunusirikapalli@gmail.com
                        </a>
                    </p>
                </section>
            </div>
        </div>
    );
};

export default RewardsPolicy;
