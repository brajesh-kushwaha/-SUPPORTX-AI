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
            className="w-[calc(100vw-2rem)] sm:w-[370px] h-[450px] rounded-3xl bg-white/95 backdrop-blur-2xl border border-cyan-200 shadow-[0_24px_60px_rgba(16,29,58,0.18)] flex flex-col overflow-hidden"
          >
            <div className="px-4 py-3.5 bg-[#101D3A] border-b border-cyan-400/30 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" aria-hidden="true" />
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

            <div className="px-3 py-2 border-b border-cyan-100 bg-[#F8FAFF] flex flex-wrap gap-1.5">
              {SAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendPrompt(q)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-white hover:bg-[#DDFBFF] text-[#101D3A] border border-cyan-200 transition"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 bg-[#F8FAFF]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white rounded-br-xs font-medium'
                        : 'bg-white border border-cyan-200 text-[#101D3A] rounded-bl-xs shadow-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSubmit}
              className="p-2.5 border-t border-cyan-100 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a sample question..."
                aria-label="Chat message input"
                className="flex-1 px-3.5 py-2 rounded-xl bg-[#F8FAFF] border border-cyan-200 text-xs text-[#101D3A] placeholder:text-slate-400 focus:outline-none focus:border-[#06D6E8]"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label="Send message"
                style={{ backgroundImage: 'linear-gradient(90deg, #8B2CF5 0%, #4775FF 50%, #06D6E8 100%)' }}
                className="px-3.5 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* White Translucent Floating Smart Shopping Assistant Badge */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={reduced ? undefined : { scale: 1.03, y: -1 }}
        whileTap={reduced ? undefined : { scale: 0.98 }}
        className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-white/85 backdrop-blur-xl border border-cyan-300/75 text-[#101D3A] shadow-[0_12px_36px_rgba(6,214,232,0.22)] hover:bg-white hover:border-[#06D6E8] transition focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
      >
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] shadow-[0_0_16px_rgba(6,214,232,0.55)] flex items-center justify-center shrink-0">
          <MessageSquare className="w-4 h-4 text-white" aria-hidden="true" />
        </div>
        <div className="text-left">
          <p className="text-xs font-bold leading-tight text-[#101D3A]">Your Smart Shopping Assistant</p>
          <p className="text-[10px] font-semibold text-emerald-700 inline-flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            AI Assistant Online
          </p>
        </div>
      </motion.button>
    </div>
  );
}
