import React from 'react';

const AboutUs: React.FC = () => {
    return (
        <div className="max-w-3xl mx-auto py-8 px-4">
            <h1 className="text-3xl font-bold text-gray-900 mb-6 tracking-tighter">About DealDrop</h1>

            <div className="space-y-6 text-gray-600 text-sm leading-relaxed">
                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">What is DealDrop?</h2>
                    <p className="mb-2">
                        DealDrop is a community-driven deals platform where users discover and share shopping deals from popular e-commerce platforms such as Amazon, Flipkart, Myntra, and AJIO.
                    </p>
                    <p>
                        Users can submit product links, and DealDrop automatically fetches relevant product details like product name, price, and store to present the deal in a clean and user-friendly format.
                    </p>
                </section>

                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Our Mission</h2>
                    <p>
                        Our mission is to help shoppers discover the best deals and save money on their online purchases. By creating a community-driven platform, we empower users to share great finds and benefit from each other's discoveries.
                    </p>
                </section>

                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">How We Operate</h2>
                    <p className="mb-2">
                        Some links on DealDrop are affiliate links. This means that if a purchase is made through these links, DealDrop may earn a commission at no additional cost to the buyer.
                    </p>
                    <p>
                        A portion of the commission earned is shared with the user who submitted the deal, creating a win-win situation for both the community and the platform.
                    </p>
                </section>

                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Our Values</h2>
                    <div className="grid md:grid-cols-2 gap-4">
                        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4">
                            <h3 className="text-base font-bold text-gray-900 mb-1">Transparency</h3>
                            <p>
                                We believe in being completely transparent about our affiliate relationships and how we earn revenue.
                            </p>
                        </div>
                        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4">
                            <h3 className="text-base font-bold text-gray-900 mb-1">Community First</h3>
                            <p>
                                Our platform is built by and for the community. We share our success with the users who contribute.
                            </p>
                        </div>
                        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4">
                            <h3 className="text-base font-bold text-gray-900 mb-1">Quality</h3>
                            <p>
                                We strive to maintain high-quality deals and a user-friendly experience for all our members.
                            </p>
                        </div>
                        <div className="bg-gray-50 border border-gray-100 rounded-lg p-4">
                            <h3 className="text-base font-bold text-gray-900 mb-1">Trust</h3>
                            <p>
                                We do not make false claims about prices or partnerships. We present deals as they are.
                            </p>
                        </div>
                    </div>
                </section>

                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Important Disclaimers</h2>
                    <ul className="list-disc list-inside space-y-1 pl-2 marker:text-gray-400">
                        <li>DealDrop does not sell products directly</li>
                        <li>We are not official partners with any e-commerce platform</li>
                        <li>We do not guarantee "best prices" or specific savings amounts</li>
                        <li>Product prices and availability are controlled by the respective platforms</li>
                    </ul>
                </section>

                <section>
                    <h2 className="text-lg font-bold text-gray-900 mb-3 tracking-tight">Get in Touch</h2>
                    <p>
                        Have questions or feedback? We'd love to hear from you. Contact us at:{' '}
                        <a href="mailto:saitharunusirikapalli@gmail.com" className="text-blue-600 hover:text-blue-700 font-medium">
                            saitharunusirikapalli@gmail.com
                        </a>
                    </p>
                </section>
            </div>
        </div>
    );
};

export default AboutUs;
