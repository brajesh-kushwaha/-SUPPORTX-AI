import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  MessageSquare,
  Activity,
  DollarSign,
  Package,
  Ticket,
  Send,
  Users,
  ShoppingBag,
  Smile,
  TrendingUp,
  RefreshCw,
  Calendar,
  Clock,
  CheckCheck,
  Hourglass,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { SIMULATED_ORDERS_KEY } from '../components/OrderProductModal';

const PIE_COLORS = ['#06D6E8', '#4775FF', '#8B2CF5', '#101D3A', '#38BDF8'];

const DATE_RANGE_OPTIONS = [
  { id: '7d', label: 'Last 7 Days', comparison: 'vs previous 7 days' },
  { id: '30d', label: 'Last 30 Days', comparison: 'vs previous 30 days' },
  { id: '90d', label: 'Last 90 Days', comparison: 'vs previous 90 days' },
  { id: '1y', label: 'Last 12 Months', comparison: 'vs previous year' },
];

const ANALYTICS_PRESETS = {
  '7d': {
    customers: 318,
    customersChange: '+8.4%',
    baseOrders: 94,
    ordersChange: '+11.2%',
    baseRevenue: 184500,
    revenueChange: '+14.8%',
    satisfaction: 96.8,
    satisfactionChange: '+1.2%',
    support: {
      totalTickets: 42,
      resolvedTickets: 36,
      pendingTickets: 6,
      avgResponseTime: '1m 42s',
      avgResolutionTime: '3.4 hrs',
      satisfactionRate: '96.8%',
    },
    revenueSeries: [
      { label: 'Mon', revenue: 21400 },
      { label: 'Tue', revenue: 24900 },
      { label: 'Wed', revenue: 19800 },
      { label: 'Thu', revenue: 28600 },
      { label: 'Fri', revenue: 31200 },
      { label: 'Sat', revenue: 33100 },
      { label: 'Sun', revenue: 25500 },
    ],
    ordersSeries: [
      { label: 'Mon', orders: 11 },
      { label: 'Tue', orders: 13 },
      { label: 'Wed', orders: 10 },
      { label: 'Thu', orders: 15 },
      { label: 'Fri', orders: 16 },
      { label: 'Sat', orders: 17 },
      { label: 'Sun', orders: 12 },
    ],
    customerActivitySeries: [
      { label: 'Mon', activeUsers: 112, aiSessions: 68 },
      { label: 'Tue', activeUsers: 134, aiSessions: 82 },
      { label: 'Wed', activeUsers: 121, aiSessions: 74 },
      { label: 'Thu', activeUsers: 158, aiSessions: 96 },
      { label: 'Fri', activeUsers: 176, aiSessions: 112 },
      { label: 'Sat', activeUsers: 192, aiSessions: 125 },
      { label: 'Sun', activeUsers: 164, aiSessions: 99 },
    ],
    ticketStatusSeries: [
      { name: 'Resolved', value: 28 },
      { name: 'In Progress', value: 8 },
      { name: 'Open', value: 4 },
      { name: 'Escalated', value: 2 },
    ],
  },
  '30d': {
    customers: 1284,
    customersChange: '+14.6%',
    baseOrders: 412,
    ordersChange: '+18.3%',
    baseRevenue: 786400,
    revenueChange: '+21.4%',
    satisfaction: 96.4,
    satisfactionChange: '+2.1%',
    support: {
      totalTickets: 164,
      resolvedTickets: 141,
      pendingTickets: 23,
      avgResponseTime: '1m 54s',
      avgResolutionTime: '4.1 hrs',
      satisfactionRate: '96.4%',
    },
    revenueSeries: [
      { label: 'Wk 1', revenue: 162000 },
      { label: 'Wk 2', revenue: 189500 },
      { label: 'Wk 3', revenue: 204200 },
      { label: 'Wk 4', revenue: 230700 },
    ],
    ordersSeries: [
      { label: 'Wk 1', orders: 86 },
      { label: 'Wk 2', orders: 98 },
      { label: 'Wk 3', orders: 109 },
      { label: 'Wk 4', orders: 119 },
    ],
    customerActivitySeries: [
      { label: 'Wk 1', activeUsers: 410, aiSessions: 265 },
      { label: 'Wk 2', activeUsers: 468, aiSessions: 312 },
      { label: 'Wk 3', activeUsers: 525, aiSessions: 368 },
      { label: 'Wk 4', activeUsers: 590, aiSessions: 418 },
    ],
    ticketStatusSeries: [
      { name: 'Resolved', value: 118 },
      { name: 'In Progress', value: 23 },
      { name: 'Open', value: 15 },
      { name: 'Escalated', value: 8 },
    ],
  },
  '90d': {
    customers: 3490,
    customersChange: '+24.1%',
    baseOrders: 1196,
    ordersChange: '+19.7%',
    baseRevenue: 2248000,
    revenueChange: '+26.2%',
    satisfaction: 95.9,
    satisfactionChange: '+1.8%',
    support: {
      totalTickets: 468,
      resolvedTickets: 412,
      pendingTickets: 56,
      avgResponseTime: '2m 08s',
      avgResolutionTime: '4.6 hrs',
      satisfactionRate: '95.9%',
    },
    revenueSeries: [
      { label: 'Month 1', revenue: 642000 },
      { label: 'Month 2', revenue: 758000 },
      { label: 'Month 3', revenue: 848000 },
    ],
    ordersSeries: [
      { label: 'Month 1', orders: 348 },
      { label: 'Month 2', orders: 402 },
      { label: 'Month 3', orders: 446 },
    ],
    customerActivitySeries: [
      { label: 'Month 1', activeUsers: 1180, aiSessions: 740 },
      { label: 'Month 2', activeUsers: 1390, aiSessions: 910 },
      { label: 'Month 3', activeUsers: 1620, aiSessions: 1125 },
    ],
    ticketStatusSeries: [
      { name: 'Resolved', value: 356 },
      { name: 'In Progress', value: 56 },
      { name: 'Open', value: 38 },
      { name: 'Escalated', value: 18 },
    ],
  },
  '1y': {
    customers: 12460,
    customersChange: '+34.5%',
    baseOrders: 4680,
    ordersChange: '+29.4%',
    baseRevenue: 8940000,
    revenueChange: '+38.1%',
    satisfaction: 96.2,
    satisfactionChange: '+3.0%',
    support: {
      totalTickets: 1820,
      resolvedTickets: 1654,
      pendingTickets: 166,
      avgResponseTime: '2m 15s',
      avgResolutionTime: '4.8 hrs',
      satisfactionRate: '96.2%',
    },
    revenueSeries: [
      { label: 'Q1', revenue: 1780000 },
      { label: 'Q2', revenue: 2120000 },
      { label: 'Q3', revenue: 2390000 },
      { label: 'Q4', revenue: 2650000 },
    ],
    ordersSeries: [
      { label: 'Q1', orders: 940 },
      { label: 'Q2', orders: 1120 },
      { label: 'Q3', orders: 1240 },
      { label: 'Q4', orders: 1380 },
    ],
    customerActivitySeries: [
      { label: 'Q1', activeUsers: 3200, aiSessions: 2100 },
      { label: 'Q2', activeUsers: 3890, aiSessions: 2640 },
      { label: 'Q3', activeUsers: 4450, aiSessions: 3120 },
      { label: 'Q4', activeUsers: 5180, aiSessions: 3740 },
    ],
    ticketStatusSeries: [
      { name: 'Resolved', value: 1480 },
      { name: 'In Progress', value: 174 },
      { name: 'Open', value: 112 },
      { name: 'Escalated', value: 54 },
    ],
  },
};

const SAMPLE_RECENT_ACTIVITIES = [
  {
    id: 'act-1',
    customerName: 'Aarav Sharma',
    activity: 'Ordered boAt Rockerz 550 ANC Headphones (SX-2026-1001)',
    date: '01 Dec 2026, 08:45 PM',
    status: 'shipped',
  },
  {
    id: 'act-2',
    customerName: 'Priya Nair',
    activity: 'Raised payment verification ticket TKT-2026-5001',
    date: '01 Dec 2026, 07:15 PM',
    status: 'escalated',
  },
  {
    id: 'act-3',
    customerName: 'Kabir Mehta',
    activity: 'AI Assistant resolved delivery ETA inquiry in 48 seconds',
    date: '01 Dec 2026, 05:30 PM',
    status: 'resolved',
  },
  {
    id: 'act-4',
    customerName: 'Ananya Iyer',
    activity: 'Delivered Amazfit GTS 4 Mini Smart Watch (SX-2026-1002)',
    date: '30 Nov 2026, 04:12 PM',
    status: 'delivered',
  },
  {
    id: 'act-5',
    customerName: 'Vikram Joshi',
    activity: 'Return inspection initiated for Sony WH-CH720N',
    date: '29 Nov 2026, 11:20 AM',
    status: 'in_progress',
  },
];

function readLocalOrdersCountAndRevenue() {
  try {
    const raw = localStorage.getItem(SIMULATED_ORDERS_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return { orders: [], revenue: 0 };
    const revenue = list.reduce((sum, item) => sum + Number(item.total_amount || 0), 0);
    return { orders: list, revenue };
  } catch {
    return { orders: [], revenue: 0 };
  }
}

const SIMULATED_ADMIN_DATA = {
  analytics: {
    kpis: { escalatedTickets: 1, pendingApprovals: 1, totalRevenue: 12297, aiActionsExecuted: 18 },
    charts: {
      ticketsByStatus: [
        { name: 'escalated', value: 1 },
        { name: 'in_progress', value: 2 },
        { name: 'resolved', value: 5 },
      ],
      ticketsByCategory: [
        { name: 'payment_issue', value: 2 },
        { name: 'order_tracking', value: 4 },
        { name: 'return_request', value: 2 },
      ],
      ordersByStatus: [
        { name: 'shipped', value: 1 },
        { name: 'delivered', value: 1 },
        { name: 'confirmed', value: 1 },
        { name: 'placed', value: 1 },
      ],
      agentActivity: [
        { name: 'Customer Understanding', value: 8 },
        { name: 'Data Retrieval', value: 5 },
        { name: 'Sales Assistant', value: 3 },
        { name: 'Escalation Agent', value: 2 },
      ],
    },
  },
  tickets: [
    {
      id: 'sim-tkt-1',
      ticket_number: 'TKT-2026-5001',
      subject: 'Payment failed but amount debited for SX-2026-1004',
      description: 'Customer reports debit card charged ₹8,990 while order shows payment failed.',
      priority: 'urgent',
      status: 'escalated',
      customer_name: 'Priya Nair',
      customer_email: 'priya@customer.com',
      order_number: 'SX-2026-1004',
      ai_summary: 'Customer reported payment failure on order SX-2026-1004 (₹8,990). Escalated for finance verification.',
      escalation_reason: 'Payment failure & potential double-charge',
    },
  ],
  requests: [
    {
      id: 'sim-req-1',
      request_number: 'RFD-2026-3001',
      request_type: 'refund',
      status: 'pending_approval',
      customer_name: 'Aarav Sharma',
      order_number: 'SX-2026-1002',
      amount: 6999,
      reason: 'Watch strap clasp feels loose on arrival',
    },
  ],
  logs: [
    {
      id: 'sim-log-1',
      agent_name: 'Escalation Agent',
      action_name: 'escalateToHuman',
      output_summary: 'Created TKT-2026-5001 for SX-2026-1004',
      status: 'escalated',
      created_at: new Date().toISOString(),
    },
  ],
};

function AnalyticsDashboardView({
  dateRange,
  onDateRangeChange,
  onRefresh,
  refreshing,
  lastUpdated,
  hasLiveData,
  analytics,
  tickets,
  userOrders,
  userTickets,
  user,
  isStaff,
}) {
  const preset = ANALYTICS_PRESETS[dateRange] || ANALYTICS_PRESETS['30d'];
  const rangeMeta = DATE_RANGE_OPTIONS.find((item) => item.id === dateRange) || DATE_RANGE_OPTIONS[1];
  const localOrdersInfo = useMemo(() => readLocalOrdersCountAndRevenue(), [lastUpdated]);

  const liveOrdersCount = isStaff
    ? Number(analytics?.kpis?.totalOrders || 0)
    : userOrders.length + localOrdersInfo.orders.length;

  const liveRevenueAmount = isStaff
    ? Number(analytics?.kpis?.totalRevenue || 0)
    : userOrders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0) + localOrdersInfo.revenue;

  const totalOrdersDisplay = preset.baseOrders + liveOrdersCount;
  const totalRevenueDisplay = preset.baseRevenue + liveRevenueAmount;

  const liveTicketsList = isStaff ? tickets : userTickets;
  const liveResolvedCount = liveTicketsList.filter((t) =>
    ['resolved', 'closed'].includes((t.status || '').toLowerCase())
  ).length;
  const livePendingCount = liveTicketsList.filter((t) =>
    ['open', 'in_progress', 'escalated'].includes((t.status || '').toLowerCase())
  ).length;

  const totalTicketsDisplay = preset.support.totalTickets + liveTicketsList.length;
  const resolvedTicketsDisplay = preset.support.resolvedTickets + liveResolvedCount;
  const pendingTicketsDisplay = preset.support.pendingTickets + livePendingCount;

  const pieData = useMemo(() => {
    if (isStaff && analytics?.charts?.ticketsByStatus?.length) {
      return analytics.charts.ticketsByStatus.map((item) => ({
        name: String(item.name || '').replaceAll('_', ' '),
        value: Number(item.value || 0),
      }));
    }
    if (liveTicketsList.length > 0) {
      const counts = preset.ticketStatusSeries.map((entry) => ({ ...entry }));
      liveTicketsList.forEach((t) => {
        const s = (t.status || 'open').toLowerCase();
        const targetName =
          s === 'resolved' || s === 'closed'
            ? 'Resolved'
            : s === 'in_progress'
              ? 'In Progress'
              : s === 'escalated'
                ? 'Escalated'
                : 'Open';
        const match = counts.find((c) => c.name === targetName);
        if (match) match.value += 1;
      });
      return counts;
    }
    return preset.ticketStatusSeries;
  }, [isStaff, analytics, liveTicketsList, preset.ticketStatusSeries]);

  const revenueChartData = useMemo(() => {
    if (!liveRevenueAmount) return preset.revenueSeries;
    return preset.revenueSeries.map((point, index) =>
      index === preset.revenueSeries.length - 1
        ? { ...point, revenue: point.revenue + liveRevenueAmount }
        : point
    );
  }, [preset.revenueSeries, liveRevenueAmount]);

  const ordersChartData = useMemo(() => {
    if (!liveOrdersCount) return preset.ordersSeries;
    return preset.ordersSeries.map((point, index) =>
      index === preset.ordersSeries.length - 1
        ? { ...point, orders: point.orders + liveOrdersCount }
        : point
    );
  }, [preset.ordersSeries, liveOrdersCount]);

  const recentActivityRows = useMemo(() => {
    const dynamicRows = [];

    localOrdersInfo.orders.slice(0, 3).forEach((ord, idx) => {
      dynamicRows.push({
        id: `local-ord-${ord.id || idx}`,
        customerName: user?.full_name || 'Aarav Sharma',
        activity: `Placed order ${ord.order_number || 'SX-2026'} for ${ord.product_name || 'Product'}`,
        date: ord.created_at
          ? new Date(ord.created_at).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Just now',
        status: ord.order_status || 'placed',
      });
    });

    userOrders.slice(0, 3).forEach((ord, idx) => {
      dynamicRows.push({
        id: `api-ord-${ord.id || idx}`,
        customerName: user?.full_name || 'Customer',
        activity: `Order ${ord.order_number} (₹${Number(ord.total_amount || 0).toLocaleString('en-IN')})`,
        date: ord.created_at
          ? new Date(ord.created_at).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Recent',
        status: ord.status || 'confirmed',
      });
    });

    liveTicketsList.slice(0, 3).forEach((tkt, idx) => {
      dynamicRows.push({
        id: `tkt-${tkt.id || idx}`,
        customerName: tkt.customer_name || user?.full_name || 'Customer',
        activity: `Support ticket ${tkt.ticket_number}: ${tkt.subject}`,
        date: tkt.created_at
          ? new Date(tkt.created_at).toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })
          : 'Recent',
        status: tkt.status || 'open',
      });
    });

    const combined = [...dynamicRows, ...SAMPLE_RECENT_ACTIVITIES];
    return combined.slice(0, 6);
  }, [localOrdersInfo.orders, userOrders, liveTicketsList, user]);

  const statCards = [
    {
      title: 'Total Customers',
      value: preset.customers.toLocaleString('en-IN'),
      change: preset.customersChange,
      comparison: rangeMeta.comparison,
      icon: Users,
      iconBg: 'from-[#06D6E8]/15 to-[#4775FF]/15 text-[#0891B2]',
    },
    {
      title: 'Total Orders',
      value: totalOrdersDisplay.toLocaleString('en-IN'),
      change: preset.ordersChange,
      comparison: rangeMeta.comparison,
      icon: ShoppingBag,
      iconBg: 'from-[#4775FF]/15 to-[#8B2CF5]/15 text-[#4775FF]',
    },
    {
      title: 'Total Revenue',
      value: `₹${totalRevenueDisplay.toLocaleString('en-IN')}`,
      change: preset.revenueChange,
      comparison: rangeMeta.comparison,
      icon: DollarSign,
      iconBg: 'from-[#06D6E8]/15 to-[#8B2CF5]/15 text-[#0891B2]',
    },
    {
      title: 'Customer Satisfaction',
      value: `${preset.satisfaction}%`,
      change: preset.satisfactionChange,
      comparison: rangeMeta.comparison,
      icon: Smile,
      iconBg: 'from-[#8B2CF5]/15 to-[#06D6E8]/15 text-[#8B2CF5]',
    },
  ];

  const supportMetrics = [
    {
      label: 'Total Support Tickets',
      value: totalTicketsDisplay.toLocaleString('en-IN'),
      sublabel: rangeMeta.label,
      icon: Ticket,
      accent: 'text-[#4775FF] bg-[#E5F0FF]',
    },
    {
      label: 'Resolved Tickets',
      value: resolvedTicketsDisplay.toLocaleString('en-IN'),
      sublabel: `${Math.round((resolvedTicketsDisplay / Math.max(totalTicketsDisplay, 1)) * 100)}% resolution rate`,
      icon: CheckCheck,
      accent: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Pending Tickets',
      value: pendingTicketsDisplay.toLocaleString('en-IN'),
      sublabel: 'Awaiting closure',
      icon: Hourglass,
      accent: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Average Response Time',
      value: preset.support.avgResponseTime,
      sublabel: 'AI + Human first reply',
      icon: Clock,
      accent: 'text-[#0891B2] bg-[#DDFBFF]',
    },
    {
      label: 'Average Resolution Time',
      value: preset.support.avgResolutionTime,
      sublabel: 'End-to-end SLA target: 6 hrs',
      icon: Activity,
      accent: 'text-[#8B2CF5] bg-purple-50',
    },
    {
      label: 'Customer Satisfaction Rate',
      value: preset.support.satisfactionRate,
      sublabel: 'Post-support CSAT score',
      icon: Sparkles,
      accent: 'text-[#101D3A] bg-[#F8FAFF]',
    },
  ];

  return (
    <div className="space-y-6">
      {/* A. Page Header */}
      <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-cyan-200/80 shadow-sm shadow-cyan-500/5 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101D3A]">
              Analytics Dashboard
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#DDFBFF] text-[#0891B2] border border-cyan-200">
              <span className="w-1.5 h-1.5 rounded-full bg-[#06D6E8]" />
              {hasLiveData ? 'Live + Sample Data' : 'Sample / Demo Data'}
            </span>
          </div>
          <p className="text-sm text-slate-600">
            Monitor customer support and shopping performance.
          </p>
          <p className="text-[11px] text-slate-400">
            Last synced: {lastUpdated.toLocaleTimeString('en-IN')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 bg-[#F8FAFF] border border-cyan-200/80 rounded-xl px-3 py-2 text-xs font-medium text-[#101D3A]">
            <Calendar className="w-4 h-4 text-[#0891B2] shrink-0" />
            <select
              aria-label="Date range filter"
              value={dateRange}
              onChange={(e) => onDateRangeChange(e.target.value)}
              className="bg-transparent focus:outline-none font-semibold text-[#101D3A] cursor-pointer"
            >
              {DATE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 disabled:opacity-70 text-white text-xs font-semibold shadow-sm shadow-cyan-500/20 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* B. Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="bg-white rounded-2xl border border-cyan-200/80 shadow-sm shadow-cyan-500/5 p-5 space-y-3 hover:border-cyan-300 transition"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {card.title}
                  </p>
                  <p className="text-2xl font-extrabold text-[#101D3A]">{card.value}</p>
                </div>
                <div
                  className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.iconBg} border border-cyan-200/70 flex items-center justify-center shrink-0`}
                >
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs pt-1 border-t border-cyan-100/80">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  <TrendingUp className="w-3 h-3" />
                  {card.change}
                </span>
                <span className="text-slate-500">{card.comparison}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* C. Charts and Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Revenue Overview – Line Chart */}
        <div className="bg-white rounded-2xl border border-cyan-200/80 shadow-sm shadow-cyan-500/5 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-[#101D3A] text-base">Revenue Overview</h2>
              <p className="text-xs text-slate-500">Paid order revenue trend ({rangeMeta.label})</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#DDFBFF] text-[#0891B2]">
              Line Chart
            </span>
          </div>
          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={revenueChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#475569' }}
                  tickFormatter={(val) => `₹${Math.round(Number(val) / 1000)}k`}
                />
                <Tooltip
                  formatter={(val) => [`₹${Number(val).toLocaleString('en-IN')}`, 'Revenue']}
                  contentStyle={{ borderRadius: '12px', borderColor: '#A5F3FC' }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#06D6E8"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#4775FF', strokeWidth: 2, stroke: '#FFFFFF' }}
                  activeDot={{ r: 6, fill: '#8B2CF5' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Orders Overview – Bar Chart */}
        <div className="bg-white rounded-2xl border border-cyan-200/80 shadow-sm shadow-cyan-500/5 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-[#101D3A] text-base">Orders Overview</h2>
              <p className="text-xs text-slate-500">Completed & active orders ({rangeMeta.label})</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#E5F0FF] text-[#4775FF]">
              Bar Chart
            </span>
          </div>
          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ordersChartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  formatter={(val) => [val, 'Orders']}
                  contentStyle={{ borderRadius: '12px', borderColor: '#BFDBFE' }}
                />
                <Bar dataKey="orders" fill="#4775FF" radius={[8, 8, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Customer Activity – Area Chart */}
        <div className="bg-white rounded-2xl border border-cyan-200/80 shadow-sm shadow-cyan-500/5 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-[#101D3A] text-base">Customer Activity</h2>
              <p className="text-xs text-slate-500">Active shoppers & AI assistant sessions</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-purple-50 text-[#8B2CF5]">
              Area Chart
            </span>
          </div>
          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={preset.customerActivitySeries}
                margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="customerActiveFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06D6E8" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06D6E8" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="aiSessionFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B2CF5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#8B2CF5" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#A5F3FC' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="activeUsers"
                  name="Active Customers"
                  stroke="#06D6E8"
                  strokeWidth={2.5}
                  fill="url(#customerActiveFill)"
                />
                <Area
                  type="monotone"
                  dataKey="aiSessions"
                  name="AI Chat Sessions"
                  stroke="#8B2CF5"
                  strokeWidth={2}
                  fill="url(#aiSessionFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Support Tickets Status – Pie Chart */}
        <div className="bg-white rounded-2xl border border-cyan-200/80 shadow-sm shadow-cyan-500/5 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-[#101D3A] text-base">Support Tickets Status</h2>
              <p className="text-xs text-slate-500">Ticket resolution breakdown ({rangeMeta.label})</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#DDFBFF] text-[#0891B2]">
              Pie Chart
            </span>
          </div>
          <div className="h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={50}
                  outerRadius={88}
                  paddingAngle={3}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {pieData.map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#A5F3FC' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* D. Customer Support Analytics */}
      <div className="bg-white rounded-2xl border border-cyan-200/80 shadow-sm shadow-cyan-500/5 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#101D3A]">Customer Support Analytics</h2>
            <p className="text-xs text-slate-500">
              SLA response velocity, ticket resolution pipeline, and CSAT insights.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 bg-[#F8FAFF] border border-cyan-200/70 px-3 py-1 rounded-lg">
            {rangeMeta.label}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {supportMetrics.map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.label}
                className="p-4 rounded-xl bg-[#F8FAFF] border border-cyan-200/70 flex items-center gap-3.5"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${metric.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-500">{metric.label}</p>
                  <p className="text-xl font-bold text-[#101D3A] leading-tight mt-0.5">
                    {metric.value}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate mt-0.5">{metric.sublabel}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* E. Recent Activity */}
      <div className="bg-white rounded-2xl border border-cyan-200/80 shadow-sm shadow-cyan-500/5 overflow-hidden">
        <div className="p-5 sm:px-6 border-b border-cyan-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#101D3A]">Recent Activity</h2>
            <p className="text-xs text-slate-500">
              Latest customer orders, AI resolutions, and support ticket updates.
            </p>
          </div>
          <span className="text-xs font-semibold text-[#0891B2] bg-[#DDFBFF] px-2.5 py-1 rounded-lg">
            Showing {recentActivityRows.length} recent events
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#F8FAFF] border-b border-cyan-200/80 text-slate-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-5 font-semibold">Customer Name</th>
                <th className="py-3.5 px-5 font-semibold">Activity</th>
                <th className="py-3.5 px-5 font-semibold">Date</th>
                <th className="py-3.5 px-5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-100">
              {recentActivityRows.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAFF]/80 transition">
                  <td className="py-3.5 px-5 font-semibold text-[#101D3A] whitespace-nowrap">
                    {row.customerName}
                  </td>
                  <td className="py-3.5 px-5 text-slate-700">{row.activity}</td>
                  <td className="py-3.5 px-5 text-slate-500 whitespace-nowrap">{row.date}</td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <StatusBadge status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const { user, isStaff } = useAuth();
  const location = useLocation();
  const isAnalyticsRoute = location.pathname === '/analytics';

  const [tab, setTab] = useState(isAnalyticsRoute ? 'analytics' : 'tickets'); // tickets | approvals | analytics | logs
  const [dateRange, setDateRange] = useState('30d');
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(() => new Date());
  const [hasLiveData, setHasLiveData] = useState(false);

  const [analytics, setAnalytics] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [requests, setRequests] = useState([]);
  const [logs, setLogs] = useState([]);
  const [userOrders, setUserOrders] = useState([]);
  const [userTickets, setUserTickets] = useState([]);

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [ticketDetail, setTicketDetail] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('in_progress');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (isAnalyticsRoute) {
      setTab('analytics');
    }
  }, [isAnalyticsRoute]);

  const loadAll = useCallback(async () => {
    const localOrders = readLocalOrdersCountAndRevenue().orders;

    if (!user) {
      setHasLiveData(localOrders.length > 0);
      return;
    }

    if (!isStaff) {
      if (user.isSimulated) {
        setHasLiveData(localOrders.length > 0);
        return;
      }
      try {
        const [ordRes, tktRes] = await Promise.all([api.get('/orders'), api.get('/tickets')]);
        const ordList = ordRes.data?.orders || [];
        const tktList = tktRes.data?.tickets || [];
        setUserOrders(ordList);
        setUserTickets(tktList);
        setHasLiveData(ordList.length > 0 || tktList.length > 0 || localOrders.length > 0);
      } catch {
        setHasLiveData(localOrders.length > 0);
      }
      return;
    }

    if (user.isSimulated) {
      setAnalytics(SIMULATED_ADMIN_DATA.analytics);
      setTickets(SIMULATED_ADMIN_DATA.tickets);
      setRequests(SIMULATED_ADMIN_DATA.requests);
      setLogs(SIMULATED_ADMIN_DATA.logs);
      setHasLiveData(localOrders.length > 0);
      return;
    }

    try {
      const [an, tk, rq, lg] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/tickets'),
        api.get('/admin/requests'),
        api.get('/admin/audit-logs'),
      ]);
      setAnalytics(an.data);
      setTickets(tk.data.tickets || []);
      setRequests(rq.data.requests || []);
      setLogs(lg.data.logs || []);
      setHasLiveData(true);
    } catch {
      setAnalytics(SIMULATED_ADMIN_DATA.analytics);
      setTickets(SIMULATED_ADMIN_DATA.tickets);
      setRequests(SIMULATED_ADMIN_DATA.requests);
      setLogs(SIMULATED_ADMIN_DATA.logs);
      setHasLiveData(localOrders.length > 0);
    }
  }, [user, isStaff]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleRefresh() {
    setRefreshing(true);
    await loadAll();
    setLastUpdated(new Date());
    setRefreshing(false);
  }

  async function openTicket(ticket) {
    setSelectedTicket(ticket);
    setReplyStatus(ticket.status === 'escalated' ? 'in_progress' : ticket.status);
    if (user?.isSimulated) {
      setTicketDetail({
        ticket,
        order: { order_number: ticket.order_number || 'SX-2026-1004', total_amount: 8990, status: 'placed', payment_status: 'failed' },
        messages: [
          { id: 'm1', sender: 'customer', content: ticket.description },
          { id: 'm2', sender: 'ai', agent_name: 'Escalation Agent', content: ticket.ai_summary },
        ],
      });
      return;
    }
    const res = await api.get(`/tickets/${ticket.id}`);
    setTicketDetail(res.data);
  }

  async function sendAgentReply(e) {
    e.preventDefault();
    if (!replyText.trim() || !selectedTicket) return;
    if (user?.isSimulated) {
      const updated = { ...selectedTicket, status: replyStatus };
      setTickets((prev) => prev.map((t) => (t.id === selectedTicket.id ? updated : t)));
      setSelectedTicket(updated);
      setTicketDetail((prev) =>
        prev
          ? {
              ...prev,
              ticket: updated,
              messages: [
                ...prev.messages,
                { id: `m-${Date.now()}`, sender: 'human_agent', agent_name: user.full_name, content: replyText },
              ],
            }
          : prev
      );
      setReplyText('');
      setFeedback(`Reply sent on ${selectedTicket.ticket_number} (status: ${replyStatus}).`);
      return;
    }
    await api.post(`/tickets/${selectedTicket.id}/reply`, {
      message: replyText,
      status: replyStatus,
    });
    setReplyText('');
    setFeedback(`Reply sent on ${selectedTicket.ticket_number} (status: ${replyStatus}).`);
    await openTicket(selectedTicket);
    await loadAll();
  }

  async function handleReview(requestId, decision) {
    if (user?.isSimulated) {
      setRequests((prev) => prev.map((r) => (r.id === requestId ? { ...r, status: decision } : r)));
      setFeedback(`Request ${decision} successfully.`);
      return;
    }
    await api.post(`/admin/requests/${requestId}/review`, {
      decision,
      review_notes: `Reviewed by ${user.full_name} (${user.role})`,
    });
    setFeedback(`Request ${decision} successfully.`);
    await loadAll();
  }

  if (isAnalyticsRoute) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <AnalyticsDashboardView
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          lastUpdated={lastUpdated}
          hasLiveData={hasLiveData}
          analytics={analytics}
          tickets={tickets}
          userOrders={userOrders}
          userTickets={userTickets}
          user={user}
          isStaff={isStaff}
        />
      </div>
    );
  }

  if (!isStaff) {
    return null;
  }

  const kpis = analytics?.kpis || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101D3A]">SupportX Operations & Admin Console</h1>
          <p className="text-sm text-slate-500">
            Manage escalated tickets, approve refunds/cancellations, and monitor AI multi-agent activity.
          </p>
        </div>

        <div className="flex gap-1.5 bg-[#DDFBFF] p-1 rounded-xl">
          {[
            { id: 'tickets', label: `Ticket Queue (${kpis.escalatedTickets || 0} Escalated)` },
            { id: 'approvals', label: `Approvals (${kpis.pendingApprovals || 0})` },
            { id: 'analytics', label: 'Analytics' },
            { id: 'logs', label: 'AI Audit Logs' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                tab === t.id ? 'bg-white text-[#101D3A] shadow-xs' : 'text-slate-500 hover:text-[#101D3A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-[#101D3A] text-xs font-medium">
          {feedback}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-cyan-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F8FAFF] text-[#101D3A] flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Escalated Tickets</p>
            <p className="text-xl font-bold text-[#101D3A]">{kpis.escalatedTickets ?? 0}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-cyan-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F8FAFF] text-[#101D3A] flex items-center justify-center">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Pending Approvals</p>
            <p className="text-xl font-bold text-[#101D3A]">{kpis.pendingApprovals ?? 0}</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-cyan-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F8FAFF] text-[#101D3A] flex items-center justify-center">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">Paid Order Revenue</p>
            <p className="text-xl font-bold text-[#101D3A]">
              ₹{Number(kpis.totalRevenue || 0).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-cyan-200/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F8FAFF] text-[#101D3A] flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500">AI Actions Logged</p>
            <p className="text-xl font-bold text-[#101D3A]">{kpis.aiActionsExecuted ?? 0}</p>
          </div>
        </div>
      </div>

      {/* TAB 1: TICKET QUEUE & HUMAN HANDOFF */}
      {tab === 'tickets' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-cyan-200/80 divide-y divide-cyan-100 max-h-[600px] overflow-y-auto">
            {tickets.map((t) => (
              <button
                key={t.id}
                onClick={() => openTicket(t)}
                className={`w-full text-left p-4 hover:bg-[#F8FAFF] transition space-y-1.5 ${
                  selectedTicket?.id === t.id ? 'bg-[#F8FAFF]' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#101D3A]">{t.ticket_number}</span>
                  <div className="flex gap-1.5">
                    <StatusBadge status={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </div>
                <p className="text-sm font-semibold text-[#101D3A]">{t.subject}</p>
                <p className="text-xs text-slate-500">
                  {t.customer_name} ({t.customer_email}) {t.order_number ? `• ${t.order_number}` : ''}
                </p>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-cyan-200/80 p-5 space-y-4">
            {!ticketDetail ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Select a ticket on the left to inspect its AI summary, order context, and full conversation history.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-100 pb-3">
                  <div>
                    <h2 className="font-bold text-[#101D3A]">
                      {ticketDetail.ticket.ticket_number} — {ticketDetail.ticket.subject}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Customer: {ticketDetail.ticket.customer_name} ({ticketDetail.ticket.customer_email})
                    </p>
                  </div>
                  <StatusBadge status={ticketDetail.ticket.status} />
                </div>

                {ticketDetail.ticket.ai_summary && (
                  <div className="p-3.5 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-xs space-y-1">
                    <p className="font-bold text-[#101D3A]">AI Escalation Summary</p>
                    <p className="text-[#101D3A]">{ticketDetail.ticket.ai_summary}</p>
                    {ticketDetail.ticket.escalation_reason && (
                      <p className="text-[#101D3A] font-medium">
                        Reason: {ticketDetail.ticket.escalation_reason}
                      </p>
                    )}
                  </div>
                )}

                {ticketDetail.order && (
                  <div className="p-3 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-xs flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Package className="w-4 h-4 text-[#101D3A]" />
                      Order {ticketDetail.order.order_number} (₹{ticketDetail.order.total_amount})
                    </span>
                    <div className="flex gap-1.5">
                      <StatusBadge status={ticketDetail.order.status} />
                      <StatusBadge status={ticketDetail.order.payment_status} />
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5" /> Conversation History
                  </p>
                  <div className="max-h-56 overflow-y-auto space-y-2 p-3 rounded-xl bg-[#F8FAFF] border border-cyan-200/80">
                    {ticketDetail.messages.length === 0 ? (
                      <p className="text-xs text-slate-500">{ticketDetail.ticket.description}</p>
                    ) : (
                      ticketDetail.messages.map((m) => (
                        <div key={m.id} className="text-xs p-2.5 rounded-lg bg-white border border-cyan-100">
                          <span className="font-bold capitalize text-[#101D3A]">
                            {m.sender.replaceAll('_', ' ')}
                            {m.agent_name ? ` (${m.agent_name})` : ''}:{' '}
                          </span>
                          <span className="text-slate-700">{m.content}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <form onSubmit={sendAgentReply} className="space-y-2.5 pt-2 border-t border-cyan-100">
                  <textarea
                    rows={2}
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write human specialist reply to customer..."
                    className="w-full p-3 rounded-xl border border-cyan-200/80 text-sm"
                  />
                  <div className="flex items-center justify-between">
                    <select
                      value={replyStatus}
                      onChange={(e) => setReplyStatus(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-cyan-200/80 text-xs"
                    >
                      <option value="in_progress">Mark In Progress</option>
                      <option value="resolved">Mark Resolved</option>
                      <option value="closed">Close Ticket</option>
                    </select>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" /> Send Reply
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: HUMAN APPROVAL CONSOLE (REFUNDS, RETURNS, CANCELLATIONS) */}
      {tab === 'approvals' && (
        <div className="bg-white rounded-2xl border border-cyan-200/80 divide-y divide-cyan-100">
          {requests.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No cancellation, return, or refund requests yet.
            </div>
          ) : (
            requests.map((r) => (
              <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#101D3A] text-sm">{r.request_number}</span>
                    <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded bg-[#F8FAFF] text-[#101D3A]">
                      {r.request_type}
                    </span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-xs text-slate-700">
                    Customer: <strong>{r.customer_name}</strong> • Order: <strong>{r.order_number}</strong> • Amount:{' '}
                    <strong>₹{Number(r.amount).toLocaleString('en-IN')}</strong>
                  </p>
                  <p className="text-xs text-slate-500">Reason: {r.reason}</p>
                </div>

                {r.status === 'pending_approval' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleReview(r.id, 'approved')}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 text-xs font-semibold inline-flex items-center gap-1 transition"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Process
                    </button>
                    <button
                      onClick={() => handleReview(r.id, 'rejected')}
                      className="px-3.5 py-2 rounded-xl bg-[#FFFFFF] hover:bg-[#F8FAFF] text-[#101D3A] border border-cyan-200/80 text-xs font-semibold inline-flex items-center gap-1 transition"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: RECHARTS ANALYTICS */}
      {tab === 'analytics' && (
        <AnalyticsDashboardView
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          onRefresh={handleRefresh}
          refreshing={refreshing}
          lastUpdated={lastUpdated}
          hasLiveData={hasLiveData}
          analytics={analytics}
          tickets={tickets}
          userOrders={userOrders}
          userTickets={userTickets}
          user={user}
          isStaff={isStaff}
        />
      )}

      {/* TAB 4: AI AGENT AUDIT LOGS */}
      {tab === 'logs' && (
        <div className="bg-white rounded-2xl border border-cyan-200/80 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFF] border-b border-cyan-200/80 text-slate-500">
              <tr>
                <th className="p-3">Agent</th>
                <th className="p-3">Action</th>
                <th className="p-3">Output Summary</th>
                <th className="p-3">Status</th>
                <th className="p-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-100">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="p-3 font-semibold text-[#101D3A]">{l.agent_name}</td>
                  <td className="p-3 font-mono">{l.action_name}</td>
                  <td className="p-3 text-slate-700 max-w-md truncate">{l.output_summary}</td>
                  <td className="p-3">
                    <StatusBadge status={l.status} />
                  </td>
                  <td className="p-3 text-slate-500">
                    {new Date(l.created_at).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
