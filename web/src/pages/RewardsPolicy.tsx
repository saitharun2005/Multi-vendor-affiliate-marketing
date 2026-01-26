import React from 'react';

const RewardsPolicy: React.FC = () => {
    return (
        <div className="max-w-4xl mx-auto py-12 px-6">
            <h1 className="text-4xl font-bold text-white mb-8">Rewards & Commission Sharing Policy</h1>

            <div className="space-y-8 text-gray-300">
                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">Revenue Model</h2>
                    <p>
                        DealDrop operates on an affiliate-based revenue model.
                    </p>
                    <p className="mt-4">
                        When a user-submitted deal results in a successful purchase through an affiliate link, DealDrop may earn a commission from the affiliate network.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">Commission Sharing</h2>
                    <p className="mb-4">From the commission received:</p>
                    <div className="bg-purple-500/10 border border-purple-500/20 rounded-xl p-6">
                        <ul className="space-y-3">
                            <li className="flex items-start">
                                <span className="text-purple-400 mr-3">•</span>
                                <span><strong className="text-white">Up to 60%</strong> of the commission may be shared with the user who submitted the deal</span>
                            </li>
                            <li className="flex items-start">
                                <span className="text-purple-400 mr-3">•</span>
                                <span><strong className="text-white">The remaining portion</strong> is retained by DealDrop to support platform operations</span>
                            </li>
                        </ul>
                    </div>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">Important Conditions</h2>
                    <p className="mb-4">Commission sharing is subject to:</p>
                    <ul className="list-disc list-inside space-y-2">
                        <li>Affiliate network validation</li>
                        <li>Order confirmation</li>
                        <li>Return or cancellation policies</li>
                        <li>Minimum payout thresholds</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">No Guarantees</h2>
                    <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-6">
                        <p className="mb-3">
                            <strong className="text-yellow-400">Important:</strong> DealDrop does not guarantee commissions for every transaction, as final approval and payout depend entirely on the affiliate network.
                        </p>
                        <p>
                            Commissions may be reversed or withheld if orders are cancelled, returned, or deemed invalid by the affiliate network.
                        </p>
                    </div>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">Payout Process</h2>
                    <ul className="list-disc list-inside space-y-2">
                        <li>Rewards are calculated based on confirmed affiliate commissions</li>
                        <li>Payouts are processed according to our payout schedule</li>
                        <li>Minimum payout thresholds may apply</li>
                        <li>Users will be notified of their earnings through their account dashboard</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">Contact</h2>
                    <p>
                        For questions about rewards or commissions, contact:{' '}
                        <a href="mailto:saitharunusirikapalli@gmail.com" className="text-purple-400 hover:text-purple-300">
                            saitharunusirikapalli@gmail.com
                        </a>
                    </p>
                </section>
            </div>
        </div>
    );
};

export default RewardsPolicy;
