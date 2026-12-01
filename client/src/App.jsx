import { useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { FloatingChatWidget } from './components/ChatWidget';
import { HomePage } from './pages/HomePage';
import { ShopPage } from './pages/ShopPage';
import { OrdersPage } from './pages/OrdersPage';
import { SupportPortalPage } from './pages/SupportPortalPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { LoginPage } from './pages/LoginPage';
import Web3BentoDemo from '@/components/ui/demo';
import AIComposerDemo from '@/components/ui/ai-composer-demo';

export default function App() {
  const [externalPrompt, setExternalPrompt] = useState('');

  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-slate-50">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage onAskProductAI={setExternalPrompt} />} />
              <Route path="/shop" element={<ShopPage onAskProductAI={setExternalPrompt} />} />
              <Route path="/orders" element={<OrdersPage onAskOrderAI={setExternalPrompt} />} />
              <Route path="/support" element={<SupportPortalPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/web3-bento" element={<Web3BentoDemo />} />
              <Route path="/ai-composer" element={<AIComposerDemo />} />
            </Routes>
          </main>
          <FloatingChatWidget
            externalPrompt={externalPrompt}
            onClearExternalPrompt={() => setExternalPrompt('')}
          />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
