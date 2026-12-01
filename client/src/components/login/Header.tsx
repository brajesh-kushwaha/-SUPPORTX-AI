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
                    '0 6px 20px rgba(139,44,245,0.28)',
                    '0 6px 26px rgba(6,214,232,0.4)',
                    '0 6px 20px rgba(139,44,245,0.28)',
                  ],
                }
          }
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
          className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] flex items-center justify-center text-white border border-white/60 shrink-0"
          aria-hidden="true"
        >
          <Bot className="w-5 h-5" />
        </motion.div>
        <div>
          <p className="text-base sm:text-lg font-extrabold tracking-tight text-[#101D3A] leading-none">
            SUPPORTX <span className="text-[#06D6E8]">AI</span>
          </p>
          <p className="text-[11px] sm:text-xs font-medium text-slate-600 mt-1">
            Support Smarter. Respond Faster.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <span className="hidden sm:inline text-xs sm:text-sm text-slate-600 font-medium">
          {isRegisterView ? 'Already have an account?' : "Don't have an account?"}
        </span>
        <button
          type="button"
          onClick={isRegisterView ? onSignInClick : onCreateAccountClick}
          className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full bg-white/85 hover:bg-white text-[#101D3A] border border-cyan-300/80 shadow-sm hover:shadow-[0_6px_20px_rgba(6,214,232,0.22)] backdrop-blur-md text-xs sm:text-sm font-semibold transition focus:outline-none focus:ring-2 focus:ring-cyan-400/50"
        >
          <span>{isRegisterView ? 'Sign In' : 'Create Account'}</span>
          <ArrowRight className="w-3.5 h-3.5 text-cyan-600" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
