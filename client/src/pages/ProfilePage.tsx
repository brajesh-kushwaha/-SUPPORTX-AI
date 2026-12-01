import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, LogOut, Mail, ShieldCheck, ShoppingBag, User, Clock, Sliders, CheckCircle2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useStore } from '@/context/StoreContext';

const SETTINGS_KEY = 'supportx_settings_v1';

interface UserSettings {
  emailAlerts: boolean;
  priceDropAlerts: boolean;
  smartAiTips: boolean;
  currency: 'INR' | 'USD';
}

const DEFAULT_SETTINGS: UserSettings = {
  emailAlerts: true,
  priceDropAlerts: true,
  smartAiTips: true,
  currency: 'INR',
};

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { wishlist, recentlyViewed } = useStore();
  const [settings, setSettings] = useState<UserSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  function toggleSetting(key: 'emailAlerts' | 'priceDropAlerts' | 'smartAiTips') {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <User className="w-12 h-12 mx-auto text-[#0891B2]" />
        <h1 className="text-2xl font-bold text-[#101D3A]">Sign in to view your Profile &amp; Settings</h1>
        <p className="text-sm text-slate-600">
          Access your account role, saved wishlist, recently viewed products, and notification preferences.
        </p>
        <Link
          to="/login"
          style={{ backgroundImage: 'linear-gradient(90deg, #8B2CF5 0%, #4775FF 50%, #06D6E8 100%)' }}
          className="inline-block px-5 py-2.5 rounded-xl text-white text-sm font-semibold shadow-md shadow-cyan-500/20 hover:brightness-110 transition"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-white/95 rounded-3xl border border-cyan-200/80 p-6 sm:p-8 shadow-[0_10px_30px_rgba(6,214,232,0.08)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white flex items-center justify-center text-2xl font-extrabold shadow-md shadow-cyan-500/20">
            {user.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#101D3A]">{user.full_name}</h1>
            <p className="text-sm text-slate-600 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-[#0891B2]" />
              <span>{user.email}</span>
            </p>
            <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-[#DDFBFF] border border-cyan-200 text-[#101D3A] text-xs font-semibold capitalize">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0891B2]" />
              {user.role.replace('_', ' ')} {user.isSimulated ? '(Demo Session)' : ''}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-cyan-200 text-[#101D3A] text-sm font-semibold hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Link
          to="/wishlist"
          className="bg-white/95 rounded-2xl border border-cyan-200/80 p-5 hover:border-cyan-400 shadow-[0_6px_20px_rgba(6,214,232,0.06)] transition space-y-1"
        >
          <Heart className="w-6 h-6 text-rose-500" />
          <p className="text-2xl font-extrabold text-[#101D3A]">{wishlist.length}</p>
          <p className="text-xs font-semibold text-slate-600">Wishlist Items</p>
        </Link>

        <Link
          to="/orders"
          className="bg-white/95 rounded-2xl border border-cyan-200/80 p-5 hover:border-cyan-400 shadow-[0_6px_20px_rgba(6,214,232,0.06)] transition space-y-1"
        >
          <ShoppingBag className="w-6 h-6 text-[#0891B2]" />
          <p className="text-2xl font-extrabold text-[#101D3A]">Orders</p>
          <p className="text-xs font-semibold text-slate-600">View Order History &amp; Tracking</p>
        </Link>

        <Link
          to="/products"
          className="bg-white/95 rounded-2xl border border-cyan-200/80 p-5 hover:border-cyan-400 shadow-[0_6px_20px_rgba(6,214,232,0.06)] transition space-y-1"
        >
          <Clock className="w-6 h-6 text-[#4775FF]" />
          <p className="text-2xl font-extrabold text-[#101D3A]">{recentlyViewed.length}</p>
          <p className="text-xs font-semibold text-slate-600">Recently Viewed Products</p>
        </Link>
      </div>

      {/* Settings & Preferences Card */}
      <div className="bg-white/95 rounded-3xl border border-cyan-200/80 p-6 sm:p-8 shadow-[0_10px_30px_rgba(6,214,232,0.08)] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#DDFBFF] border border-cyan-200 text-[#0891B2] flex items-center justify-center">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#101D3A]">Platform Settings &amp; Preferences</h2>
              <p className="text-xs text-slate-500">Manage AI shopping alerts, notifications, and display options.</p>
            </div>
          </div>

          {savedToast && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" /> Preferences saved
            </span>
          )}
        </div>

        <div className="divide-y divide-cyan-100">
          {[
            {
              key: 'emailAlerts' as const,
              title: 'Order & Support Ticket Notifications',
              desc: 'Receive updates for order shipping milestones and support replies.',
            },
            {
              key: 'priceDropAlerts' as const,
              title: 'Wishlist Price-Drop Alerts',
              desc: 'Highlight verified marketplace price reductions across saved products.',
            },
            {
              key: 'smartAiTips' as const,
              title: 'Smart AI Shopping Assistant Recommendations',
              desc: 'Show contextual product alternatives and comparison tips in chat.',
            },
          ].map((item) => {
            const active = settings[item.key];
            return (
              <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#101D3A]">{item.title}</p>
                  <p className="text-xs text-slate-500">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={active}
                  onClick={() => toggleSetting(item.key)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
                    active ? 'bg-[#06D6E8]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
                      active ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
