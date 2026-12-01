import { useState, FormEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { Bot, Mail, User, ArrowRight, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { PasswordInput } from './PasswordInput';
import { DemoAccountCard } from './DemoAccountCard';
import { AuthViewMode, DEMO_ACCOUNTS, DemoAccount } from './types';

interface LoginFormProps {
  viewMode: AuthViewMode;
  onChangeViewMode: (mode: AuthViewMode) => void;
  rememberMe: boolean;
  onRememberMeChange: (checked: boolean) => void;
  onSignIn: (email: string, password: string) => Promise<void>;
  onCreateAccount: (name: string, email: string, password: string) => Promise<void>;
  onQuickDemoLogin: (account: DemoAccount) => void;
  quickLoading?: boolean;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({
  viewMode,
  onChangeViewMode,
  rememberMe,
  onRememberMeChange,
  onSignIn,
  onCreateAccount,
  onQuickDemoLogin,
  quickLoading,
}: LoginFormProps) {
  const reduced = useReducedMotion();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [nameError, setNameError] = useState('');
  const [formError, setFormError] = useState('');
  const [recoverySentTo, setRecoverySentTo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const springTiltX = useSpring(tiltX, { stiffness: 120, damping: 18 });
  const springTiltY = useSpring(tiltY, { stiffness: 120, damping: 18 });
  const cardRotateX = useTransform(springTiltY, [-0.5, 0.5], [2.5, -2.5]);
  const cardRotateY = useTransform(springTiltX, [-0.5, 0.5], [-2.5, 2.5]);

  const resetErrors = () => {
    setEmailError('');
    setPasswordError('');
    setNameError('');
    setFormError('');
  };

  const switchMode = (next: AuthViewMode) => {
    resetErrors();
    setRecoverySentTo('');
    onChangeViewMode(next);
  };

  async function handleSignInSubmit(e: FormEvent) {
    e.preventDefault();
    resetErrors();

    const trimmedEmail = email.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setPasswordError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await onSignIn(trimmedEmail, password);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    resetErrors();

    if (fullName.trim().length < 2) {
      setNameError('Please enter your full name (at least 2 characters).');
      return;
    }
    const trimmedEmail = email.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateAccount(fullName.trim(), trimmedEmail, password);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create demo account.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    resetErrors();
    const trimmedEmail = email.trim();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address to recover your account.');
      return;
    }
    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      setRecoverySentTo(trimmedEmail);
    }, 550);
  }

  return (
    <motion.div
      initial={reduced ? undefined : { opacity: 0, y: 24, scale: 0.97 }}
      animate={reduced ? undefined : { opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      style={reduced ? undefined : { rotateX: cardRotateX, rotateY: cardRotateY, transformStyle: 'preserve-3d' }}
      onMouseMove={(e) => {
        if (reduced) return;
        const rect = e.currentTarget.getBoundingClientRect();
        tiltX.set((e.clientX - rect.left) / rect.width - 0.5);
        tiltY.set((e.clientY - rect.top) / rect.height - 0.5);
      }}
      onMouseLeave={() => {
        tiltX.set(0);
        tiltY.set(0);
      }}
      className="relative w-full rounded-3xl bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] backdrop-blur-2xl border border-[rgba(0,210,255,0.45)] shadow-[0_24px_70px_-10px_rgba(0,210,255,0.34),0_14px_40px_-12px_rgba(16,29,58,0.48)] p-6 sm:p-8 transition-colors hover:border-[rgba(0,210,255,0.7)]"
    >
      {/* Top Glowing Hairline */}
      <div
        aria-hidden="true"
        className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/80 to-transparent"
      />

      {/* Top Card Branding */}
      <div className="flex flex-col items-center text-center mb-6">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] flex items-center justify-center text-white shadow-lg shadow-cyan-500/30 border border-white/25 mb-4">
          <Bot className="w-6 h-6" aria-hidden="true" />
        </div>

        {viewMode === 'signin' && (
          <>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Welcome Back
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
              Your AI-powered shopping assistant is waiting for you.
            </p>
          </>
        )}

        {viewMode === 'register' && (
          <>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Create Account
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
              Start comparing prices and tracking orders with SUPPORTX AI.
            </p>
          </>
        )}

        {viewMode === 'forgot' && (
          <>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Reset Password
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5">
              Enter your email for simulated password recovery.
            </p>
          </>
        )}
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200 text-xs font-medium"
        >
          {formError}
        </div>
      )}

      {/* SIGN IN FORM */}
      {viewMode === 'signin' && (
        <form onSubmit={handleSignInSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-semibold text-slate-200">
              Email Address
            </label>
            <div className="relative group">
              <Mail
                className="w-4 h-4 text-slate-400 group-focus-within:text-cyan-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none transition-colors"
                aria-hidden="true"
              />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                autoComplete="email"
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? 'login-email-error' : undefined}
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/60 border text-sm text-white placeholder:text-slate-400 transition focus:outline-none focus:bg-slate-950/85 focus:ring-2 ${
                  emailError
                    ? 'border-rose-400/70 focus:border-rose-400 focus:ring-rose-500/25'
                    : 'border-white/15 focus:border-cyan-400/70 focus:ring-cyan-400/25'
                }`}
              />
            </div>
            {emailError && (
              <p id="login-email-error" className="text-xs text-rose-400 font-medium">
                {emailError}
              </p>
            )}
          </div>

          <PasswordInput
            id="login-password"
            value={password}
            onChange={setPassword}
            error={passwordError}
          />

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => onRememberMeChange(e.target.checked)}
                className="w-4 h-4 rounded border-white/25 bg-slate-950 accent-[#06D6E8] focus:ring-cyan-400/40"
              />
              <span>Remember Me</span>
            </label>

            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 hover:underline focus:outline-none focus:ring-2 focus:ring-cyan-400/40 rounded"
            >
              Forgot Password?
            </button>
          </div>

          <motion.button
            type="submit"
            disabled={submitting}
            whileHover={reduced ? undefined : { scale: 1.015, y: -1 }}
            whileTap={reduced ? undefined : { scale: 0.99 }}
            style={{ backgroundImage: 'linear-gradient(90deg, #8B2CF5 0%, #4775FF 50%, #06D6E8 100%)' }}
            className="w-full py-3 px-4 rounded-xl text-white text-sm font-semibold shadow-[0_10px_28px_-4px_rgba(71,117,255,0.55),0_0_18px_rgba(6,214,232,0.35)] hover:shadow-[0_14px_34px_-4px_rgba(6,214,232,0.65)] hover:brightness-110 inline-flex items-center justify-center gap-2 transition disabled:opacity-60 disabled:pointer-events-none focus:outline-none focus:ring-2 focus:ring-cyan-400/60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </motion.button>

          <p className="text-center text-xs text-slate-300 pt-1">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={() => switchMode('register')}
              className="font-semibold text-cyan-300 hover:text-cyan-200 hover:underline focus:outline-none"
            >
              Create Account
            </button>
          </p>
        </form>
      )}

      {/* CREATE ACCOUNT FORM */}
      {viewMode === 'register' && (
        <form onSubmit={handleRegisterSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-200">
              Full Name
            </label>
            <div className="relative">
              <User
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="reg-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/60 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/25"
              />
            </div>
            {nameError && <p className="text-xs text-rose-400 font-medium">{nameError}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-200">
              Email Address
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="reg-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/60 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/25"
              />
            </div>
            {emailError && <p className="text-xs text-rose-400 font-medium">{emailError}</p>}
          </div>

          <PasswordInput
            id="reg-password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            placeholder="Create a password (min 6 chars)"
            error={passwordError}
          />

          <PasswordInput
            id="reg-confirm"
            label="Confirm Password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            placeholder="Re-enter your password"
          />

          <button
            type="submit"
            disabled={submitting}
            style={{ backgroundImage: 'linear-gradient(90deg, #8B2CF5 0%, #4775FF 50%, #06D6E8 100%)' }}
            className="w-full py-3 px-4 rounded-xl text-white text-sm font-semibold shadow-lg shadow-cyan-500/25 hover:brightness-110 inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                <span>Creating Account...</span>
              </>
            ) : (
              <>
                <span>Create Demo Account</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => switchMode('signin')}
            className="w-full text-center text-xs font-semibold text-slate-300 hover:text-cyan-300 inline-flex items-center justify-center gap-1 pt-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Back to Sign In
          </button>
        </form>
      )}

      {/* FORGOT PASSWORD FORM */}
      {viewMode === 'forgot' && (
        <form onSubmit={handleForgotSubmit} noValidate className="space-y-4">
          {recoverySentTo ? (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-100 text-xs space-y-1.5">
              <p className="font-bold inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Simulated Recovery Sent
              </p>
              <p>
                A simulated password reset link was prepared for <strong>{recoverySentTo}</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-slate-200">
                Email Address
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/60 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400/70 focus:ring-2 focus:ring-cyan-400/25"
                />
              </div>
              {emailError && <p className="text-xs text-rose-400 font-medium">{emailError}</p>}
            </div>
          )}

          {!recoverySentTo && (
            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundImage: 'linear-gradient(90deg, #8B2CF5 0%, #4775FF 50%, #06D6E8 100%)' }}
              className="w-full py-3 px-4 rounded-xl text-white text-sm font-semibold shadow-lg shadow-cyan-500/25 hover:brightness-110 inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <span>Send Recovery Link</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => switchMode('signin')}
            className="w-full text-center text-xs font-semibold text-slate-300 hover:text-cyan-300 inline-flex items-center justify-center gap-1 pt-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Back to Sign In
          </button>
        </form>
      )}

      {/* Continue with Demo Account */}
      <div className="mt-6 pt-5 border-t border-cyan-300/15 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Continue with Demo Account
          </p>
          <span className="text-[10px] text-cyan-300 font-medium">Simulated Auth</span>
        </div>

        <div className="space-y-2.5">
          {DEMO_ACCOUNTS.filter((account) => account.role !== 'admin').map((account) => (
            <DemoAccountCard
              key={account.id}
              account={account}
              disabled={quickLoading}
              onQuickLogin={onQuickDemoLogin}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}
