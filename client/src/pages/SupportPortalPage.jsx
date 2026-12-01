import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, Plus, Paperclip, BookOpen } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ChatInterface } from '../components/ChatWidget';
import { StatusBadge } from '../components/StatusBadge';

export function SupportPortalPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [showNewTicket, setShowNewTicket] = useState(false);
  const [form, setForm] = useState({ subject: '', description: '', orderNumber: '', priority: 'medium' });
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState('');

  async function loadData() {
    api.get('/faqs').then((r) => setPolicies(r.data.policies || [])).catch(() => {});
    if (user) {
      api.get('/tickets').then((r) => setTickets(r.data.tickets || [])).catch(() => {});
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handleCreateTicket(e) {
    e.preventDefault();
    setMsg('');
    const fd = new FormData();
    fd.append('subject', form.subject);
    fd.append('description', form.description);
    if (form.orderNumber) fd.append('orderNumber', form.orderNumber);
    fd.append('priority', form.priority);
    if (file) fd.append('attachment', file);

    await api.post('/tickets', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    setShowNewTicket(false);
    setForm({ subject: '', description: '', orderNumber: '', priority: 'medium' });
    setFile(null);
    setMsg('Support ticket submitted successfully.');
    loadData();
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">SupportX AI & Help Center</h1>
        <p className="text-sm text-slate-600">
          Chat with our 5-agent orchestrator, track support tickets, or review official policies.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Full AI Chat Workspace */}
        <div className="lg:col-span-7">
          <ChatInterface embedded />
        </div>

        {/* Right: Tickets & Policies */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 inline-flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-indigo-600" /> My Support Tickets
              </h2>
              {user && (
                <button
                  onClick={() => setShowNewTicket((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> New Ticket
                </button>
              )}
            </div>

            {msg && <p className="text-xs text-emerald-700 bg-emerald-50 p-2 rounded-lg">{msg}</p>}

            {!user ? (
              <p className="text-xs text-slate-600">
                <Link to="/login" className="text-indigo-600 font-semibold hover:underline">
                  Sign in
                </Link>{' '}
                to view or create support tickets.
              </p>
            ) : (
              <>
                {showNewTicket && (
                  <form onSubmit={handleCreateTicket} className="space-y-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <input
                      type="text"
                      required
                      placeholder="Subject"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Order Number (optional, e.g. SX-2026-1001)"
                      value={form.orderNumber}
                      onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                    <textarea
                      required
                      rows={3}
                      placeholder="Describe your issue..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1 text-xs text-slate-600 cursor-pointer">
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>{file ? file.name : 'Attach screenshot/invoice'}</span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => setFile(e.target.files?.[0] || null)}
                        />
                      </label>
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                      >
                        Submit Ticket
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-2.5 max-h-64 overflow-y-auto">
                  {tickets.length === 0 ? (
                    <p className="text-xs text-slate-500">No support tickets yet.</p>
                  ) : (
                    tickets.map((t) => (
                      <div key={t.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50/70 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-900">{t.ticket_number}</span>
                          <div className="flex gap-1.5">
                            <StatusBadge status={t.priority} />
                            <StatusBadge status={t.status} />
                          </div>
                        </div>
                        <p className="text-xs font-medium text-slate-800">{t.subject}</p>
                        {t.ai_summary && <p className="text-[11px] text-slate-500">{t.ai_summary}</p>}
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-bold text-slate-900 inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-600" /> Official Store Policies
            </h2>
            <div className="space-y-3">
              {policies.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                  <p className="text-xs font-bold text-slate-900">{p.title}</p>
                  <p className="text-xs text-slate-600 leading-relaxed">{p.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
