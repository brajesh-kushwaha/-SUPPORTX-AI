export type DemoUserRole = 'customer' | 'support_agent' | 'admin';

export interface DemoAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  role: DemoUserRole;
  roleLabel: string;
  redirectTo: string;
  description: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'demo-customer-1',
    name: 'Aarav Sharma',
    email: 'aarav@customer.com',
    password: 'SupportX@123',
    role: 'customer',
    roleLabel: 'Customer',
    redirectTo: '/orders',
    description: 'Track orders, request returns, and chat with SupportX AI.',
  },
  {
    id: 'demo-agent-1',
    name: 'Rohan Verma',
    email: 'agent@supportx.ai',
    password: 'SupportX@123',
    role: 'support_agent',
    roleLabel: 'Support Agent',
    redirectTo: '/agent-dashboard',
    description: 'Handle escalated tickets, review summaries, and reply to shoppers.',
  },
  {
    id: 'demo-admin-1',
    name: 'Meera Kapoor',
    email: 'admin@supportx.ai',
    password: 'SupportX@123',
    role: 'admin',
    roleLabel: 'Business Admin',
    redirectTo: '/admin',
    description: 'Oversee analytics, approve refunds, and monitor support operations.',
  },
];

export type AuthViewMode = 'signin' | 'register' | 'forgot';
