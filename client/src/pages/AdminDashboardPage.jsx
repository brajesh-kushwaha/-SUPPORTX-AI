import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Activity,
  DollarSign,
  Package,
  Ticket,
  Send,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';

const PIE_COLORS = ['#06D6E8', '#4775FF', '#8B2CF5', '#101D3A', '#38BDF8'];

const SIMULATED_ADMIN_DATA = {
  analytics: {
    kpis: { escalatedTickets: 1, pendingApprovals: 1, totalRevenue: 12297, aiActionsExecuted: 18 },
    charts: {
      ticketsByStatus: [
        { name: 'escalated', value: 1 },
        { name: 'in_progress', value: 2 },
        { name: 'resolved', value: 5 },
      ],
      ticketsByCategory: [
        { name: 'payment_issue', value: 2 },
        { name: 'order_tracking', value: 4 },
        { name: 'return_request', value: 2 },
      ],
      ordersByStatus: [
        { name: 'shipped', value: 1 },
        { name: 'delivered', value: 1 },
        { name: 'confirmed', value: 1 },
        { name: 'placed', value: 1 },
      ],
      agentActivity: [
        { name: 'Customer Understanding', value: 8 },
        { name: 'Data Retrieval', value: 5 },
        { name: 'Sales Assistant', value: 3 },
        { name: 'Escalation Agent', value: 2 },
      ],
    },
  },
  tickets: [
    {
      id: 'sim-tkt-1',
      ticket_number: 'TKT-2026-5001',
      subject: 'Payment failed but amount debited for SX-2026-1004',
      description: 'Customer reports debit card charged ₹8,990 while order shows payment failed.',
      priority: 'urgent',
      status: 'escalated',
      customer_name: 'Priya Nair',
      customer_email: 'priya@customer.com',
      order_number: 'SX-2026-1004',
      ai_summary: 'Customer reported payment failure on order SX-2026-1004 (₹8,990). Escalated for finance verification.',
      escalation_reason: 'Payment failure & potential double-charge',
    },
  ],
  requests: [
    {
      id: 'sim-req-1',
      request_number: 'RFD-2026-3001',
      request_type: 'refund',
      status: 'pending_approval',
      customer_name: 'Aarav Sharma',
      order_number: 'SX-2026-1002',
      amount: 6999,
      reason: 'Watch strap clasp feels loose on arrival',
    },
  ],
  logs: [
    {
      id: 'sim-log-1',
      agent_name: 'Escalation Agent',
      action_name: 'escalateToHuman',
      output_summary: 'Created TKT-2026-5001 for SX-2026-1004',
      status: 'escalated',
      created_at: new Date().toISOString(),
    },
  ],
};

export function AdminDashboardPage() {
  const { user, isStaff, login } = useAuth();
  const [tab, setTab] = useState('tickets'); // tickets | approvals | analytics | logs
  const [analytics, setAnalytics] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [requests, setRequests] = useState([]);
  const [logs, setLogs] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketDetail, setTicketDetail] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('in_progress');
  const [feedback, setFeedback] = useState('');

  async function loadAll() {
    if (!isStaff) return;
    if (user?.isSimulated) {
      setAnalytics(SIMULATED_ADMIN_DATA.analytics);
      setTickets(SIMULATED_ADMIN_DATA.tickets);
      setRequests(SIMULATED_ADMIN_DATA.requests);
      setLogs(SIMULATED_ADMIN_DATA.logs);
      return;
    }
    try {
      const [an, tk, rq, lg] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/tickets'),
        api.get('/admin/requests'),
        api.get('/admin/audit-logs'),
      ]);
      setAnalytics(an.data);
      setTickets(tk.data.tickets || []);
      setRequests(rq.data.requests || []);
      setLogs(lg.data.logs || []);
    } catch {
      setAnalytics(SIMULATED_ADMIN_DATA.analytics);
      setTickets(SIMULATED_ADMIN_DATA.tickets);
      setRequests(SIMULATED_ADMIN_DATA.requests);
      setLogs(SIMULATED_ADMIN_DATA.logs);
    }
  }

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isStaff]);

  async function openTicket(ticket) {
    setSelectedTicket(ticket);
    setReplyStatus(ticket.status === 'escalated' ? 'in_progress' : ticket.status);
    if (user?.isSimulated) {
      setTicketDetail({
        ticket,
        order: { order_number: ticket.order_number || 'SX-2026-1004', total_amount: 8990, status: 'placed', payment_status: 'failed' },
        messages: [
          { id: 'm1', sender: 'customer', content: ticket.description },
          { id: 'm2', sender: 'ai', agent_name: 'Escalation Agent', content: ticket.ai_summary },
        ],
      });
      return;
    }
    const res = await api.get(`/tickets/${ticket.id}`);
    setTicketDetail(res.data);
  }

  async function sendAgentReply(e) {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;
    if (user?.isSimulated) {
      const updated = { ...selectedTicket, status: replyStatus };
      setTickets((prev) => prev.map((t) => (t.id === selectedTicket.id ? updated : t)));
      setSelectedTicket(updated);
      setTicketDetail((prev) =>
        prev
          ? {
              ...prev,
              ticket: updated,
              messages: [
                ...prev.messages,
                { id: `m-${Date.now()}`, sender: 'human_agent', agent_name: user.full_name, content: replyText },
              ],
            }
          : prev
      );
      setReplyText('');
      setFeedback(`Reply sent on ${selectedTicket.ticket_number} (status: ${replyStatus}).`);
      return;
    }
    await api.post(`/tickets/${selectedTicket.id}/reply`, {
      message: replyText,
      status: replyStatus,
    });
    setReplyText('');
    setFeedback(`Reply sent on ${selectedTicket.ticket_number} (status: ${replyStatus}).`);
    await openTicket(selectedTicket);
    await loadAll();
  }

  async function handleReview(requestId, decision) {
    if (user?.isSimulated) {
      setRequests((prev) => prev.map((r) => (r.id === requestId ? { ...r, status: decision } : r)));
      setFeedback(`Request ${decision} successfully.`);
      return;
    }
    await api.post(`/admin/requests/${requestId}/review`, {
      decision,
      review_notes: `Reviewed by ${user.full_name} (${user.role})`,
    });
    setFeedback(`Request ${decision} successfully.`);
    await loadAll();
  }

  if (!isStaff) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-[#101D3A] mx-auto" />
        <h1 className="text-xl font-bold text-[#101D3A]">Staff Authorization Required</h1>
        <p className="text-sm text-slate-500">
          Sign in with a Support Agent or Business Admin account to access the operations console.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            onClick={() => login('admin@supportx.ai', 'SupportX@123')}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 text-xs font-semibold transition"
          >
            Quick Demo Admin (Meera)
          </button>
          <button
            onClick={() => login('agent@supportx.ai', 'SupportX@123')}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] hover:brightness-110 text-white text-xs font-semibold transition"
          >
            Quick Demo Agent (Rohan)
          </button>
        </div>
      </div>
    );
  }

  const kpis = analytics?.kpis || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101D3A]">SupportX Operations & Admin Console</h1>
          <p className="text-sm text-slate-500">
            Manage escalated tickets, approve refunds/cancellations, and monitor AI multi-agent activity.
          </p>
        </div>

        <div className="flex gap-1.5 bg-[#DDFBFF] p-1 rounded-xl">
          {[
            { id: 'tickets', label: `Ticket Queue (${kpis.escalatedTickets || 0} Escalated)` },
            { id: 'approvals', label: `Approvals (${kpis.pendingApprovals || 0})` },
            { id: 'analytics', label: 'Analytics' },
            { id: 'logs', label: 'AI Audit Logs' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === t.id ? 'bg-white text-[#101D3A] shadow-xs' : 'text-slate-500 hover:text-[#101D3A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-[#101D3A] text-xs font-medium">
          {feedback}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-cyan-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F8FAFF] text-[#101D3A] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Escalated Tickets</p>
            <p className="text-xl font-bold text-[#101D3A]">{kpis.escalatedTickets ?? 0}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-cyan-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F8FAFF] text-[#101D3A] flex items-center justify-center">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Pending Approvals</p>
            <p className="text-xl font-bold text-[#101D3A]">{kpis.pendingApprovals ?? 0}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-cyan-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F8FAFF] text-[#101D3A] flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Paid Order Revenue</p>
            <p className="text-xl font-bold text-[#101D3A]">
              ₹{Number(kpis.totalRevenue || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-cyan-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F8FAFF] text-[#101D3A] flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">AI Actions Logged</p>
            <p className="text-xl font-bold text-[#101D3A]">{kpis.aiActionsExecuted ?? 0}</p>
          </div>
        </div>
      </div>

      {/* TAB 1: TICKET QUEUE & HUMAN HANDOFF */}
      {tab === 'tickets' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-cyan-200/80 divide-y divide-cyan-100 max-h-[600px] overflow-y-auto">
            {tickets.map((t) => (
              <button
                key={t.id}
                onClick={() => openTicket(t)}
                className={`w-full text-left p-4 hover:bg-[#F8FAFF] transition space-y-1.5 ${
                  selectedTicket?.id === t.id ? 'bg-[#F8FAFF]' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#101D3A]">{t.ticket_number}</span>
                  <div className="flex gap-1.5">
                    <StatusBadge status={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </div>
                <p className="text-sm font-semibold text-[#101D3A]">{t.subject}</p>
                <p className="text-xs text-slate-500">
                  {t.customer_name} ({t.customer_email}) {t.order_number ? `• ${t.order_number}` : ''}
                </p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-cyan-200/80 p-5 space-y-4">
            {!ticketDetail ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Select a ticket on the left to inspect its AI summary, order context, and full conversation history.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-100 pb-3">
                  <div>
                    <h2 className="font-bold text-[#101D3A]">
                      {ticketDetail.ticket.ticket_number} — {ticketDetail.ticket.subject}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Customer: {ticketDetail.ticket.customer_name} ({ticketDetail.ticket.customer_email})
                    </p>
                  </div>
                  <StatusBadge status={ticketDetail.ticket.status} />
                </div>

                {ticketDetail.ticket.ai_summary && (
                  <div className="p-3.5 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-xs space-y-1">
                    <p className="font-bold text-[#101D3A]">AI Escalation Summary</p>
                    <p className="text-[#101D3A]">{ticketDetail.ticket.ai_summary}</p>
                    {ticketDetail.ticket.escalation_reason && (
                      <p className="text-[#101D3A] font-medium">
                        Reason: {ticketDetail.ticket.escalation_reason}
                      </p>
                    )}
                  </div>
                )}

                {ticketDetail.order && (
                  <div className="p-3 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-xs flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Package className="w-4 h-4 text-[#101D3A]" />
                      Order {ticketDetail.order.order_number} (₹{ticketDetail.order.total_amount})
                    </span>
                    <div className="flex gap-1.5">
                      <StatusBadge status={ticketDetail.order.status} />
                      <StatusBadge status={ticketDetail.order.payment_status} />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> Conversation History
                  </p>
                  <div className="max-h-56 overflow-y-auto space-y-2 p-3 rounded-xl bg-[#F8FAFF] border border-cyan-200/80">
                    {ticketDetail.messages.length === 0 ? (
                      <p className="text-xs text-slate-500">{ticketDetail.ticket.description}</p>
                    ) : (
                      ticketDetail.messages.map((m) => (
                        <div key={m.id} className="text-xs p-2.5 rounded-lg bg-white border border-cyan-100">
                          <span className="font-bold capitalize text-[#101D3A]">
                            {m.sender.replaceAll('_', ' ')}
                            {m.agent_name ? ` (${m.agent_name})` : ''}:{' '}
                          </span>
                          <span className="text-slate-700">{m.content}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <form onSubmit={sendAgentReply} className="space-y-2.5 pt-2 border-t border-cyan-100">
                  <textarea
                    rows={2}
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write human specialist reply to customer..."
                    className="w-full p-3 rounded-xl border border-cyan-200/80 text-sm"
                  />
                  <div className="flex items-center justify-between">
                    <select
                      value={replyStatus}
                      onChange={(e) => setReplyStatus(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-cyan-200/80 text-xs"
                    >
                      <option value="in_progress">Mark In Progress</option>
                      <option value="resolved">Mark Resolved</option>
                      <option value="closed">Close Ticket</option>
                    </select>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" /> Send Reply
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: HUMAN APPROVAL CONSOLE (REFUNDS, RETURNS, CANCELLATIONS) */}
      {tab === 'approvals' && (
        <div className="bg-white rounded-2xl border border-cyan-200/80 divide-y divide-cyan-100">
          {requests.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No cancellation, return, or refund requests yet.
            </div>
          ) : (
            requests.map((r) => (
              <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#101D3A] text-sm">{r.request_number}</span>
                    <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded bg-[#F8FAFF] text-[#101D3A]">
                      {r.request_type}
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-xs text-slate-700">
                    Customer: <strong>{r.customer_name}</strong> • Order: <strong>{r.order_number}</strong> • Amount:{' '}
                    <strong>₹{Number(r.amount).toLocaleString('en-IN')}</strong>
                  </p>
                  <p className="text-xs text-slate-500">Reason: {r.reason}</p>
                </div>

                {r.status === 'pending_approval' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleReview(r.id, 'approved')}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 text-xs font-semibold inline-flex items-center gap-1 transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Process
                    </button>
                    <button
                      onClick={() => handleReview(r.id, 'rejected')}
                      className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#F8FAFF] text-[#101D3A] border border-cyan-200/80 text-xs font-semibold inline-flex items-center gap-1 transition"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: RECHARTS ANALYTICS */}
      {tab === 'analytics' && analytics && (
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white p-5 rounded-2xl border border-cyan-200/80 space-y-3">
            <h3 className="font-bold text-[#101D3A] text-sm">Tickets by Status</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.charts.ticketsByStatus}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#06D6E8" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-cyan-200/80 space-y-3">
            <h3 className="font-bold text-[#101D3A] text-sm">Multi-Agent Activity Distribution</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={
                      analytics.charts.agentActivity.length
                        ? analytics.charts.agentActivity
                        : [{ name: 'No AI logs yet', value: 1 }]
                    }
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    {(analytics.charts.agentActivity.length
                      ? analytics.charts.agentActivity
                      : [{ name: 'No AI logs yet', value: 1 }]
                    ).map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-cyan-200/80 space-y-3">
            <h3 className="font-bold text-[#101D3A] text-sm">Orders by Status</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.charts.ordersByStatus}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#4775FF" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-cyan-200/80 space-y-3">
            <h3 className="font-bold text-[#101D3A] text-sm">Tickets by Category</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.charts.ticketsByCategory}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#8B2CF5" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AI AGENT AUDIT LOGS */}
      {tab === 'logs' && (
        <div className="bg-white rounded-2xl border border-cyan-200/80 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFF] border-b border-cyan-200/80 text-slate-500">
              <tr>
                <th className="p-3">Agent</th>
                <th className="p-3">Action</th>
                <th className="p-3">Output Summary</th>
                <th className="p-3">Status</th>
                <th className="p-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="p-3 font-semibold text-[#101D3A]">{l.agent_name}</td>
                  <td className="p-3 font-mono">{l.action_name}</td>
                  <td className="p-3 text-slate-700 max-w-md truncate">{l.output_summary}</td>
                  <td className="p-3">
                    <StatusBadge status={l.status} />
                  </td>
                  <td className="p-3 text-slate-500">
                    {new Date(l.created_at).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
