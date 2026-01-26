import React from 'react';

const AboutUs: React.FC = () => {
    return (
        <div className="max-w-4xl mx-auto py-12 px-6">
            <h1 className="text-4xl font-bold text-white mb-8">About DealDrop</h1>

            <div className="space-y-8 text-gray-300">
                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">What is DealDrop?</h2>
                    <p className="mb-4">
                        DealDrop is a community-driven deals platform where users discover and share shopping deals from popular e-commerce platforms such as Amazon, Flipkart, Myntra, and AJIO.
                    </p>
                    <p>
                        Users can submit product links, and DealDrop automatically fetches relevant product details like product name, price, and store to present the deal in a clean and user-friendly format.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">Our Mission</h2>
                    <p>
                        Our mission is to help shoppers discover the best deals and save money on their online purchases. By creating a community-driven platform, we empower users to share great finds and benefit from each other's discoveries.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">How We Operate</h2>
                    <p className="mb-4">
                        Some links on DealDrop are affiliate links. This means that if a purchase is made through these links, DealDrop may earn a commission at no additional cost to the buyer.
                    </p>
                    <p>
                        A portion of the commission earned is shared with the user who submitted the deal, creating a win-win situation for both the community and the platform.
                    </p>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">Our Values</h2>
                    <div className="grid md:grid-cols-2 gap-6">
                        <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                            <h3 className="text-xl font-bold text-white mb-2">Transparency</h3>
                            <p>
                                We believe in being completely transparent about our affiliate relationships and how we earn revenue.
                            </p>
                        </div>
                        <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                            <h3 className="text-xl font-bold text-white mb-2">Community First</h3>
                            <p>
                                Our platform is built by and for the community. We share our success with the users who contribute.
                            </p>
                        </div>
                        <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                            <h3 className="text-xl font-bold text-white mb-2">Quality</h3>
                            <p>
                                We strive to maintain high-quality deals and a user-friendly experience for all our members.
                            </p>
                        </div>
                        <div className="bg-white/5 border border-white/10 rounded-xl p-6">
                            <h3 className="text-xl font-bold text-white mb-2">Trust</h3>
                            <p>
                                We do not make false claims about prices or partnerships. We present deals as they are.
                            </p>
                        </div>
                    </div>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">Important Disclaimers</h2>
                    <ul className="list-disc list-inside space-y-2">
                        <li>DealDrop does not sell products directly</li>
                        <li>We are not official partners with any e-commerce platform</li>
                        <li>We do not guarantee "best prices" or specific savings amounts</li>
                        <li>Product prices and availability are controlled by the respective platforms</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-2xl font-bold text-white mb-4">Get in Touch</h2>
                    <p>
                        Have questions or feedback? We'd love to hear from you. Contact us at:{' '}
                        <a href="mailto:saitharunusirikapalli@gmail.com" className="text-purple-400 hover:text-purple-300">
                            saitharunusirikapalli@gmail.com
                        </a>
                    </p>
                </section>
            </div>
        </div>
    );
};

export default AboutUs;
