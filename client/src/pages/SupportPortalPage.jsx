import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LifeBuoy,
  Plus,
  Paperclip,
  BookOpen,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  RefreshCw,
  Send,
  UserCheck,
  Calendar,
  Package,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ChatInterface } from '../components/ChatWidget';
import { StatusBadge } from '../components/StatusBadge';

const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED_ATTACHMENT_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

function validateAttachment(selectedFile) {
  if (!selectedFile) return '';
  if (!ALLOWED_ATTACHMENT_TYPES.has(selectedFile.type)) {
    return 'Invalid file type. Please attach a PNG, JPG, WEBP, GIF image or a PDF document.';
  }
  if (selectedFile.size > MAX_ATTACHMENT_SIZE) {
    return 'Attachment is too large. Maximum allowed size is 5 MB.';
  }
  return '';
}

function formatFileSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function SupportPortalPage() {
  const { user, login } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [ticketsError, setTicketsError] = useState('');
  const [policies, setPolicies] = useState([]);

  const [showNewTicket, setShowNewTicket] = useState(true);
  const [form, setForm] = useState({
    subject: '',
    description: '',
    orderNumber: '',
    priority: 'medium',
  });
  const [file, setFile] = useState(null);
  const fileInputRef = useRef(null);

  const [submitStatus, setSubmitStatus] = useState('idle'); // idle | submitting | success | error
  const [successMsg, setSuccessMsg] = useState('');
  const [formError, setFormError] = useState('');

  const [activeTicketDetail, setActiveTicketDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replySending, setReplySending] = useState(false);

  const loadData = useCallback(async () => {
    api
      .get('/faqs')
      .then((r) => setPolicies(r.data.policies || []))
      .catch(() => {});

    if (!user) {
      setTickets([]);
      setTicketsError('');
      return;
    }

    if (user.isSimulated || !localStorage.getItem('supportx_token')) {
      setTicketsError(
        'Signed in using offline demo mode — reconnect via Demo Customer sign-in to load & save tickets in the database.'
      );
      return;
    }

    setLoadingTickets(true);
    setTicketsError('');
    try {
      const res = await api.get('/tickets');
      setTickets(Array.isArray(res.data?.tickets) ? res.data.tickets : []);
    } catch (err) {
      setTicketsError(err?.message || 'Unable to load your support tickets from the server.');
    } finally {
      setLoadingTickets(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleFileSelect(e) {
    const picked = e.target.files?.[0] || null;
    setFormError('');
    if (!picked) {
      setFile(null);
      return;
    }
    const errMsg = validateAttachment(picked);
    if (errMsg) {
      setFormError(errMsg);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setFile(picked);
  }

  function handleRemoveAttachment() {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (submitStatus === 'success' || submitStatus === 'error') {
      setSubmitStatus('idle');
    }
    if (formError) setFormError('');
  }

  async function handleReconnectDemo() {
    setFormError('');
    setTicketsError('');
    try {
      await login('aarav@customer.com', 'SupportX@123', true);
    } catch (err) {
      setFormError(err?.message || 'Unable to reach authentication server.');
    }
  }

  async function handleCreateTicket(e) {
    e.preventDefault();
    if (submitStatus === 'submitting') return;

    setFormError('');
    setSuccessMsg('');

    const trimmedSubject = form.subject.trim();
    const trimmedDescription = form.description.trim();
    const trimmedOrderNumber = form.orderNumber.trim();

    if (!trimmedSubject) {
      setSubmitStatus('error');
      setFormError('Ticket Subject is required.');
      return;
    }
    if (trimmedSubject.length < 3) {
      setSubmitStatus('error');
      setFormError('Ticket Subject must be at least 3 characters.');
      return;
    }
    if (!trimmedDescription) {
      setSubmitStatus('error');
      setFormError('Issue Description is required.');
      return;
    }
    if (trimmedDescription.length < 5) {
      setSubmitStatus('error');
      setFormError('Issue Description must be at least 5 characters.');
      return;
    }

    if (file) {
      const attachmentErr = validateAttachment(file);
      if (attachmentErr) {
        setSubmitStatus('error');
        setFormError(attachmentErr);
        return;
      }
    }

    if (!user || user.isSimulated || !localStorage.getItem('supportx_token')) {
      setSubmitStatus('error');
      setFormError(
        'Authenticated database session required to persist support tickets. Please sign in or click Reconnect Demo Account below.'
      );
      return;
    }

    setSubmitStatus('submitting');

    try {
      const fd = new FormData();
      fd.append('subject', trimmedSubject);
      fd.append('description', trimmedDescription);
      if (trimmedOrderNumber) fd.append('orderNumber', trimmedOrderNumber);
      fd.append('priority', form.priority || 'medium');
      if (file) fd.append('attachment', file);

      // Clear default application/json header so Axios/browser sets multipart boundary automatically
      const res = await api.post('/tickets', fd, {
        headers: { 'Content-Type': undefined },
      });

      const createdTicket = res.data?.ticket;
      if (!createdTicket || !createdTicket.ticket_number) {
        throw new Error('Unexpected response from ticket server.');
      }

      setTickets((prev) => [
        createdTicket,
        ...prev.filter((item) => item.id !== createdTicket.id),
      ]);
      setForm({ subject: '', description: '', orderNumber: '', priority: 'medium' });
      handleRemoveAttachment();
      setSubmitStatus('success');
      setSuccessMsg(
        `Ticket ${createdTicket.ticket_number} submitted successfully (Status: ${createdTicket.status || 'open'}).`
      );
      setTicketsError('');

      // Sync with backend list cleanly
      api
        .get('/tickets')
        .then((listRes) => {
          if (Array.isArray(listRes.data?.tickets)) {
            setTickets(listRes.data.tickets);
          }
        })
        .catch(() => {});
    } catch (err) {
      setSubmitStatus('error');
      const status = err?.response?.status;
      if (!err?.response) {
        setFormError(
          'Unable to connect to the SupportX ticket backend. Please verify the server is running and try again.'
        );
      } else if (status === 401) {
        setFormError('Your session expired. Please sign in again before submitting a ticket.');
      } else {
        setFormError(err?.message || 'Failed to submit support ticket. Please try again.');
      }
    }
  }

  async function openTicketDetail(ticket) {
    setDetailError('');
    setReplyText('');
    setActiveTicketDetail({ ticket, messages: [], order: null });
    setDetailLoading(true);
    try {
      const res = await api.get(`/tickets/${encodeURIComponent(ticket.id)}`);
      if (res.data?.ticket) {
        setActiveTicketDetail({
          ticket: res.data.ticket,
          messages: res.data.messages || [],
          order: res.data.order || null,
        });
      }
    } catch (err) {
      setDetailError(err?.message || 'Could not load full ticket conversation.');
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleSendTicketReply(e) {
    e.preventDefault();
    if (!replyText.trim() || !activeTicketDetail?.ticket || replySending) return;
    setReplySending(true);
    setDetailError('');
    try {
      const res = await api.post(
        `/tickets/${encodeURIComponent(activeTicketDetail.ticket.id)}/reply`,
        { message: replyText.trim() }
      );
      setReplyText('');
      if (res.data?.ticket) {
        setTickets((prev) =>
          prev.map((t) => (t.id === res.data.ticket.id ? res.data.ticket : t))
        );
      }
      await openTicketDetail(activeTicketDetail.ticket);
    } catch (err) {
      setDetailError(err?.message || 'Failed to send reply.');
    } finally {
      setReplySending(false);
    }
  }

  const submitButtonLabel =
    submitStatus === 'submitting'
      ? 'Submitting...'
      : submitStatus === 'success'
        ? 'Ticket Submitted Successfully'
        : 'Submit Ticket';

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
          <div className="bg-white rounded-2xl border border-cyan-200/80 p-5 space-y-4 shadow-sm shadow-cyan-500/5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold text-[#101D3A] inline-flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-[#0891B2]" /> My Support Tickets
              </h2>
              {user && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={loadData}
                    disabled={loadingTickets}
                    title="Refresh tickets"
                    className="p-1.5 rounded-xl border border-cyan-200/80 text-[#101D3A] hover:bg-[#F8FAFF] transition cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 text-[#0891B2] ${loadingTickets ? 'animate-spin' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewTicket((v) => !v)}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer hover:brightness-110 transition"
                  >
                    <Plus className="w-3.5 h-3.5" /> {showNewTicket ? 'Hide Form' : 'New Ticket'}
                  </button>
                </div>
              )}
            </div>

            {successMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {formError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-2">
                <div className="flex items-start gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
                {(user?.isSimulated || !localStorage.getItem('supportx_token')) && (
                  <button
                    type="button"
                    onClick={handleReconnectDemo}
                    className="px-3 py-1.5 rounded-lg bg-white border border-rose-300 text-rose-800 font-semibold hover:bg-rose-100/50 transition"
                  >
                    Reconnect Demo Customer Account
                  </button>
                )}
              </div>
            )}

            {!user ? (
              <div className="p-4 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-xs text-slate-600 space-y-2.5">
                <p>
                  <Link to="/login" className="text-[#101D3A] font-bold hover:underline">
                    Sign in
                  </Link>{' '}
                  to create support tickets and persist them to your account.
                </p>
                <button
                  type="button"
                  onClick={handleReconnectDemo}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white font-semibold hover:brightness-110 transition"
                >
                  Quick Sign In (Aarav Demo)
                </button>
              </div>
            ) : (
              <>
                {showNewTicket && (
                  <form
                    onSubmit={handleCreateTicket}
                    noValidate
                    className="space-y-3 p-4 rounded-xl bg-[#F8FAFF] border border-cyan-200/80"
                  >
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#101D3A]">
                        Ticket Subject <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        disabled={submitStatus === 'submitting'}
                        placeholder="e.g. Damaged packaging on delivery"
                        value={form.subject}
                        onChange={(e) => updateField('subject', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-cyan-200/80 text-xs bg-white text-[#101D3A] focus:outline-none focus:ring-2 focus:ring-cyan-400/35"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#101D3A]">
                          Order ID (optional)
                        </label>
                        <input
                          type="text"
                          disabled={submitStatus === 'submitting'}
                          placeholder="e.g. SX-2026-1001"
                          value={form.orderNumber}
                          onChange={(e) => updateField('orderNumber', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-cyan-200/80 text-xs bg-white text-[#101D3A] focus:outline-none focus:ring-2 focus:ring-cyan-400/35"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#101D3A]">
                          Priority
                        </label>
                        <select
                          disabled={submitStatus === 'submitting'}
                          value={form.priority}
                          onChange={(e) => updateField('priority', e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-cyan-200/80 text-xs bg-white text-[#101D3A] focus:outline-none focus:ring-2 focus:ring-cyan-400/35"
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                          <option value="urgent">Urgent</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-[#101D3A]">
                        Issue Description <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        required
                        rows={3}
                        disabled={submitStatus === 'submitting'}
                        placeholder="Describe your issue in detail..."
                        value={form.description}
                        onChange={(e) => updateField('description', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-cyan-200/80 text-xs bg-white text-[#101D3A] focus:outline-none focus:ring-2 focus:ring-cyan-400/35"
                      />
                    </div>

                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-cyan-200/80 text-xs text-[#101D3A] hover:bg-[#DDFBFF]/50 cursor-pointer transition">
                          <Paperclip className="w-3.5 h-3.5 text-[#0891B2]" />
                          <span>Attach Screenshot / Invoice</span>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif,application/pdf,.png,.jpg,.jpeg,.webp,.gif,.pdf"
                            disabled={submitStatus === 'submitting'}
                            className="hidden"
                            onChange={handleFileSelect}
                          />
                        </label>

                        <button
                          type="submit"
                          disabled={submitStatus === 'submitting'}
                          className={`px-4 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-65 ${
                            submitStatus === 'success'
                              ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                              : 'bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 shadow-cyan-500/20'
                          }`}
                        >
                          {submitStatus === 'submitting' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : submitStatus === 'success' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : null}
                          <span>{submitButtonLabel}</span>
                        </button>
                      </div>

                      {file && (
                        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white border border-cyan-200 text-[11px] text-[#101D3A]">
                          <span className="truncate font-medium">
                            {file.name} ({formatFileSize(file.size)})
                          </span>
                          <button
                            type="button"
                            onClick={handleRemoveAttachment}
                            className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-800 font-semibold shrink-0 cursor-pointer"
                            aria-label="Remove attachment"
                          >
                            <X className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>
                      )}

                      <p className="text-[10px] text-slate-400">
                        Supported formats: PNG, JPG, WEBP, GIF, or PDF (max 5 MB).
                      </p>
                    </div>
                  </form>
                )}

                {ticketsError && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2">
                    <span>{ticketsError}</span>
                    <button
                      type="button"
                      onClick={handleReconnectDemo}
                      className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 font-semibold text-[11px]"
                    >
                      Reconnect
                    </button>
                  </div>
                )}

                <div className="space-y-2.5 max-h-80 overflow-y-auto pr-0.5">
                  {loadingTickets ? (
                    <div className="p-4 text-center text-xs text-slate-500 inline-flex items-center justify-center gap-2 w-full">
                      <Loader2 className="w-4 h-4 animate-spin text-[#0891B2]" /> Loading tickets...
                    </div>
                  ) : tickets.length === 0 ? (
                    <p className="text-xs text-slate-500">No support tickets yet.</p>
                  ) : (
                    tickets.map((t) => (
                      <div
                        key={t.id || t.ticket_number}
                        className="p-3.5 rounded-xl border border-cyan-100 bg-[#F8FAFF] hover:border-cyan-300 transition space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#101D3A]">
                            {t.ticket_number}
                          </span>
                          <div className="flex gap-1.5 shrink-0">
                            <StatusBadge status={t.priority || 'medium'} />
                            <StatusBadge status={t.status || 'open'} />
                          </div>
                        </div>

                        <p className="text-xs font-semibold text-[#101D3A]">{t.subject}</p>
                        {t.description && (
                          <p className="text-[11px] text-slate-600 line-clamp-2">{t.description}</p>
                        )}
                        {t.ai_summary && (
                          <p className="text-[11px] text-slate-500 italic line-clamp-2">
                            AI Note: {t.ai_summary}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] text-slate-500">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                            <span>
                              {t.created_at
                                ? new Date(t.created_at).toLocaleString('en-IN', {
                                    day: '2-digit',
                                    month: 'short',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : 'Just now'}
                            </span>
                            {t.order_number && (
                              <span className="font-mono text-[#0891B2] font-semibold">
                                Order: {t.order_number}
                              </span>
                            )}
                            {t.attachment_url && (
                              <span className="inline-flex items-center gap-0.5 text-[#4775FF] font-semibold">
                                <Paperclip className="w-3 h-3" /> Attachment
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => openTicketDetail(t)}
                            className="text-[#0891B2] hover:text-[#101D3A] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            View Details <ExternalLink className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-cyan-200/80 p-5 space-y-3 shadow-sm shadow-cyan-500/5">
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

      {/* Ticket Details Modal */}
      {activeTicketDetail && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveTicketDetail(null);
          }}
          className="fixed inset-0 z-50 bg-[#101D3A]/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl border border-cyan-200/80">
            <div className="flex items-start justify-between gap-3 border-b border-cyan-100 pb-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#DDFBFF] text-[#0891B2]">
                    {activeTicketDetail.ticket.ticket_number}
                  </span>
                  <StatusBadge status={activeTicketDetail.ticket.priority || 'medium'} />
                  <StatusBadge status={activeTicketDetail.ticket.status || 'open'} />
                </div>
                <h3 className="text-lg font-bold text-[#101D3A] mt-1.5">
                  {activeTicketDetail.ticket.subject}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveTicketDetail(null)}
                className="p-1.5 rounded-lg hover:bg-[#F8FAFF] text-slate-500 hover:text-[#101D3A] cursor-pointer"
                aria-label="Close ticket details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs bg-[#F8FAFF] p-3.5 rounded-xl border border-cyan-200/70">
              <div>
                <span className="text-slate-400">Customer:</span>{' '}
                <strong className="text-[#101D3A]">
                  {activeTicketDetail.ticket.customer_name || user?.full_name}
                </strong>{' '}
                <span className="text-slate-400 font-mono text-[10px]">
                  ({activeTicketDetail.ticket.user_id?.slice(0, 8)}...)
                </span>
              </div>
              <div className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#0891B2]" />
                <span className="text-slate-400">Created:</span>{' '}
                <strong className="text-[#101D3A]">
                  {activeTicketDetail.ticket.created_at
                    ? new Date(activeTicketDetail.ticket.created_at).toLocaleString('en-IN')
                    : 'Just now'}
                </strong>
              </div>
              <div className="inline-flex items-center gap-1">
                <Package className="w-3.5 h-3.5 text-[#4775FF]" />
                <span className="text-slate-400">Order ID:</span>{' '}
                {activeTicketDetail.ticket.order_number ? (
                  <Link
                    to={`/orders/${encodeURIComponent(activeTicketDetail.ticket.order_number)}`}
                    className="font-mono font-bold text-[#0891B2] hover:underline"
                  >
                    {activeTicketDetail.ticket.order_number}
                  </Link>
                ) : (
                  <strong className="text-slate-500">None linked</strong>
                )}
              </div>
              <div className="inline-flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5 text-[#8B2CF5]" />
                <span className="text-slate-400">Assigned Agent:</span>{' '}
                <strong className="text-[#101D3A]">
                  {activeTicketDetail.ticket.assigned_agent_name || 'Support Queue (Unassigned)'}
                </strong>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-[#101D3A]">Issue Description</p>
              <p className="text-xs sm:text-sm text-slate-700 bg-[#F8FAFF] p-3.5 rounded-xl border border-cyan-100 whitespace-pre-wrap">
                {activeTicketDetail.ticket.description}
              </p>
            </div>

            {activeTicketDetail.ticket.attachment_url && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#101D3A]">Attachment</p>
                <div className="p-3 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 space-y-2">
                  {/\.(png|jpe?g|webp|gif)$/i.test(activeTicketDetail.ticket.attachment_url) && (
                    <img
                      src={activeTicketDetail.ticket.attachment_url}
                      alt="Ticket attachment"
                      className="max-h-48 rounded-lg border border-cyan-200 object-contain bg-white"
                    />
                  )}
                  <a
                    href={activeTicketDetail.ticket.attachment_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0891B2] hover:underline"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>Open Uploaded Attachment</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}

            {detailError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 p-2.5 rounded-xl">
                {detailError}
              </p>
            )}

            <div className="space-y-2">
              <p className="text-xs font-bold text-[#101D3A]">Conversation Updates</p>
              {detailLoading ? (
                <p className="text-xs text-slate-500">Loading messages...</p>
              ) : activeTicketDetail.messages.length === 0 ? (
                <p className="text-xs text-slate-500 bg-[#F8FAFF] p-3 rounded-xl border border-cyan-100">
                  No replies yet. Add an update below if you have more details.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto p-3 rounded-xl bg-[#F8FAFF] border border-cyan-100">
                  {activeTicketDetail.messages.map((m) => (
                    <div key={m.id} className="text-xs p-2.5 rounded-lg bg-white border border-cyan-100">
                      <span className="font-bold capitalize text-[#101D3A]">
                        {m.sender.replaceAll('_', ' ')}
                        {m.agent_name ? ` (${m.agent_name})` : ''}:{' '}
                      </span>
                      <span className="text-slate-700">{m.content}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleSendTicketReply} className="flex gap-2 pt-2 border-t border-cyan-100">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Write a follow-up message for support..."
                className="flex-1 px-3 py-2 rounded-xl border border-cyan-200/80 text-xs focus:outline-none focus:ring-2 focus:ring-cyan-400/35"
              />
              <button
                type="submit"
                disabled={replySending || !replyText.trim()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {replySending ? 'Sending...' : 'Reply'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
