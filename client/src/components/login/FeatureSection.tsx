import { Bot, PackageSearch, Sparkles, Headphones } from 'lucide-react';

const FEATURES = [
  {
    title: 'AI-Powered Customer Support',
    description: 'Instant answers for policies, returns, and order questions 24/7.',
    icon: Bot,
    accent: 'text-purple-600 bg-purple-50 border-purple-200',
  },
  {
    title: 'Real-Time Order Tracking',
    description: 'Check live delivery progress, carrier details, and shipment ETAs.',
    icon: PackageSearch,
    accent: 'text-cyan-600 bg-[#DDFBFF] border-cyan-200',
  },
  {
    title: 'Smart Product Recommendations',
    description: 'Personalized shopping picks tailored to budget and preferences.',
    icon: Sparkles,
    accent: 'text-blue-600 bg-[#E5F0FF] border-blue-200',
  },
  {
    title: 'Human Agent Escalation',
    description: 'Seamless handoff with full context when complex issues arise.',
    icon: Headphones,
    accent: 'text-[#101D3A] bg-cyan-50 border-cyan-200',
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
            className="bg-white/90 backdrop-blur-sm rounded-2xl border border-cyan-200/80 p-4 shadow-[0_8px_24px_rgba(6,214,232,0.08)] hover:border-cyan-400 transition"
          >
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center mb-3 ${accent}`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
            </div>
            <h3 className="text-sm font-bold text-[#101D3A] leading-snug">{title}</h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
