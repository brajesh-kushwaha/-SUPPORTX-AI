import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/login/Header';
import { LoginForm } from '@/components/login/LoginForm';
import { AIChatWidget } from '@/components/login/AIChatWidget';
import { Futuristic3DBackground } from '@/components/login/Futuristic3DBackground';
import { AuthViewMode, DEMO_ACCOUNTS, DemoAccount } from '@/components/login/types';
import { useAuth } from '@/context/AuthContext';

const SIMULATED_USERS_KEY = 'supportx_simulated_accounts';

interface StoredSimulatedAccount {
  id: string;
  name: string;
  email: string;
  role: DemoAccount['role'];
  redirectTo: string;
}

function getRegisteredSimulatedAccounts(): StoredSimulatedAccount[] {
  try {
    const raw = localStorage.getItem(SIMULATED_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function LoginPage() {
  const navigate = useNavigate();
  const { login, loginSimulated } = useAuth();
  const [viewMode, setViewMode] = useState<AuthViewMode>('signin');
  const [rememberMe, setRememberMe] = useState(true);
  const [quickLoading, setQuickLoading] = useState(false);

  const completeSimulatedLogin = (
    userObj: { id: string; full_name: string; email: string; role: DemoAccount['role'] },
    redirectTo: string
  ) => {
    loginSimulated(userObj, rememberMe);
    navigate(redirectTo);
  };

  async function handleSignIn(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const signedInUser = await login(normalizedEmail, password, rememberMe);
      const matchedRole = DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === normalizedEmail);
      const dest =
        matchedRole?.redirectTo ||
        (signedInUser?.role === 'admin'
          ? '/admin'
          : signedInUser?.role === 'support_agent'
            ? '/agent-dashboard'
            : '/orders');
      navigate(dest);
      return;
    } catch (err: any) {
      // If backend returned an explicit auth rejection (401/403), surface it; otherwise allow offline/simulated fallback
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        throw new Error(err?.message || 'Invalid email or password.');
      }
    }

    const matchedDemo = DEMO_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === normalizedEmail
    );

    if (matchedDemo) {
      if (matchedDemo.password !== password) {
        throw new Error('Invalid password for this demo account. Hint: SupportX@123');
      }
      completeSimulatedLogin(
        {
          id: matchedDemo.id,
          full_name: matchedDemo.name,
          email: matchedDemo.email,
          role: matchedDemo.role,
        },
        matchedDemo.redirectTo
      );
      return;
    }

    const registered = getRegisteredSimulatedAccounts().find(
      (acc) => acc.email.toLowerCase() === normalizedEmail
    );
    if (registered && password.length >= 6) {
      completeSimulatedLogin(
        {
          id: registered.id,
          full_name: registered.name,
          email: registered.email,
          role: registered.role,
        },
        registered.redirectTo
      );
      return;
    }

    throw new Error(
      'Invalid credentials. Select one of the Demo Accounts below or create a new account.'
    );
  }

  async function handleCreateAccount(name: string, email: string, _password: string) {
    await new Promise((resolve) => window.setTimeout(resolve, 450));
    const normalizedEmail = email.trim().toLowerCase();

    if (DEMO_ACCOUNTS.some((acc) => acc.email.toLowerCase() === normalizedEmail)) {
      throw new Error('This email belongs to a built-in demo account. Please sign in instead.');
    }

    const newAccount: StoredSimulatedAccount = {
      id: `sim-${Date.now()}`,
      name,
      email: normalizedEmail,
      role: 'customer',
      redirectTo: '/orders',
    };

    try {
      const existing = getRegisteredSimulatedAccounts().filter(
        (acc) => acc.email.toLowerCase() !== normalizedEmail
      );
      localStorage.setItem(SIMULATED_USERS_KEY, JSON.stringify([...existing, newAccount]));
    } catch {
      // Ignore storage errors
    }

    completeSimulatedLogin(
      {
        id: newAccount.id,
        full_name: newAccount.name,
        email: newAccount.email,
        role: newAccount.role,
      },
      newAccount.redirectTo
    );
  }

  async function handleQuickDemoLogin(account: DemoAccount) {
    setQuickLoading(true);
    try {
      await login(account.email, account.password, rememberMe);
      navigate(account.redirectTo);
    } catch {
      completeSimulatedLogin(
        {
          id: account.id,
          full_name: account.name,
          email: account.email,
          role: account.role,
        },
        account.redirectTo
      );
    } finally {
      setQuickLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#F8FAFF] text-[#101D3A] flex flex-col">
      {/* Interactive Light White + Cyan Gradient 3D Background */}
      <Futuristic3DBackground />

      {/* Header */}
      <Header
        isRegisterView={viewMode === 'register'}
        onCreateAccountClick={() => setViewMode('register')}
        onSignInClick={() => setViewMode('signin')}
      />

      {/* Centered Glassmorphism Authentication Card */}
      <main
        className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 pt-4 pb-24 sm:pb-16"
        style={{ perspective: '1200px' }}
      >
        <div className="w-full max-w-md">
          <LoginForm
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            rememberMe={rememberMe}
            onRememberMeChange={setRememberMe}
            onSignIn={handleSignIn}
            onCreateAccount={handleCreateAccount}
            onQuickDemoLogin={handleQuickDemoLogin}
            quickLoading={quickLoading}
          />
        </div>
      </main>

      {/* Floating AI Shopping Assistant */}
      <AIChatWidget />
    </div>
  );
}

export default LoginPage;
