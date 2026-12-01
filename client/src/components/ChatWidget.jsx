import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bot,
  Send,
  Sparkles,
  User,
  Package,
  AlertTriangle,
  CheckCircle2,
  X,
  MessageSquare,
  Cpu,
  ArrowRight,
  ArrowLeftRight,
  Eye,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from './StatusBadge';
import { OrderProductModal } from './OrderProductModal';
import { matchFallbackCatalogForChat } from '../data/catalogData';

const FLOATING_CHAT_KEY = 'supportx_floating_chat_v1';
const FLOATING_CONV_KEY = 'supportx_floating_conv_v1';

const DEFAULT_AI_WELCOME = {
  id: 'welcome',
  sender: 'ai',
  agent_name: 'Agent Orchestrator',
  content:
    'Hi! I am **SupportX AI**, powered by 5 specialized agents connected to our live order, product, ticket, and policy database.\nAsk me for a list of products, track orders, recommend items under a budget, or escalate to a human specialist.',
  metadata: {},
};

const STARTER_PROMPTS = [
  'Give me a list of products',
  'I need wireless headphones under ₹3,000',
  'Where is my order SX-2026-1001?',
  'Cancel my order SX-2026-1003',
  'I want to return order SX-2026-1002',
  'I want a refund for order SX-2026-1002',
  'What is your return & refund policy?',
  'Connect me to a human agent',
];

function formatText(text) {
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*.*?\*\*|`.*?`)/g).map((part, j) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={j}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={j} className="px-1.5 py-0.5 rounded bg-slate-200/70 text-slate-900 font-mono text-xs">
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
    return (
      <p key={i} className={i > 0 ? 'mt-1.5' : ''}>
        {parts}
      </p>
    );
  });
}

export function ChatInterface({ embedded = false, initialPrompt = '', onClearInitialPrompt }) {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [conversationId, setConversationId] = useState(() => {
    try {
      return sessionStorage.getItem(FLOATING_CONV_KEY) || null;
    } catch {
      return null;
    }
  });
  const [messages, setMessages] = useState(() => {
    try {
      const saved = sessionStorage.getItem(FLOATING_CHAT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [DEFAULT_AI_WELCOME];
  });
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(FLOATING_CHAT_KEY, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages]);

  useEffect(() => {
    try {
      if (conversationId) sessionStorage.setItem(FLOATING_CONV_KEY, conversationId);
    } catch {
      // ignore
    }
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    if (initialPrompt) {
      sendMessage(initialPrompt);
      onClearInitialPrompt?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  async function sendMessage(text, confirmAction = null) {
    const trimmed = (text || '').trim();
    if (!trimmed || sending) return;

    const tempUserMsg = {
      id: `u-${Date.now()}`,
      sender: 'customer',
      content: trimmed,
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    if (!confirmAction) setInput('');
    setSending(true);

    try {
      const res = await api.post('/chat/message', {
        conversationId,
        message: trimmed,
        confirmAction: confirmAction || undefined,
      });

      if (!res.data?.aiMessage) {
        throw new Error('Non-API response');
      }
      if (res.data.conversation?.id) {
        setConversationId(res.data.conversation.id);
      }
      setMessages((prev) => [...prev, res.data.aiMessage]);
    } catch {
      const fallback = matchFallbackCatalogForChat(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-fb-${Date.now()}`,
          sender: 'ai',
          agent_name: 'Sales Assistant Agent',
          content: fallback.reply,
          metadata: {
            data: { products: fallback.products },
          },
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className={`flex flex-col bg-white ${
        embedded ? 'h-[650px] rounded-2xl border border-slate-200 shadow-sm' : 'h-full'
      }`}
    >
      {/* Header */}
      <div
        className={`px-4 py-3 border-b border-slate-200 bg-slate-900 text-white rounded-t-2xl flex items-center justify-between ${
          embedded ? '' : 'pr-11'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-500 flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold leading-tight">SupportX Multi-Agent AI</h3>
            <p className="text-[11px] text-slate-300">
              {user ? `Signed in as ${user.full_name}` : 'Guest mode (sign in for order actions)'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
          <Sparkles className="w-3 h-3" /> 5 Agents Active
        </span>
      </div>

      {/* Starter Prompts */}
      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex gap-2 overflow-x-auto">
        {STARTER_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            onClick={() => sendMessage(prompt)}
            className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-indigo-400 hover:text-indigo-700 transition"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
        {messages.map((m) => {
          const isCustomer = m.sender === 'customer';
          const meta = m.metadata || {};
          const products = meta.data?.products || [];
          const order = meta.data?.order;
          const ticket = meta.data?.ticket;
          const pendingConfirmation = meta.pendingConfirmation;

          return (
            <div key={m.id} className={`flex gap-2.5 ${isCustomer ? 'justify-end' : 'justify-start'}`}>
              {!isCustomer && (
                <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 mt-1">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div className={`max-w-[85%] space-y-2 ${isCustomer ? 'items-end' : 'items-start'}`}>
                {!isCustomer && m.agent_name && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                      <Cpu className="w-3 h-3" /> {m.agent_name}
                    </span>
                    {meta.understanding?.intent && (
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {meta.understanding.intent.replaceAll('_', ' ')}
                      </span>
                    )}
                    {meta.understanding?.sentiment && meta.understanding.sentiment !== 'neutral' && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                        {meta.understanding.sentiment}
                      </span>
                    )}
                  </div>
                )}

                <div
                  className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    isCustomer
                      ? 'bg-indigo-600 text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-xs'
                  }`}
                >
                  {formatText(m.content)}
                </div>

                {/* Requires Auth CTA */}
                {meta.requiresAuth && !user && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => login('aarav@customer.com', 'SupportX@123')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
                    >
                      Quick Demo Login (Aarav)
                    </button>
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition"
                    >
                      Sign in <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}

                {/* Pending Explicit Confirmation Button */}
                {pendingConfirmation && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
                    <div className="text-xs text-amber-900">
                      <p className="font-semibold">Confirmation Required</p>
                      <p>Order {pendingConfirmation.orderNumber}</p>
                    </div>
                    <button
                      onClick={() =>
                        sendMessage(`Confirm cancellation for ${pendingConfirmation.orderNumber}`, {
                          type: pendingConfirmation.type,
                          orderNumber: pendingConfirmation.orderNumber,
                          reason: pendingConfirmation.reason,
                          confirmed: true,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition shrink-0"
                    >
                      {pendingConfirmation.label || 'Confirm Action'}
                    </button>
                  </div>
                )}

                {/* Order Card */}
                {order && (
                  <div className="p-3 rounded-xl bg-white border border-slate-200 shadow-xs text-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 inline-flex items-center gap-1.5">
                        <Package className="w-4 h-4 text-indigo-600" />
                        {order.order_number}
                      </span>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <span>Amount: ₹{Number(order.total_amount).toLocaleString('en-IN')}</span>
                      <StatusBadge status={order.payment_status} />
                    </div>
                    {order.tracking_number && (
                      <p className="text-slate-500">
                        {order.carrier} • Tracking: <code className="font-mono">{order.tracking_number}</code>
                      </p>
                    )}
                  </div>
                )}

                {/* Escalated / Created Ticket Card */}
                {ticket && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-900 inline-flex items-center gap-1.5">
                        {ticket.status === 'escalated' ? (
                          <AlertTriangle className="w-4 h-4 text-rose-600" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        )}
                        {ticket.ticket_number}
                      </span>
                      <StatusBadge status={ticket.status} />
                    </div>
                    <p className="text-slate-700 font-medium">{ticket.subject}</p>
                    {ticket.ai_summary && <p className="text-slate-600">{ticket.ai_summary}</p>}
                  </div>
                )}

                {/* Sales Assistant Product Cards (Interactive: Select, View Details, Ask AI & Order) */}
                {products.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {products.map((p) => {
                      const isSelected = selectedProduct?.id === p.id;
                      return (
                        <div
                          key={p.id}
                          onClick={() => navigate(`/products/${encodeURIComponent(p.id)}`)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              navigate(`/products/${encodeURIComponent(p.id)}`);
                            }
                          }}
                          className={`p-2.5 rounded-xl bg-white border transition cursor-pointer flex flex-col gap-2 ${
                            isSelected
                              ? 'border-indigo-600 ring-2 ring-indigo-500/30 shadow-sm'
                              : 'border-slate-200 hover:border-indigo-400 hover:shadow-sm'
                          }`}
                        >
                          <div className="flex gap-2.5 items-center">
                            <img
                              src={p.image_url}
                              alt={p.name}
                              className="w-12 h-12 rounded-lg object-cover bg-slate-100 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-slate-900 hover:text-indigo-700 truncate">{p.name}</p>
                              <p className="text-xs font-bold text-indigo-600">
                                ₹{Number(p.price).toLocaleString('en-IN')}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {p.marketplace || 'SupportX Store'} • {p.rating ?? 'N/A'}★
                              </p>
                            </div>
                          </div>
                          <div
                            className="flex flex-wrap gap-1.5 pt-1.5 border-t border-slate-100"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link
                              to={`/products/${encodeURIComponent(p.id)}`}
                              className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold transition"
                            >
                              <Eye className="w-3 h-3" />
                              View Details
                            </Link>
                            <Link
                              to={`/compare/${encodeURIComponent(p.id)}`}
                              className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-medium transition"
                            >
                              <ArrowLeftRight className="w-3 h-3" />
                              Compare Prices
                            </Link>
                            <button
                              type="button"
                              onClick={() => setSelectedProduct(p)}
                              className="py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-indigo-700 text-white text-[11px] font-medium transition"
                            >
                              {p.stock_quantity > 0 ? 'Buy' : 'Order'}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                sendMessage(`Explain complete details, specs, and pros and cons for ${p.name}`)
                              }
                              className="py-1.5 px-2 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[11px] font-medium transition"
                            >
                              Ask AI
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {isCustomer && (
                <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-1">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          );
        })}

        {sending && (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Bot className="w-4 h-4 text-indigo-600 animate-pulse" />
            Orchestrating multi-agent response...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-3 border-t border-slate-200 bg-white rounded-b-2xl flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about orders, products under ₹3000, returns, or human support..."
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>

      <OrderProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onOrderSuccess={(orderNum, prod, total) => {
          setMessages((prev) => [
            ...prev,
            {
              id: `ord-${Date.now()}`,
              sender: 'ai',
              agent_name: 'Order Execution',
              content: `✅ Order **${orderNum}** confirmed for **${prod.name}** (₹${Number(total).toLocaleString('en-IN')}). Track it anytime in **My Orders**!`,
              metadata: {},
            },
          ]);
        }}
      />
    </div>
  );
}

export function FloatingChatWidget({ externalPrompt, onClearExternalPrompt }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (externalPrompt) setOpen(true);
  }, [externalPrompt]);

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-[370px] sm:w-[420px] h-[560px] rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col bg-white">
          <div className="relative flex-1 flex flex-col min-h-0">
            <button
              onClick={() => setOpen(false)}
              className="absolute top-3 right-3 z-10 p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              title="Minimize chat"
            >
              <X className="w-4 h-4" />
            </button>
            <ChatInterface
              initialPrompt={externalPrompt}
              onClearInitialPrompt={onClearExternalPrompt}
            />
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 px-5 py-3.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-xl shadow-indigo-600/30 transition hover:scale-105"
        >
          <MessageSquare className="w-5 h-5" />
          <span>Ask SupportX AI</span>
        </button>
      )}
    </div>
  );
}
