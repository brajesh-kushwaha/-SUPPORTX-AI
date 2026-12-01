import { getDb } from '../db/index.js';
import { verifyAndGetOrder, getCustomerOrders } from '../services/orderService.js';
import { searchProducts } from '../services/productService.js';
import { searchKnowledgeBase } from '../services/policyService.js';
import { generateTextResponse } from './geminiClient.js';

export async function retrieveCustomerOrderContext({ user, orderNumber }) {
  if (!user) {
    return {
      authenticated: false,
      error: 'Please sign in to your SupportX account so I can verify ownership and check your real order details.',
    };
  }

  const db = getDb();
  const customer = await db.findUserById(user.id);

  if (orderNumber) {
    try {
      const order = await verifyAndGetOrder({
        orderNumber,
        userId: user.id,
        role: user.role,
      });
      return { authenticated: true, customer, order, orders: [order] };
    } catch (err) {
      return {
        authenticated: true,
        customer,
        order: null,
        orders: await getCustomerOrders(user.id),
        error: err.message,
      };
    }
  }

  const orders = await getCustomerOrders(user.id);
  return {
    authenticated: true,
    customer,
    order: orders[0] || null,
    orders,
  };
}

export async function runDataRetrievalAgent({ understanding, user, message }) {
  const { intent, extracted_entities } = understanding;
  const db = getDb();

  if (intent === 'order_tracking') {
    const ctx = await retrieveCustomerOrderContext({
      user,
      orderNumber: extracted_entities?.order_number,
    });

    if (!ctx.authenticated) {
      return {
        agent: 'Data Retrieval Agent',
        reply: ctx.error,
        requiresAuth: true,
        data: {},
      };
    }

    if (ctx.error && !ctx.order) {
      const availableNums = ctx.orders.map((o) => o.order_number).join(', ');
      return {
        agent: 'Data Retrieval Agent',
        reply: `${ctx.error}${availableNums ? ` Your recent orders are: ${availableNums}.` : ''}`,
        escalationNeeded: ctx.error.includes('not found') && Boolean(extracted_entities?.order_number),
        data: { orders: ctx.orders },
      };
    }

    if (!ctx.order) {
      return {
        agent: 'Data Retrieval Agent',
        reply: 'I checked your account and you currently have no orders placed yet.',
        data: { orders: [] },
      };
    }

    const order = ctx.order;
    const itemSummary = (order.items || []).map((i) => `${i.product_name} (x${i.quantity})`).join(', ');
    const eta = order.estimated_delivery
      ? new Date(order.estimated_delivery).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : 'To be confirmed';
    const isShipped = ['shipped', 'in_transit', 'out_for_delivery', 'delivered'].includes(
      (order.status || '').toLowerCase()
    );
    const isCancellable = ['placed', 'order_placed', 'confirmed', 'processing', 'packed'].includes(
      (order.status || '').toLowerCase()
    );
    const isPastEta =
      !order.delivered_at &&
      order.estimated_delivery &&
      !Number.isNaN(new Date(order.estimated_delivery).getTime()) &&
      Date.now() > new Date(order.estimated_delivery).getTime();

    const fallbackText = () =>
      `Here is the verified status for order **${order.order_number}** (${itemSummary}):\n` +
      `• **Shipment Status:** ${order.status.replaceAll('_', ' ').toUpperCase()} (${
        isShipped ? 'Dispatched to courier' : 'Not yet dispatched'
      })\n` +
      `• **Payment Status:** ${order.payment_status.toUpperCase()} (₹${order.total_amount})\n` +
      `• **Courier & Tracking:** ${order.carrier || 'Pending assignment'} — ${
        order.tracking_number ? `\`${order.tracking_number}\`` : 'Tracking number not yet assigned'
      }\n` +
      `• **Estimated Delivery:** ${
        order.delivered_at
          ? `Delivered on ${new Date(order.delivered_at).toLocaleDateString('en-IN')}`
          : eta
      }` +
      (isPastEta
        ? '\n• **Delay Note:** This order is past its estimated delivery date, and live courier hub scans are not configured. You can ask to escalate to a human specialist for courier follow-up.'
        : '') +
      `\n• **Cancellation Eligibility:** ${
        isCancellable
          ? 'Eligible for cancellation before courier pickup.'
          : 'Not eligible for direct cancellation at this stage (eligible for 7-day return once delivered).'
      }`;

    const { text } = await generateTextResponse({
      systemInstruction:
        'You are Agent 2 (Data Retrieval Agent) at SupportX AI. Answer the customer question ONLY using the exact verified order JSON provided. Keep Shipment Status separate from Payment Status. Never invent live courier locations, delay causes, tracking numbers, or delivery dates not present in the JSON.',
      prompt: `Customer asked: "${message}"\nVerified Order JSON: ${JSON.stringify(order)}`,
      fallbackFn: fallbackText,
    });

    return {
      agent: 'Data Retrieval Agent',
      reply: text,
      data: { order, orders: ctx.orders },
    };
  }

  // General FAQ / Policies
  const kb = await searchKnowledgeBase(message);
  const allFaqs = kb.faqs.length ? kb.faqs : await db.listFaqs();
  const allPolicies = kb.policies.length ? kb.policies : await db.listPolicies();

  const fallbackFaqText = () => {
    if (kb.faqs.length > 0) {
      return kb.faqs
        .slice(0, 2)
        .map((f) => `**${f.question}**\n${f.answer}`)
        .join('\n\n');
    }
    if (kb.policies.length > 0) {
      return kb.policies
        .slice(0, 2)
        .map((p) => `**${p.title}**\n${p.content}`)
        .join('\n\n');
    }
    return `Here are our key support policies:\n` + allPolicies.map((p) => `• **${p.title}:** ${p.content}`).join('\n');
  };

  const { text } = await generateTextResponse({
    systemInstruction:
      'You are Agent 2 (Data Retrieval Agent) at SupportX AI. Answer the customer accurately using ONLY the provided FAQs and Policies from Supabase. Never make up policies.',
    prompt: `Customer asked: "${message}"\nFAQs: ${JSON.stringify(allFaqs)}\nPolicies: ${JSON.stringify(allPolicies)}`,
    fallbackFn: fallbackFaqText,
  });

  return {
    agent: 'Data Retrieval Agent',
    reply: text,
    data: { faqs: allFaqs.slice(0, 3), policies: allPolicies },
  };
}

export async function queryCatalogForAgent(filters) {
  return searchProducts(filters);
}
