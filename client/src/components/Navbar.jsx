import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bot, ShoppingBag, Package, LifeBuoy, ShieldCheck, LogOut, LogIn, Menu, X, Scale, Heart, MessageSquare, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const { wishlist } = useStore();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: 'Home', icon: Bot },
    { to: '/products', label: 'Products', icon: ShoppingBag },
    { to: '/compare', label: 'Compare', icon: Scale },
    { to: '/wishlist', label: `Wishlist${wishlist.length ? ` (${wishlist.length})` : ''}`, icon: Heart },
    { to: '/orders', label: 'Orders', icon: Package },
    { to: '/chat', label: 'AI Chat', icon: MessageSquare },
    { to: '/tickets', label: 'Tickets', icon: LifeBuoy },
    { to: '/admin', label: 'Admin', icon: ShieldCheck },
  ];

  const isActive = (path) =>
    location.pathname === path ||
    (path === '/products' && (location.pathname.startsWith('/products/') || location.pathname === '/shop')) ||
    (path === '/compare' && location.pathname.startsWith('/compare/')) ||
    (path === '/orders' && location.pathname.startsWith('/orders/')) ||
    (path === '/tickets' && location.pathname === '/support');

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <span className="font-extrabold text-lg tracking-tight text-slate-900">
              SupportX <span className="text-indigo-600">AI</span>
            </span>
            <p className="text-[10px] text-slate-500 -mt-1 hidden sm:block">
              Support Smarter. Shop Smarter. Respond Faster.
            </p>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs xl:text-sm font-medium transition whitespace-nowrap ${
                isActive(to)
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <Link to="/profile" className="text-right hover:opacity-80 transition">
                <p className="text-xs font-semibold text-slate-900 flex items-center justify-end gap-1">
                  <User className="w-3.5 h-3.5 text-indigo-600" />
                  {user.full_name}
                </p>
                <p className="text-[11px] text-indigo-600 capitalize">
                  {user.role.replaceAll('_', ' ')}
                </p>
              </Link>
              <button
                onClick={logout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-sm font-semibold transition"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </Link>
          )}
        </div>

        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium ${
                isActive(to) ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
          <div className="pt-2 border-t border-slate-100">
            {user ? (
              <button
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-rose-600"
              >
                <LogOut className="w-4 h-4" /> Sign out ({user.full_name})
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="block text-center px-3 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold"
              >
                Sign In / Demo Accounts
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
