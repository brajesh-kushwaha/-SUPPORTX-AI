import { Link } from 'react-router-dom';
import { Heart, LogOut, Mail, ShieldCheck, ShoppingBag, User, Clock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useStore } from '@/context/StoreContext';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { wishlist, recentlyViewed } = useStore();

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <User className="w-12 h-12 mx-auto text-slate-400" />
        <h1 className="text-2xl font-bold text-slate-900">Sign in to view your Profile</h1>
        <p className="text-sm text-slate-600">
          Access your account role, saved wishlist, recently viewed products, and order history.
        </p>
        <Link
          to="/login"
          className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
        >
          Go to Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-2xl font-extrabold">
            {user.full_name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">{user.full_name}</h1>
            <p className="text-sm text-slate-500 flex items-center gap-1.5">
              <Mail className="w-4 h-4" />
              <span>{user.email}</span>
            </p>
            <span className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold capitalize">
              <ShieldCheck className="w-3.5 h-3.5" />
              {user.role.replace('_', ' ')} {user.isSimulated ? '(Demo Session)' : ''}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-rose-200 text-rose-700 text-sm font-semibold hover:bg-rose-50 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <Link
          to="/wishlist"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 transition space-y-1"
        >
          <Heart className="w-6 h-6 text-rose-600" />
          <p className="text-2xl font-extrabold text-slate-900">{wishlist.length}</p>
          <p className="text-xs font-semibold text-slate-500">Wishlist Items</p>
        </Link>

        <Link
          to="/orders"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 transition space-y-1"
        >
          <ShoppingBag className="w-6 h-6 text-indigo-600" />
          <p className="text-2xl font-extrabold text-slate-900">Orders</p>
          <p className="text-xs font-semibold text-slate-500">View Order History & Tracking</p>
        </Link>

        <Link
          to="/products"
          className="bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 transition space-y-1"
        >
          <Clock className="w-6 h-6 text-emerald-600" />
          <p className="text-2xl font-extrabold text-slate-900">{recentlyViewed.length}</p>
          <p className="text-xs font-semibold text-slate-500">Recently Viewed Products</p>
        </Link>
      </div>
    </div>
  );
}
