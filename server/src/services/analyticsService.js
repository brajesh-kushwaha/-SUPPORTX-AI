import { getDb } from '../db/index.js';

export async function getAdminAnalytics() {
  const db = getDb();
  const [orders, tickets, requests, products, logs] = await Promise.all([
    db.listAllOrders(),
    db.listAllTickets(),
    db.listAllRequests(),
    db.searchProducts(),
    db.listAuditLogs(100),
  ]);

  const ticketsByStatus = tickets.reduce((acc, t) => {
    acc[t.status] = (acc[t.status] || 0) + 1;
    return acc;
  }, {});

  const ticketsByCategory = tickets.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + 1;
    return acc;
  }, {});

  const ordersByStatus = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  const agentActivity = logs.reduce((acc, l) => {
    acc[l.agent_name] = (acc[l.agent_name] || 0) + 1;
    return acc;
  }, {});

  const totalRevenue = orders
    .filter((o) => o.payment_status === 'paid')
    .reduce((sum, o) => sum + Number(o.total_amount), 0);

  return {
    kpis: {
      totalOrders: orders.length,
      totalRevenue,
      totalTickets: tickets.length,
      escalatedTickets: tickets.filter((t) => t.status === 'escalated').length,
      pendingApprovals: requests.filter((r) => r.status === 'pending_approval').length,
      activeProducts: products.length,
      outOfStockProducts: products.filter((p) => p.stock_quantity === 0).length,
      aiActionsExecuted: logs.length,
    },
    charts: {
      ticketsByStatus: Object.entries(ticketsByStatus).map(([name, value]) => ({ name, value })),
      ticketsByCategory: Object.entries(ticketsByCategory).map(([name, value]) => ({ name, value })),
      ordersByStatus: Object.entries(ordersByStatus).map(([name, value]) => ({ name, value })),
      agentActivity: Object.entries(agentActivity).map(([name, value]) => ({ name, value })),
    },
  };
}
