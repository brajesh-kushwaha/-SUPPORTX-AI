import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Database,
  ShieldCheck,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Cpu,
} from 'lucide-react';
import api from '../services/api';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';
import { EXPRESS_FALLBACK_PRODUCTS, formatINR } from '../data/catalogData';

const AGENTS = [
  {
    name: 'Agent 1: Customer Understanding',
    desc: 'Detects 10 intents, sentiment, urgency, budget entities, and routes to the right specialist.',
    icon: Cpu,
    color: 'bg-[#F8FAFF] text-[#101D3A] border-cyan-200/80',
  },
  {
    name: 'Agent 2: Data Retrieval',
    desc: 'Queries live orders, products, FAQs, and policies with strict authentication & ownership checks.',
    icon: Database,
    color: 'bg-[#F8FAFF] text-[#101D3A] border-cyan-200/80',
  },
  {
    name: 'Agent 3: Action Execution',
    desc: 'Runs 7 validated backend tools: tickets, cancellations (with confirmation), returns & pending refunds.',
    icon: ShieldCheck,
    color: 'bg-[#F8FAFF] text-[#101D3A] border-cyan-200/80',
  },
  {
    name: 'Agent 4: Escalation Agent',
    desc: 'Detects anger, payment failures, or human requests and sends AI summaries to the Admin Queue.',
    icon: AlertTriangle,
    color: 'bg-[#F8FAFF] text-[#101D3A] border-cyan-200/80',
  },
  {
    name: 'Agent 5: Sales Assistant',
    desc: 'Matches budget & specs against real inventory, compares products, and suggests in-stock alternatives.',
    icon: Sparkles,
    color: 'bg-[#F8FAFF] text-[#101D3A] border-cyan-200/80',
  },
];

export function HomePage({ onAskProductAI }) {
  const { recentlyViewed, registerExpressProducts } = useStore();
  const [products, setProducts] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api
      .get('/products?sort=rating')
      .then((r) => {
        if (Array.isArray(r.data?.products) && r.data.products.length > 0) {
          registerExpressProducts(r.data.products);
          setProducts(r.data.products.slice(0, 4));
        } else {
          setProducts(EXPRESS_FALLBACK_PRODUCTS.slice(0, 4));
        }
      })
      .catch(() => setProducts(EXPRESS_FALLBACK_PRODUCTS.slice(0, 4)));
    api.get('/faqs').then((r) => setFaqs(r.data.faqs.slice(0, 4))).catch(() => {});
    api.get('/health').then((r) => setHealth(r.data)).catch(() => {});
  }, []);

  return (
    <div className="space-y-16 pb-16">
      {/* Light White + Cyan Gradient Dashboard Hero */}
      <section className="relative overflow-hidden border-b border-cyan-200/80 bg-gradient-to-br from-[#F8FAFF] via-[#DDFBFF]/75 to-[#E5F0FF]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full border border-cyan-300/40"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full border border-sky-300/40"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/90 border border-cyan-300 text-[#101D3A] text-xs font-semibold shadow-xs">
              <Bot className="w-4 h-4 text-[#0891B2]" />
              <span>Multi-Agent E-Commerce AI Platform</span>
              {health && (
                <span className="ml-1 px-2 py-0.5 rounded-full bg-[#DDFBFF] text-[#0891B2] border border-cyan-200">
                  DB: {health.dbMode}
                </span>
              )}
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight text-[#101D3A]">
              Support Smarter. <br />
              <span className="text-[#0891B2]">Shop Smarter.</span> Respond Faster.
            </h1>

            <p className="text-slate-600 text-base sm:text-lg max-w-xl leading-relaxed">
              SupportX AI combines multi-marketplace price comparison (Bright Data) with Google ADK
              multi-agent orchestration for shopping recommendations, order tracking, and support escalation.
            </p>

            {/* White Dashboard Statistic Strip */}
            <div className="grid grid-cols-3 gap-3 max-w-lg">
              {[
                { label: 'Active Agents', value: '5 ADK' },
                { label: 'Marketplaces', value: 'Verified' },
                { label: 'Support SLA', value: '24/7 AI' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white/90 rounded-2xl border border-cyan-200 p-3 shadow-[0_6px_18px_rgba(6,214,232,0.08)]"
                >
                  <p className="text-lg font-extrabold text-[#101D3A]">{stat.value}</p>
                  <p className="text-[11px] font-semibold text-[#0891B2]">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/compare"
                style={{ backgroundImage: 'linear-gradient(90deg, #8B2CF5 0%, #4775FF 50%, #06D6E8 100%)' }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold transition shadow-[0_10px_28px_rgba(71,117,255,0.3)] hover:brightness-110"
              >
                Compare Marketplace Prices <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/support"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-[#DDFBFF]/60 text-[#101D3A] font-semibold border border-cyan-300 shadow-xs transition"
              >
                AI Support Workspace
              </Link>
            </div>
          </div>

          {/* Dark Navy 5-Agent Architecture Preview Card */}
          <div className="bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] border border-[rgba(0,210,255,0.45)] shadow-[0_20px_50px_rgba(6,214,232,0.18)] rounded-3xl p-6 space-y-4 text-white">
            <div className="flex items-center justify-between border-b border-cyan-400/20 pb-3">
              <span className="text-sm font-semibold text-white">5-Agent Orchestration Pipeline</span>
              <span className="text-xs text-cyan-300 font-medium">Policy & Ownership Guarded</span>
            </div>
            <div className="space-y-3">
              {AGENTS.map((a) => (
                <div key={a.name} className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-cyan-400/15">
                  <a.icon className="w-5 h-5 text-[#06D6E8] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-white">{a.name}</p>
                    <p className="text-xs text-slate-300 mt-0.5">{a.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured Catalog */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-[#101D3A]">Featured Live Catalog</h2>
            <p className="text-sm text-slate-500">
              Real-time inventory queried directly by our Sales Assistant Agent.
            </p>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-[#101D3A] hover:text-[#101D3A] inline-flex items-center gap-1">
            Browse all products <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onAskAI={(prod) =>
                onAskProductAI(`Tell me about ${prod.name} and suggest similar alternatives under ₹${prod.price + 1000}`)
              }
            />
          ))}
        </div>
      </section>

      {/* Recently Viewed */}
      {recentlyViewed.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-[#101D3A]">Recently Viewed Products</h2>
            <Link to="/wishlist" className="text-sm font-semibold text-[#101D3A] hover:underline">
              Saved Wishlist
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentlyViewed.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                to={`/products/${encodeURIComponent(item.id)}`}
                className="bg-white rounded-2xl border border-cyan-200/80 p-4 hover:shadow-md hover:border-cyan-200/80 transition space-y-2"
              >
                <div className="aspect-[4/3] rounded-xl bg-[#F8FAFF] overflow-hidden">
                  {item.images[0] ? (
                    <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <p className="text-xs font-semibold uppercase text-[#101D3A]">{item.brand}</p>
                <p className="text-sm font-bold text-[#101D3A] line-clamp-2">{item.name}</p>
                <p className="text-base font-extrabold text-[#101D3A]">
                  {formatINR(item.currentPrice, item.currency)}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FAQs */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-[#101D3A]">Transparent Policies & FAQs</h2>
          <p className="text-sm text-slate-500">
            Grounded knowledge retrieved by Agent 2 with zero policy hallucinations.
          </p>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {faqs.map((faq) => (
            <div key={faq.id} className="bg-white p-5 rounded-2xl border border-cyan-200/80 shadow-xs space-y-2">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[#101D3A]">
                {faq.category}
              </span>
              <h3 className="font-semibold text-[#101D3A] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#101D3A] shrink-0 mt-1" />
                {faq.question}
              </h3>
              <p className="text-sm text-slate-500 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
