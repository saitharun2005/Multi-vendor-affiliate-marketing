
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './layouts/AppLayout';
import Home from './pages/Home';
import PostDeal from './pages/PostDeal';
import VerifiedDeals from './pages/VerifiedDeals';
import PlatformDeals from './pages/PlatformDeals';
import Profile from './pages/Profile';
import EditDeal from './pages/EditDeal';

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<AppLayout />}>
                    <Route path="/" element={<Home />} />
                    <Route path="/post" element={<PostDeal />} />
                    <Route path="/deals" element={<VerifiedDeals />} />
                    <Route path="/deals/:platform" element={<PlatformDeals />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/edit/:id" element={<EditDeal />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
