import { Bot, PackageSearch, Sparkles, Headphones } from 'lucide-react';

const FEATURES = [
  {
    title: 'AI-Powered Customer Support',
    description: 'Instant answers for policies, returns, and order questions 24/7.',
    icon: Bot,
    accent: 'text-purple-600 bg-purple-50 border-purple-100',
  },
  {
    title: 'Real-Time Order Tracking',
    description: 'Check live delivery progress, carrier details, and shipment ETAs.',
    icon: PackageSearch,
    accent: 'text-cyan-600 bg-cyan-50 border-cyan-100',
  },
  {
    title: 'Smart Product Recommendations',
    description: 'Personalized shopping picks tailored to budget and preferences.',
    icon: Sparkles,
    accent: 'text-violet-600 bg-violet-50 border-violet-100',
  },
  {
    title: 'Human Agent Escalation',
    description: 'Seamless handoff with full context when complex issues arise.',
    icon: Headphones,
    accent: 'text-indigo-600 bg-indigo-50 border-indigo-100',
  },
];

export function FeatureSection() {
  return (
    <section
      aria-label="SUPPORTX AI Features"
      className="w-full max-w-5xl mx-auto px-4 sm:px-6 pb-20 sm:pb-14 pt-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {FEATURES.map(({ title, description, icon: Icon, accent }) => (
          <div
            key={title}
            className="bg-white/85 backdrop-blur-sm rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition"
          >
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center mb-3 ${accent}`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 leading-snug">{title}</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
