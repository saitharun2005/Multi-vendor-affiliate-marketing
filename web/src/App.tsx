import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import AppLayout from './layouts/AppLayout';
import Home from './pages/Home';
import PostDeal from './pages/PostDeal';
import VerifiedDeals from './pages/VerifiedDeals';
import PlatformDeals from './pages/PlatformDeals';
import Profile from './pages/Profile';
import MyDeals from './pages/MyDeals';
import EditDeal from './pages/EditDeal';
import Login from './pages/Login';
import Signup from './pages/Signup';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsAndConditions from './pages/TermsAndConditions';
import AffiliateDisclosure from './pages/AffiliateDisclosure';
import RewardsPolicy from './pages/RewardsPolicy';
import HowItWorks from './pages/HowItWorks';
import AboutUs from './pages/AboutUs';
import Contact from './pages/Contact';
import Channels from './pages/Channels';
import ChannelDeals from './pages/ChannelDeals';
import NotificationsPage from './pages/NotificationsPage';
import { ProductPage } from './pages/ProductPage';
import { Watchlist } from './pages/Watchlist';
import DealDetailPage from './pages/DealDetailPage';

const AIAssistant = lazy(() => import('./pages/AIAssistant'));

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Suspense fallback={<div className="min-h-screen grid place-items-center text-gray-500">Loading...</div>}>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/signup" element={<Signup />} />
                        <Route element={<AppLayout />}>
                            <Route path="/" element={<Home />} />
                            <Route path="/post" element={<PostDeal />} />
                            <Route path="/deals" element={<VerifiedDeals />} />
                            <Route path="/deals/:platform" element={<PlatformDeals />} />
                            <Route path="/profile" element={<Profile />} />
                            <Route path="/my-deals" element={<MyDeals />} />
                            <Route path="/edit/:id" element={<EditDeal />} />
                            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                            <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
                            <Route path="/affiliate-disclosure" element={<AffiliateDisclosure />} />
                            <Route path="/rewards-policy" element={<RewardsPolicy />} />
                            <Route path="/how-it-works" element={<HowItWorks />} />
                            <Route path="/about" element={<AboutUs />} />
                            <Route path="/contact" element={<Contact />} />
                            <Route path="/channels" element={<Channels />} />
                            <Route path="/channels/:channelId" element={<ChannelDeals />} />
                            <Route path="/notifications" element={<NotificationsPage />} />
                            <Route path="/products/:productId" element={<ProductPage />} />
                            <Route path="/deal/:dealId" element={<DealDetailPage />} />
                            <Route path="/watchlist" element={<Watchlist />} />
                            <Route path="/ai-assistant" element={<AIAssistant />} />
                        </Route>
                    </Routes>
                </Suspense>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
