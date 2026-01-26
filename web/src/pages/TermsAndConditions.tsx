import React from 'react';

const TermsAndConditions: React.FC = () => {
    return (
        <div className="max-w-4xl mx-auto py-12 px-6">
            <h1 className="text-4xl font-bold text-white mb-8">Terms & Conditions – DealDrop</h1>
            <p className="text-gray-400 mb-8">Last updated: January 26, 2026</p>

            <div className="space-y-8 text-gray-300">
                <p>
                    By accessing or using DealDrop, you agree to these Terms & Conditions. If you do not agree, do not use the platform.
                </p>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">1. Platform Overview</h2>
                    <p>
                        DealDrop is a community-driven deals platform where users submit shopping deals from supported third-party e-commerce platforms. DealDrop does not sell products directly.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">2. User Accounts</h2>
                    <ul className="list-disc list-inside space-y-2">
                        <li>Users must sign in using Google Sign-In.</li>
                        <li>Users are responsible for maintaining the accuracy of their account information.</li>
                        <li>One user may maintain only one account.</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">3. User-Generated Content</h2>
                    <ul className="list-disc list-inside space-y-2">
                        <li>Users may submit deals by sharing product links.</li>
                        <li>Users are solely responsible for the accuracy, legality, and authenticity of submitted deals.</li>
                        <li>DealDrop does not guarantee the validity, price, availability, or quality of any deal.</li>
                        <li>DealDrop reserves the right to remove any content without notice.</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">4. Affiliate Links & Commissions</h2>
                    <ul className="list-disc list-inside space-y-2">
                        <li>Some links on DealDrop are affiliate links.</li>
                        <li>If a purchase is made through these links, DealDrop may earn a commission from affiliate networks.</li>
                        <li>DealDrop does not control affiliate tracking, approval, or payout decisions.</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">5. Rewards & Commission Sharing</h2>
                    <p className="mb-4">A portion of affiliate commission may be shared with users who submit deals.</p>
                    <p className="mb-4">Commission sharing is subject to:</p>
                    <ul className="list-disc list-inside space-y-2 mb-4">
                        <li>Affiliate network approval</li>
                        <li>Order confirmation</li>
                        <li>No cancellation, return, or refund</li>
                    </ul>
                    <p className="mb-4">DealDrop does not guarantee rewards for any transaction.</p>
                    <p>DealDrop may withhold or reverse rewards if affiliate commissions are reversed or invalidated.</p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">6. Prohibited Activities</h2>
                    <p className="mb-4">Users must not:</p>
                    <ul className="list-disc list-inside space-y-2 mb-4">
                        <li>Post misleading, fake, or expired deals</li>
                        <li>Abuse affiliate systems</li>
                        <li>Scrape or misuse platform data</li>
                        <li>Violate intellectual property rights</li>
                        <li>Attempt to manipulate commissions</li>
                    </ul>
                    <p>Violations may result in suspension or permanent ban.</p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">7. Intellectual Property</h2>
                    <ul className="list-disc list-inside space-y-2">
                        <li>DealDrop branding, design, and platform code are owned by DealDrop.</li>
                        <li>Product names, logos, and trademarks belong to their respective owners.</li>
                        <li>DealDrop claims no ownership over third-party trademarks.</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">8. Disclaimer of Warranties</h2>
                    <p className="mb-4">DealDrop is provided "as is" and "as available".</p>
                    <p className="mb-4">We make no warranties regarding:</p>
                    <ul className="list-disc list-inside space-y-2 mb-4">
                        <li>Deal accuracy</li>
                        <li>Price correctness</li>
                        <li>Availability</li>
                        <li>Earnings or commissions</li>
                    </ul>
                    <p>Use the platform at your own risk.</p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">9. Limitation of Liability</h2>
                    <p className="mb-4">DealDrop shall not be liable for:</p>
                    <ul className="list-disc list-inside space-y-2 mb-4">
                        <li>Financial loss</li>
                        <li>Missed deals</li>
                        <li>Commission loss</li>
                        <li>Third-party actions</li>
                    </ul>
                    <p>Maximum liability, if any, shall not exceed the amount earned by the user on the platform.</p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">10. Termination</h2>
                    <p>
                        DealDrop may suspend or terminate user access at any time for violation of these terms or affiliate network policies.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">11. Changes to Terms</h2>
                    <p>
                        We reserve the right to modify these Terms at any time. Continued use implies acceptance.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">12. Governing Law</h2>
                    <p>These Terms shall be governed by the laws of India.</p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">13. Contact</h2>
                    <p>
                        For queries, contact:{' '}
                        <a href="mailto:saitharunusirikapalli@gmail.com" className="text-purple-400 hover:text-purple-300">
                            saitharunusirikapalli@gmail.com
                        </a>
                    </p>
                </section>
            </div>
        </div>
    );
};

export default TermsAndConditions;
