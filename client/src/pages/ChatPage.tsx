import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bot,
  Eye,
  Heart,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useStore } from '@/context/StoreContext';
import { formatINR } from '@/data/catalogData';

const QUICK_AI_PROMPTS = [
  'Give me a list of products',
  'Find wireless headphones under ₹3,000',
  'Where is my order SX-2026-1001?',
  'Show me iPhone 16 lowest prices',
  'What is your return & refund policy?',
];

const PRODUCT_CONTEXT_ACTIONS = [
  'Explain this product',
  'Compare with another product',
  'Find a cheaper alternative',
  'Check product specifications',
  'Check availability',
  'Show pros and cons',
];

export function ChatPage() {
  const {
    chatMessages,
    chatLoading,
    activeProductContext,
    setActiveProductContext,
    sendChatPrompt,
    clearChatHistory,
    isInWishlist,
    toggleWishlist,
    products: catalogProducts,
  } = useStore();

  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    sendChatPrompt(input);
    setInput('');
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-4">
      <div className="bg-white rounded-3xl border border-cyan-200/80 shadow-sm overflow-hidden flex flex-col min-h-[72vh]">
        {/* Chat Header */}
        <div className="px-5 py-4 bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] border border-cyan-200/80 flex items-center justify-center">
              <Bot className="w-5 h-5 text-cyan-200" />
            </div>
            <div>
              <h1 className="font-bold text-base">SupportX AI Assistant Workspace</h1>
              <p className="text-xs text-cyan-200">
                Persistent history across pages • Click any recommended card to open full details
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={clearChatHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset Chat</span>
          </button>
        </div>

        {/* Active Product Context Banner */}
        {activeProductContext && (
          <div className="px-5 py-3 bg-[#F8FAFF] border-b border-cyan-200/80 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {activeProductContext.images[0] && (
                  <img
                    src={activeProductContext.images[0]}
                    alt={activeProductContext.name}
                    className="w-9 h-9 rounded-lg object-cover border border-cyan-200/80"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#101D3A]">
                    Active Product Context
                  </p>
                  <Link
                    to={`/products/${encodeURIComponent(activeProductContext.id)}`}
                    className="text-sm font-bold text-[#101D3A] hover:text-[#101D3A] truncate block"
                  >
                    {activeProductContext.name} — {formatINR(activeProductContext.currentPrice, activeProductContext.currency)}
                  </Link>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveProductContext(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-[#F8FAFF]"
                title="Clear product context"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PRODUCT_CONTEXT_ACTIONS.map((action) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => sendChatPrompt(action, activeProductContext)}
                  className="px-2.5 py-1 rounded-full bg-white hover:brightness-110 hover:text-white border border-cyan-200/80 text-xs font-semibold text-[#101D3A] transition"
                >
                  {action}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Starters */}
        <div className="px-5 py-2.5 bg-[#F8FAFF] border-b border-cyan-200/80 flex items-center gap-2 overflow-x-auto">
          <Sparkles className="w-4 h-4 text-[#101D3A] shrink-0" />
          {QUICK_AI_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendChatPrompt(q)}
              className="px-3 py-1 rounded-full bg-white border border-cyan-200/80 hover:border-cyan-200/80 text-xs font-medium text-slate-700 whitespace-nowrap transition"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8FAFF]">
          {chatMessages.map((msg) => {
            const isUser = msg.sender === 'user';
            const msgProducts: any[] = msg.data?.products || [];
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-full bg-[#F8FAFF] text-[#101D3A] flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div className={`max-w-[85%] space-y-2.5 ${isUser ? 'items-end flex flex-col' : ''}`}>
                  {!isUser && msg.agentFlow && msg.agentFlow.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {msg.agentFlow.map((agent) => (
                        <span
                          key={agent}
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F8FAFF] text-[#101D3A] border border-cyan-200/80"
                        >
                          {agent}
                        </span>
                      ))}
                    </div>
                  )}

                  <div
                    className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                      isUser
                        ? 'bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white rounded-br-xs'
                        : 'bg-white border border-cyan-200/80 text-[#101D3A] rounded-bl-xs shadow-xs'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* Interactive Clickable Product Cards in AI Chat */}
                  {msgProducts.length > 0 && (
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
                      {msgProducts.map((raw) => {
                        const pid = raw.id || raw.product_id;
                        const matched = catalogProducts.find((c) => c.id === pid);
                        const name = raw.name || raw.canonical_name || matched?.name || 'Product';
                        const img =
                          raw.image_url || raw.images?.[0] || matched?.images?.[0] || '';
                        const price =
                          raw.price ?? raw.currentPrice ?? matched?.currentPrice ?? 0;
                        const marketplace =
                          raw.marketplace || matched?.marketplace || 'SupportX Store';
                        const rating = raw.rating ?? matched?.rating;
                        const wishlisted = pid ? isInWishlist(pid) : false;

                        return (
                          <div
                            key={pid || name}
                            className="bg-white rounded-2xl border border-cyan-200/80 p-3 shadow-xs hover:border-cyan-200/80 hover:shadow-sm transition flex flex-col justify-between gap-2.5"
                          >
                            <Link
                              to={pid ? `/products/${encodeURIComponent(pid)}` : '/products'}
                              className="flex gap-2.5 items-center group"
                            >
                              {img ? (
                                <img
                                  src={img}
                                  alt={name}
                                  className="w-14 h-14 rounded-xl object-cover bg-[#F8FAFF] shrink-0"
                                />
                              ) : null}
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-[#101D3A] group-hover:text-[#101D3A] line-clamp-2">
                                  {name}
                                </p>
                                <p className="text-sm font-extrabold text-[#101D3A] mt-0.5">
                                  {formatINR(price)}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {marketplace}
                                  {rating ? ` • ${rating}★` : ''}
                                </p>
                              </div>
                            </Link>

                            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-cyan-100">
                              <Link
                                to={pid ? `/products/${encodeURIComponent(pid)}` : '/products'}
                                className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 text-[11px] font-semibold transition"
                              >
                                <Eye className="w-3 h-3" />
                                View Details
                              </Link>
                              <Link
                                to={pid ? `/compare/${encodeURIComponent(pid)}` : '/compare'}
                                className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#F8FAFF] hover:bg-[#DDFBFF] text-[#101D3A] text-[11px] font-semibold transition"
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                                Compare Prices
                              </Link>
                              {matched && (
                                <button
                                  type="button"
                                  onClick={() => toggleWishlist(matched)}
                                  aria-label="Toggle wishlist"
                                  className={`p-1.5 rounded-lg border text-xs transition ${
                                    wishlisted
                                      ? 'bg-[#F8FAFF] border-cyan-200/80 text-[#101D3A]'
                                      : 'border-cyan-200/80 text-slate-500 hover:text-[#101D3A]'
                                  }`}
                                >
                                  <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-amber-400' : ''}`} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="w-8 h-8 rounded-full bg-[#DDFBFF] text-slate-700 flex items-center justify-center shrink-0 mt-1">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}

          {chatLoading && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Bot className="w-4 h-4 text-[#101D3A] animate-pulse" />
              <span>AI Assistant is thinking...</span>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Chat Input */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-cyan-200/80 bg-white flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              activeProductContext
                ? `Ask anything about ${activeProductContext.name}...`
                : 'Ask about products, comparisons, orders, returns, or support...'
            }
            className="flex-1 px-4 py-2.5 rounded-xl border border-cyan-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/35"
          />
          <button
            type="submit"
            disabled={chatLoading || !input.trim()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 disabled:opacity-50 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
