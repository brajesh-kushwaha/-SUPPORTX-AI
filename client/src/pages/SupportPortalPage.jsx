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
        <h1 className="text-2xl font-bold text-[#101D3A]">SupportX AI & Help Center</h1>
        <p className="text-sm text-slate-500">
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
          <div className="bg-white rounded-2xl border border-cyan-200/80 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-[#101D3A] inline-flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-[#101D3A]" /> My Support Tickets
              </h2>
              {user && (
                <button
                  onClick={() => setShowNewTicket((v) => !v)}
                  className="px-3 py-1.5 rounded-xl bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> New Ticket
                </button>
              )}
            </div>

            {msg && <p className="text-xs text-[#101D3A] bg-[#F8FAFF] p-2 rounded-lg">{msg}</p>}

            {!user ? (
              <p className="text-xs text-slate-500">
                <Link to="/login" className="text-[#101D3A] font-semibold hover:underline">
                  Sign in
                </Link>{' '}
                to view or create support tickets.
              </p>
            ) : (
              <>
                {showNewTicket && (
                  <form onSubmit={handleCreateTicket} className="space-y-2.5 p-3 rounded-xl bg-[#F8FAFF] border border-cyan-200/80">
                    <input
                      type="text"
                      required
                      placeholder="Subject"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-cyan-200/80 text-xs bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Order Number (optional, e.g. SX-2026-1001)"
                      value={form.orderNumber}
                      onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-cyan-200/80 text-xs bg-white"
                    />
                    <textarea
                      required
                      rows={3}
                      placeholder="Describe your issue..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-cyan-200/80 text-xs bg-white"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1 text-xs text-slate-500 cursor-pointer">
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
                        className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-xs font-semibold"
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
                      <div key={t.id} className="p-3 rounded-xl border border-cyan-100 bg-[#F8FAFF] space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#101D3A]">{t.ticket_number}</span>
                          <div className="flex gap-1.5">
                            <StatusBadge status={t.priority} />
                            <StatusBadge status={t.status} />
                          </div>
                        </div>
                        <p className="text-xs font-medium text-[#101D3A]">{t.subject}</p>
                        {t.ai_summary && <p className="text-[11px] text-slate-500">{t.ai_summary}</p>}
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-cyan-200/80 p-5 space-y-3">
            <h2 className="font-bold text-[#101D3A] inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#101D3A]" /> Official Store Policies
            </h2>
            <div className="space-y-3">
              {policies.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-[#F8FAFF] border border-cyan-100 space-y-1">
                  <p className="text-xs font-bold text-[#101D3A]">{p.title}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{p.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
