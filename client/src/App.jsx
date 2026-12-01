import { useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { FloatingChatWidget } from './components/ChatWidget';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { OrdersPage } from './pages/OrdersPage';
import { OrderDetailsPage } from './pages/OrderDetailsPage';
import { WishlistPage } from './pages/WishlistPage';
import { ChatPage } from './pages/ChatPage';
import { ProfilePage } from './pages/ProfilePage';
import { SupportPortalPage } from './pages/SupportPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { LoginPage } from './pages/LoginPage';
import { ComparePage } from './pages/ComparePage';
import Web3BentoDemo from '@/components/ui/demo';
import AIComposerDemo from '@/components/ui/ai-composer-demo';

function AppLayout() {
  const [externalPrompt, setExternalPrompt] = useState('');
  const location = useLocation();
  const isStandaloneAuthPage = location.pathname === '/login';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {!isStandaloneAuthPage && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage onAskProductAI={setExternalPrompt} />} />
          <Route path="/dashboard" element={<HomePage onAskProductAI={setExternalPrompt} />} />
          <Route path="/products" element={<ShopPage onAskProductAI={setExternalPrompt} />} />
          <Route path="/products/:productId" element={<ProductDetailsPage />} />
          <Route path="/shop" element={<ShopPage onAskProductAI={setExternalPrompt} />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/compare/:productId" element={<ComparePage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/orders" element={<OrdersPage onAskOrderAI={setExternalPrompt} />} />
          <Route path="/orders/:orderId" element={<OrderDetailsPage />} />
          <Route path="/customer-dashboard" element={<OrdersPage onAskOrderAI={setExternalPrompt} />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/tickets" element={<SupportPortalPage />} />
          <Route path="/support" element={<SupportPortalPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/agent-dashboard" element={<AdminDashboardPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin-dashboard" element={<AdminDashboardPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/web3-bento" element={<Web3BentoDemo />} />
          <Route path="/ai-composer" element={<AIComposerDemo />} />
        </Routes>
      </main>
      {!isStandaloneAuthPage && (
        <FloatingChatWidget
          externalPrompt={externalPrompt}
          onClearExternalPrompt={() => setExternalPrompt('')}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <BrowserRouter>
          <AppLayout />
        </BrowserRouter>
      </StoreProvider>
    </AuthProvider>
  );
}
