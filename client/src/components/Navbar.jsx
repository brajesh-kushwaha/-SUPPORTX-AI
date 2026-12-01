import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Bot,
  ShoppingBag,
  Package,
  LifeBuoy,
  ShieldCheck,
  LogOut,
  LogIn,
  Menu,
  X,
  Scale,
  Heart,
  MessageSquare,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const { wishlist } = useStore();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: 'Dashboard', icon: Bot },
    { to: '/products', label: 'Products', icon: ShoppingBag },
    { to: '/compare', label: 'Price Compare', icon: Scale },
    { to: '/wishlist', label: `Wishlist${wishlist.length ? ` (${wishlist.length})` : ''}`, icon: Heart },
    { to: '/orders', label: 'Orders', icon: Package },
    { to: '/chat', label: 'AI Chat', icon: MessageSquare },
    { to: '/tickets', label: 'Tickets', icon: LifeBuoy },
    { to: '/analytics', label: 'Analytics', icon: ShieldCheck },
    { to: '/profile', label: 'Settings & Profile', icon: User },
  ];

  const isActive = (path) =>
    location.pathname === path ||
    (path === '/' && location.pathname === '/dashboard') ||
    (path === '/products' && (location.pathname.startsWith('/products/') || location.pathname === '/shop')) ||
    (path === '/compare' && location.pathname.startsWith('/compare/')) ||
    (path === '/orders' && (location.pathname.startsWith('/orders/') || location.pathname === '/customer-dashboard')) ||
    (path === '/tickets' && location.pathname === '/support') ||
    (path === '/analytics' &&
      (location.pathname === '/admin' ||
        location.pathname === '/agent-dashboard' ||
        location.pathname === '/admin-dashboard'));

  return (
    <>
      {/* Desktop Light White + Cyan Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 z-40 bg-white/90 backdrop-blur-xl text-[#101D3A] border-r border-cyan-200/80 shadow-[4px_0_24px_rgba(6,214,232,0.08)]">
        <div className="px-5 py-5 border-b border-cyan-100">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] flex items-center justify-center text-white shadow-md shadow-cyan-500/20 shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="font-extrabold text-base tracking-tight text-[#101D3A] block leading-none">
                SUPPORTX <span className="text-[#06B6D4]">AI</span>
              </span>
              <p className="text-[10px] text-slate-500 mt-1 truncate">
                Support Smarter. Respond Faster.
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = isActive(to);
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-gradient-to-r from-[#DDFBFF] to-[#E5F0FF] text-[#101D3A] border border-cyan-300 shadow-xs font-semibold'
                    : 'text-[#101D3A]/80 hover:text-[#101D3A] hover:bg-[#E5F0FF]/65'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#0891B2]' : 'text-slate-500'}`} />
                <span className="truncate">{label}</span>
                {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#06D6E8]" />}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-cyan-100 bg-[#F8FAFF]/90">
          {user ? (
            <div className="space-y-3">
              <Link to="/profile" className="flex items-center gap-2.5 hover:opacity-85 transition">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {user.full_name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#101D3A] truncate">{user.full_name}</p>
                  <p className="text-[11px] text-[#0891B2] capitalize truncate font-medium">
                    {user.role.replaceAll('_', ' ')}
                  </p>
                </div>
              </Link>
              <button
                onClick={logout}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-rose-50 border border-cyan-200 hover:border-rose-200 text-xs font-semibold text-[#101D3A] hover:text-rose-700 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              style={{ backgroundImage: 'linear-gradient(90deg, #8B2CF5 0%, #4775FF 50%, #06D6E8 100%)' }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-md shadow-cyan-500/20 hover:brightness-110 transition"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile & Tablet Light Header */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/90 backdrop-blur-xl text-[#101D3A] border-b border-cyan-200/80 shadow-xs">
        <div className="px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] flex items-center justify-center text-white">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-[#101D3A]">
                SUPPORTX <span className="text-[#06B6D4]">AI</span>
              </span>
              <p className="text-[10px] text-slate-500 -mt-0.5 hidden sm:block">
                Support Smarter. Respond Faster.
              </p>
            </div>
          </Link>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-xl text-[#101D3A] hover:bg-[#E5F0FF] transition"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-cyan-100 bg-white px-4 py-3 space-y-1">
            {navItems.map(({ to, label, icon: Icon }) => {
              const active = isActive(to);
              return (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? 'bg-gradient-to-r from-[#DDFBFF] to-[#E5F0FF] text-[#101D3A] border border-cyan-300 font-semibold'
                      : 'text-[#101D3A]/80 hover:bg-[#E5F0FF]/65'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#0891B2]' : 'text-slate-500'}`} />
                  {label}
                </Link>
              );
            })}
            <div className="pt-2 border-t border-cyan-100">
              {user ? (
                <button
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 transition"
                >
                  <LogOut className="w-4 h-4" /> Sign Out ({user.full_name})
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  style={{ backgroundImage: 'linear-gradient(90deg, #8B2CF5 0%, #4775FF 50%, #06D6E8 100%)' }}
                  className="block text-center px-3 py-2.5 rounded-xl text-white text-sm font-semibold"
                >
                  Sign In / Demo Accounts
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
