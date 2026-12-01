import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, UserCheck, Bot } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { label: 'Aarav Sharma', role: 'Customer (3 orders)', email: 'aarav@customer.com' },
  { label: 'Priya Nair', role: 'Customer (Failed Payment)', email: 'priya@customer.com' },
  { label: 'Rohan Verma', role: 'Support Agent', email: 'agent@supportx.ai' },
  { label: 'Meera Kapoor', role: 'Business Admin', email: 'admin@supportx.ai' },
];

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({
    full_name: '',
    email: 'aarav@customer.com',
    password: 'SupportX@123',
    phone: '',
    address: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = isRegister
        ? await register(form)
        : await login(form.email, form.password);
      if (['support_agent', 'sales_rep', 'admin'].includes(user.role)) {
        navigate('/admin');
      } else {
        navigate('/orders');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function quickLogin(email) {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, 'SupportX@123');
      if (['support_agent', 'sales_rep', 'admin'].includes(user.role)) {
        navigate('/admin');
      } else {
        navigate('/orders');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-8 items-start">
      {/* Auth Form */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {isRegister ? 'Create SupportX Account' : 'Sign in to SupportX AI'}
            </h1>
            <p className="text-xs text-slate-500">JWT-secured customer & staff authentication</p>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                placeholder="e.g. Kavya Menon"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          {isRegister && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  placeholder="+91-9876543210"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  placeholder="City, State, PIN"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition disabled:opacity-50"
          >
            {submitting ? 'Please wait...' : isRegister ? 'Register Account' : 'Sign In'}
          </button>
        </form>

        <div className="text-center text-xs text-slate-600">
          {isRegister ? 'Already have an account?' : 'New customer?'}{' '}
          <button
            type="button"
            onClick={() => setIsRegister((v) => !v)}
            className="font-semibold text-indigo-600 hover:underline"
          >
            {isRegister ? 'Sign in here' : 'Create an account'}
          </button>
        </div>
      </div>

      {/* 1-Click Demo Accounts */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-indigo-400" />
          <h2 className="text-lg font-bold">Instant Role-Based Demo Access</h2>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Click any seeded account below to test ownership-verified order tracking, AI actions,
          escalations, and the Human Agent / Admin Approval Console (password: <code>SupportX@123</code>).
        </p>
        <div className="space-y-2.5">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              onClick={() => quickLogin(acc.email)}
              disabled={submitting}
              className="w-full text-left p-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 flex items-center justify-between transition"
            >
              <div>
                <p className="text-sm font-semibold">{acc.label}</p>
                <p className="text-xs text-slate-300">{acc.email}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/30 text-indigo-200">
                <UserCheck className="w-3.5 h-3.5" />
                {acc.role}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
