import { motion, useReducedMotion } from 'framer-motion';
import { Bot, ArrowRight } from 'lucide-react';

interface HeaderProps {
  isRegisterView: boolean;
  onCreateAccountClick: () => void;
  onSignInClick: () => void;
}

export function Header({ isRegisterView, onCreateAccountClick, onSignInClick }: HeaderProps) {
  const reduced = useReducedMotion();

  return (
    <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <motion.div
          animate={
            reduced
              ? undefined
              : {
                  boxShadow: [
                    '0 0 18px rgba(168,85,247,0.45)',
                    '0 0 28px rgba(34,211,238,0.65)',
                    '0 0 18px rgba(168,85,247,0.45)',
                  ],
                }
          }
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white border border-white/20 shrink-0"
          aria-hidden="true"
        >
          <Bot className="w-5 h-5" />
        </motion.div>
        <div>
          <p className="text-base sm:text-lg font-extrabold tracking-tight text-white drop-shadow-[0_0_12px_rgba(168,85,247,0.5)] leading-none">
            SUPPORTX <span className="text-cyan-400">AI</span>
          </p>
          <p className="text-[11px] sm:text-xs font-medium text-slate-300 mt-1">
            Support Smarter. Respond Faster.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <span className="hidden sm:inline text-xs sm:text-sm text-slate-300">
          {isRegisterView ? 'Already have an account?' : "Don't have an account?"}
        </span>
        <button
          type="button"
          onClick={isRegisterView ? onSignInClick : onCreateAccountClick}
          className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 backdrop-blur-md text-xs sm:text-sm font-semibold transition hover:border-cyan-400/60 focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
        >
          <span>{isRegisterView ? 'Sign In' : 'Create Account'}</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
