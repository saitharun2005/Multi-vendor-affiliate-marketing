
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import AppLayout from './layouts/AppLayout';
import Home from './pages/Home';
import PostDeal from './pages/PostDeal';
import VerifiedDeals from './pages/VerifiedDeals';
import PlatformDeals from './pages/PlatformDeals';
import Profile from './pages/Profile';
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

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route element={<AppLayout />}>
                        <Route path="/" element={<Home />} />
                        <Route path="/post" element={<PostDeal />} />
                        <Route path="/deals" element={<VerifiedDeals />} />
                        <Route path="/deals/:platform" element={<PlatformDeals />} />
                        <Route path="/profile" element={<Profile />} />
                        <Route path="/edit/:id" element={<EditDeal />} />
                        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                        <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
                        <Route path="/affiliate-disclosure" element={<AffiliateDisclosure />} />
                        <Route path="/rewards-policy" element={<RewardsPolicy />} />
                        <Route path="/how-it-works" element={<HowItWorks />} />
                        <Route path="/about" element={<AboutUs />} />
                        <Route path="/contact" element={<Contact />} />
                    </Route>
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
