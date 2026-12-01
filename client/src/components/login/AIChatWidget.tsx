import { useState, useRef, useEffect, FormEvent } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Bot, MessageSquare, Send, X } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

const SAMPLE_QUESTIONS = [
  'Where is my order?',
  'Recommend a product.',
  'How can I return an item?',
  'Connect me to a support agent.',
];

function getSimulatedResponse(query: string): string {
  const q = query.toLowerCase();
  if (q.includes('order') || q.includes('track')) {
    return 'Simulated assistant: Sign in with Customer (Aarav Sharma) to track shipments like SX-2026-1001 in real time.';
  }
  if (q.includes('recommend') || q.includes('product')) {
    return 'Simulated assistant: Check out our Price Compare dashboard for verified deals on iPhone 16 128GB, Dell Inspiron 15, and Soundcore Q20i ANC.';
  }
  if (q.includes('return') || q.includes('refund')) {
    return 'Simulated assistant: Delivered items are eligible for 7-day returns. Sign in as Customer to open a return or refund request.';
  }
  if (q.includes('agent') || q.includes('human') || q.includes('support')) {
    return 'Simulated assistant: Escalated issues route to our Support Agent queue with full context. Try the Support Agent demo role!';
  }
  return 'Simulated assistant: Ask about order tracking, price comparisons, returns, or select a Demo Account to enter the platform.';
}

export function AIChatWidget() {
  const reduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Hello! Welcome to SUPPORTX AI. How can I help you today?',
    },
  ]);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  function sendPrompt(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed },
      { id: `b-${Date.now() + 1}`, sender: 'bot', text: getSimulatedResponse(trimmed) },
    ]);
    setInput('');
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    sendPrompt(input);
  }

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reduced ? undefined : { opacity: 0, y: 16, scale: 0.95 }}
            animate={reduced ? undefined : { opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? undefined : { opacity: 0, y: 16, scale: 0.95 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-label="Your Smart Shopping Assistant"
            className="w-[calc(100vw-2rem)] sm:w-[370px] h-[450px] rounded-3xl bg-slate-900/90 backdrop-blur-2xl border border-white/15 shadow-2xl shadow-purple-950/60 flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3.5 bg-gradient-to-r from-purple-900/80 via-indigo-900/80 to-slate-900 border-b border-white/10 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs font-bold leading-tight">Your Smart Shopping Assistant</p>
                  <p className="text-[11px] text-emerald-300 inline-flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    AI Assistant Online
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close SupportX AI chat"
                className="p-1.5 rounded-lg hover:bg-white/15 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-3 py-2 bg-slate-950/50 border-b border-white/10 flex gap-1.5 overflow-x-auto">
              {SAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendPrompt(q)}
                  className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/5 border border-white/15 text-slate-200 hover:border-cyan-400/60 hover:text-cyan-300 transition"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-gradient-to-r from-purple-600 to-cyan-600 text-white rounded-br-sm'
                        : 'bg-white/10 border border-white/10 text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-3 bg-slate-950/60 border-t border-white/10 flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a sample question..."
                aria-label="Chat message input"
                className="flex-1 px-3.5 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400/70"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Assistant Branding + Launcher */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={reduced ? undefined : { scale: 1.03, y: -1 }}
        whileTap={reduced ? undefined : { scale: 0.98 }}
        className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-slate-900/85 backdrop-blur-xl border border-cyan-400/40 text-white shadow-xl shadow-purple-950/60 hover:border-cyan-300 transition focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
      >
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-600 to-cyan-500 flex items-center justify-center shrink-0">
          <MessageSquare className="w-4 h-4 text-white" aria-hidden="true" />
        </div>
        <div className="text-left">
          <p className="text-xs font-bold leading-tight">Your Smart Shopping Assistant</p>
          <p className="text-[10px] text-emerald-300 inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            AI Assistant Online
          </p>
        </div>
      </motion.button>
    </div>
  );
}
