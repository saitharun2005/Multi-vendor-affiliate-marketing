import React from 'react';

const PrivacyPolicy: React.FC = () => {
    return (
        <div className="max-w-4xl mx-auto py-12 px-6">
            <h1 className="text-4xl font-bold text-white mb-8">Privacy Policy – DealDrop</h1>
            <p className="text-gray-400 mb-8">Last updated: January 26, 2026</p>

            <div className="space-y-8 text-gray-300">
                <p>
                    DealDrop ("we", "our", "us") operates the DealDrop website and related services. This Privacy Policy explains how we collect, use, disclose, and safeguard user information when you use our platform.
                </p>
                <p>
                    By accessing or using DealDrop, you agree to the terms of this Privacy Policy.
                </p>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">1. Information We Collect</h2>

                    <h3 className="text-xl font-semibold text-white mb-3">a. Personal Information</h3>
                    <p className="mb-4">When you sign in using Google Sign-In, we may collect:</p>
                    <ul className="list-disc list-inside space-y-2 mb-4">
                        <li>Name</li>
                        <li>Email address</li>
                        <li>Profile image (if provided by Google)</li>
                    </ul>
                    <p className="mb-4">We do not collect or store user passwords.</p>

                    <h3 className="text-xl font-semibold text-white mb-3">b. Non-Personal Information</h3>
                    <p className="mb-4">We may automatically collect:</p>
                    <ul className="list-disc list-inside space-y-2">
                        <li>Browser type and device information</li>
                        <li>IP address</li>
                        <li>Usage data (pages visited, interactions)</li>
                        <li>Cookies and similar tracking technologies</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">2. How We Use Your Information</h2>
                    <p className="mb-4">We use collected information to:</p>
                    <ul className="list-disc list-inside space-y-2">
                        <li>Authenticate users and manage accounts</li>
                        <li>Display user-submitted deals</li>
                        <li>Track affiliate referrals and commissions</li>
                        <li>Share rewards with eligible users</li>
                        <li>Improve platform functionality and user experience</li>
                        <li>Prevent fraud and misuse</li>
                        <li>Communicate important updates</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">3. Affiliate Tracking & Third-Party Services</h2>
                    <p className="mb-4">
                        DealDrop participates in affiliate marketing programs. When users click on certain links, affiliate tracking technologies (such as cookies or redirect links) may be used to track purchases.
                    </p>
                    <p className="mb-4">Third-party services we may use include:</p>
                    <ul className="list-disc list-inside space-y-2 mb-4">
                        <li>Affiliate networks (e.g., Cuelinks and partner networks)</li>
                        <li>Analytics services (e.g., Google Analytics)</li>
                        <li>Authentication services (Google Sign-In)</li>
                    </ul>
                    <p>
                        These third parties operate under their own privacy policies, and DealDrop is not responsible for their practices.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">4. Cookies</h2>
                    <p className="mb-4">DealDrop uses cookies and similar technologies to:</p>
                    <ul className="list-disc list-inside space-y-2 mb-4">
                        <li>Analyze traffic and usage</li>
                        <li>Track affiliate referrals</li>
                        <li>Improve user experience</li>
                    </ul>
                    <p>
                        Users may disable cookies through their browser settings, but some features may not function correctly.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">5. Data Sharing & Disclosure</h2>
                    <p className="mb-4">We do not sell personal data.</p>
                    <p className="mb-4">We may share information:</p>
                    <ul className="list-disc list-inside space-y-2">
                        <li>With affiliate networks for tracking commissions</li>
                        <li>With service providers for platform operation</li>
                        <li>To comply with legal obligations</li>
                        <li>To protect our rights, users, or platform integrity</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">6. User-Generated Content</h2>
                    <p>
                        Deals posted on DealDrop are user-generated. Any information you voluntarily submit may be publicly visible. Users are responsible for the content they submit.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">7. Data Retention</h2>
                    <p className="mb-4">We retain user information only as long as necessary to:</p>
                    <ul className="list-disc list-inside space-y-2">
                        <li>Provide services</li>
                        <li>Comply with legal requirements</li>
                        <li>Resolve disputes</li>
                        <li>Enforce agreements</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">8. Children's Privacy</h2>
                    <p>
                        DealDrop is not intended for users under the age of 13. We do not knowingly collect personal data from children.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">9. Your Rights</h2>
                    <p className="mb-4">Depending on your jurisdiction, you may have the right to:</p>
                    <ul className="list-disc list-inside space-y-2 mb-4">
                        <li>Access your data</li>
                        <li>Request correction or deletion</li>
                        <li>Withdraw consent</li>
                    </ul>
                    <p>Requests can be sent to our contact email.</p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">10. Changes to This Policy</h2>
                    <p>
                        We may update this Privacy Policy at any time. Changes will be posted on this page with an updated date.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">11. Contact Us</h2>
                    <p>
                        For questions or concerns regarding this Privacy Policy, contact us at:{' '}
                        <a href="mailto:saitharunusirikapalli@gmail.com" className="text-purple-400 hover:text-purple-300">
                            saitharunusirikapalli@gmail.com
                        </a>
                    </p>
                </section>
            </div>
        </div>
    );
};

export default PrivacyPolicy;
