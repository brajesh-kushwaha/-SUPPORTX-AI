import { motion, useReducedMotion } from 'framer-motion';
import { Headphones, ShieldCheck, ShoppingBag, ArrowRight } from 'lucide-react';
import { DemoAccount } from './types';

interface DemoAccountCardProps {
  account: DemoAccount;
  onQuickLogin: (account: DemoAccount) => void;
  disabled?: boolean;
}

const ROLE_META: Record<
  DemoAccount['role'],
  { Icon: typeof ShoppingBag; badge: string; glow: string }
> = {
  customer: {
    Icon: ShoppingBag,
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/35',
    glow: 'hover:border-cyan-400/60 hover:shadow-cyan-500/20',
  },
  support_agent: {
    Icon: Headphones,
    badge: 'bg-purple-500/15 text-purple-300 border-purple-400/35',
    glow: 'hover:border-purple-400/60 hover:shadow-purple-500/20',
  },
  admin: {
    Icon: ShieldCheck,
    badge: 'bg-blue-500/15 text-blue-300 border-blue-400/35',
    glow: 'hover:border-blue-400/60 hover:shadow-blue-500/20',
  },
};

export function DemoAccountCard({ account, onQuickLogin, disabled }: DemoAccountCardProps) {
  const reduced = useReducedMotion();
  const meta = ROLE_META[account.role];
  const RoleIcon = meta.Icon;

  return (
    <motion.button
      type="button"
      disabled={disabled}
      onClick={() => onQuickLogin(account)}
      whileHover={reduced ? undefined : { y: -2, scale: 1.01 }}
      whileTap={reduced ? undefined : { scale: 0.99 }}
      className={`w-full text-left rounded-2xl bg-[#0B1732]/90 backdrop-blur-md border border-cyan-300/25 p-3.5 shadow-md shadow-slate-950/40 transition flex items-center justify-between gap-3 focus:outline-none focus:ring-2 focus:ring-cyan-400/40 disabled:opacity-50 ${meta.glow}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${meta.badge}`}
        >
          <RoleIcon className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-xs sm:text-sm font-bold text-white truncate">{account.roleLabel}</p>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${meta.badge}`}
            >
              Demo
            </span>
          </div>
          <p className="text-[11px] text-slate-300 truncate">
            {account.name} · {account.email}
          </p>
        </div>
      </div>

      <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 shrink-0">
        <span>Enter</span>
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </span>
    </motion.button>
  );
}
