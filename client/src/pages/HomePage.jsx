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
    color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    name: 'Agent 2: Data Retrieval',
    desc: 'Queries live orders, products, FAQs, and policies with strict authentication & ownership checks.',
    icon: Database,
    color: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    name: 'Agent 3: Action Execution',
    desc: 'Runs 7 validated backend tools: tickets, cancellations (with confirmation), returns & pending refunds.',
    icon: ShieldCheck,
    color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    name: 'Agent 4: Escalation Agent',
    desc: 'Detects anger, payment failures, or human requests and sends AI summaries to the Admin Queue.',
    icon: AlertTriangle,
    color: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  {
    name: 'Agent 5: Sales Assistant',
    desc: 'Matches budget & specs against real inventory, compares products, and suggests in-stock alternatives.',
    icon: Sparkles,
    color: 'bg-violet-50 text-violet-700 border-violet-200',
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
      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-22 grid lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
              <Bot className="w-4 h-4" />
              <span>Multi-Agent E-Commerce AI Platform</span>
              {health && (
                <span className="ml-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                  DB: {health.dbMode}
                </span>
              )}
            </div>

            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Support Smarter. <br />
              <span className="text-indigo-400">Shop Smarter.</span> Respond Faster.
            </h1>

            <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
              SupportX AI combines multi-marketplace price comparison (Bright Data) with Google ADK
              multi-agent orchestration for shopping recommendations, order tracking, and support escalation.
            </p>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/compare"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition shadow-lg shadow-indigo-600/30"
              >
                Compare Marketplace Prices <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/support"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold border border-white/15 transition"
              >
                AI Support Workspace
              </Link>
            </div>
          </div>

          {/* Live Architecture Preview Card */}
          <div className="bg-white/5 border border-white/10 rounded-3xl p-6 backdrop-blur space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-sm font-semibold text-white">5-Agent Orchestration Pipeline</span>
              <span className="text-xs text-emerald-400 font-medium">Policy & Ownership Guarded</span>
            </div>
            <div className="space-y-3">
              {AGENTS.map((a) => (
                <div key={a.name} className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/5">
                  <a.icon className="w-5 h-5 text-indigo-300 shrink-0 mt-0.5" />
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
            <h2 className="text-2xl font-bold text-slate-900">Featured Live Catalog</h2>
            <p className="text-sm text-slate-600">
              Real-time inventory queried directly by our Sales Assistant Agent.
            </p>
          </div>
          <Link to="/shop" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1">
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
            <h2 className="text-2xl font-bold text-slate-900">Recently Viewed Products</h2>
            <Link to="/wishlist" className="text-sm font-semibold text-indigo-600 hover:underline">
              Saved Wishlist
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recentlyViewed.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                to={`/products/${encodeURIComponent(item.id)}`}
                className="bg-white rounded-2xl border border-slate-200 p-4 hover:shadow-md hover:border-indigo-300 transition space-y-2"
              >
                <div className="aspect-[4/3] rounded-xl bg-slate-100 overflow-hidden">
                  {item.images[0] ? (
                    <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <p className="text-xs font-semibold uppercase text-indigo-600">{item.brand}</p>
                <p className="text-sm font-bold text-slate-900 line-clamp-2">{item.name}</p>
                <p className="text-base font-extrabold text-slate-900">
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
          <h2 className="text-2xl font-bold text-slate-900">Transparent Policies & FAQs</h2>
          <p className="text-sm text-slate-600">
            Grounded knowledge retrieved by Agent 2 with zero policy hallucinations.
          </p>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {faqs.map((faq) => (
            <div key={faq.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-2">
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                {faq.category}
              </span>
              <h3 className="font-semibold text-slate-900 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-1" />
                {faq.question}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
