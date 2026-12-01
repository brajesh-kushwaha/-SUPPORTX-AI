import { getDb } from '../db/index.js';
import {
  verifyAndGetOrder,
  requestOrderCancellation,
  createReturnRequest,
  createRefundRequest,
  getCustomerOrders,
} from '../services/orderService.js';
import { createSupportTicket } from '../services/ticketService.js';
import { updateCustomerProfile } from '../services/authService.js';
import { searchProducts } from '../services/productService.js';

/**
 * Validated Backend Tools for Agent 3: Action Execution Agent.
 * Gemini NEVER executes SQL directly; all tools enforce auth, ownership, and policy checks.
 */
export const actionTools = {
  async checkOrderStatus({ user, orderNumber }) {
    if (!user) throw new Error('Authentication required to check order status.');
    if (orderNumber) {
      return verifyAndGetOrder({ orderNumber, userId: user.id, role: user.role });
    }
    const orders = await getCustomerOrders(user.id);
    return orders[0] || null;
  },

  async searchProducts(filters) {
    return searchProducts(filters);
  },

  async createSupportTicket({ user, orderNumber, conversationId, subject, description, category, priority }) {
    if (!user) throw new Error('Authentication required to create a support ticket.');
    return createSupportTicket({
      userId: user.id,
      orderNumber,
      conversationId,
      subject,
      description,
      category,
      priority,
    });
  },

  async requestOrderCancellation({ user, orderNumber, reason, confirmed }) {
    if (!user) throw new Error('Authentication required to cancel an order.');
    return requestOrderCancellation({
      orderNumber,
      userId: user.id,
      role: user.role,
      reason,
      confirmed,
    });
  },

  async createReturnRequest({ user, orderNumber, reason }) {
    if (!user) throw new Error('Authentication required to create a return request.');
    return createReturnRequest({
      orderNumber,
      userId: user.id,
      role: user.role,
      reason,
    });
  },

  async createRefundRequest({ user, orderNumber, reason, amount }) {
    if (!user) throw new Error('Authentication required to create a refund request.');
    return createRefundRequest({
      orderNumber,
      userId: user.id,
      role: user.role,
      reason,
      amount,
    });
  },

  async updateCustomerDetails({ user, patch }) {
    if (!user) throw new Error('Authentication required to update customer details.');
    return updateCustomerProfile(user.id, patch);
  },
};

export async function runActionExecutionAgent({ understanding, user, conversationId, message, confirmAction }) {
  const db = getDb();

  if (!user) {
    return {
      agent: 'Action Execution Agent',
      requiresAuth: true,
      reply: 'Please sign in to your SupportX account first so I can verify your identity and perform order or ticket actions securely.',
      data: {},
    };
  }

  let orderNumber = confirmAction?.orderNumber || understanding.extracted_entities?.order_number;

  // If no order number specified, inspect customer's orders to either disambiguate or pick single eligible one
  if (!orderNumber && ['cancellation_request', 'return_request', 'refund_enquiry'].includes(understanding.intent)) {
    const myOrders = await getCustomerOrders(user.id);
    if (myOrders.length === 1) {
      orderNumber = myOrders[0].order_number;
    } else if (myOrders.length > 1) {
      const listText = myOrders
        .map((o) => `• **${o.order_number}** — ₹${o.total_amount} (${o.status})`)
        .join('\n');
      return {
        agent: 'Action Execution Agent',
        reply: `Which order would you like me to process? Please reply with the order number:\n${listText}`,
        data: { orders: myOrders },
      };
    }
  }

  try {
    // 1. Order Cancellation (Requires explicit confirmation + policy check)
    if (understanding.intent === 'cancellation_request' || confirmAction?.type === 'cancellation') {
      if (!orderNumber) {
        return {
          agent: 'Action Execution Agent',
          reply: 'Please share the order number (e.g., `SX-2026-1003`) you would like to cancel.',
          data: {},
        };
      }

      const confirmed = Boolean(confirmAction?.type === 'cancellation' && confirmAction?.confirmed);
      const result = await actionTools.requestOrderCancellation({
        user,
        orderNumber,
        reason: confirmAction?.reason || message,
        confirmed,
      });

      await db.logAgentAction({
        conversation_id: conversationId,
        user_id: user.id,
        agent_name: 'Action Execution Agent',
        action_name: 'requestOrderCancellation',
        input_payload: { orderNumber, confirmed },
        output_summary: result.message,
        status: 'success',
      });

      if (result.requiresConfirmation) {
        return {
          agent: 'Action Execution Agent',
          reply: `${result.message}\n\nClick **Confirm Cancellation** below to submit this request.`,
          pendingConfirmation: {
            type: 'cancellation',
            orderNumber: result.order.order_number,
            reason: message,
            label: `Confirm Cancel ${result.order.order_number}`,
          },
          data: { order: result.order },
        };
      }

      return {
        agent: 'Action Execution Agent',
        reply: `✅ ${result.message}`,
        data: { order: result.order, request: result.request },
      };
    }

    // 2. Return Request
    if (understanding.intent === 'return_request' || confirmAction?.type === 'return') {
      if (!orderNumber) {
        return {
          agent: 'Action Execution Agent',
          reply: 'Please provide the delivered order number (e.g., `SX-2026-1002`) you want to return.',
          data: {},
        };
      }
      const result = await actionTools.createReturnRequest({
        user,
        orderNumber,
        reason: confirmAction?.reason || message,
      });

      await db.logAgentAction({
        conversation_id: conversationId,
        user_id: user.id,
        agent_name: 'Action Execution Agent',
        action_name: 'createReturnRequest',
        input_payload: { orderNumber },
        output_summary: result.message,
        status: 'success',
      });

      return {
        agent: 'Action Execution Agent',
        reply: `✅ ${result.message}`,
        data: { order: result.order, request: result.request },
      };
    }

    // 3. Refund Request (Always created as pending_approval, NEVER completed autonomously)
    if (understanding.intent === 'refund_enquiry' || confirmAction?.type === 'refund') {
      if (!orderNumber) {
        return {
          agent: 'Action Execution Agent',
          reply: 'Please provide the order number for your refund enquiry so I can create a verified refund request or check its status.',
          data: {},
        };
      }
      const result = await actionTools.createRefundRequest({
        user,
        orderNumber,
        reason: confirmAction?.reason || message,
      });

      await db.logAgentAction({
        conversation_id: conversationId,
        user_id: user.id,
        agent_name: 'Action Execution Agent',
        action_name: 'createRefundRequest',
        input_payload: { orderNumber },
        output_summary: result.message,
        status: 'success',
      });

      return {
        agent: 'Action Execution Agent',
        reply: `📝 ${result.message}`,
        data: { order: result.order, request: result.request },
      };
    }

    // 4. General Complaint -> Create Support Ticket
    const ticket = await actionTools.createSupportTicket({
      user,
      orderNumber,
      conversationId,
      subject: `Customer Support Request: ${understanding.intent.replaceAll('_', ' ')}`,
      description: message,
      category: understanding.intent,
      priority: understanding.priority || 'medium',
    });

    await db.logAgentAction({
      conversation_id: conversationId,
      user_id: user.id,
      agent_name: 'Action Execution Agent',
      action_name: 'createSupportTicket',
      input_payload: { orderNumber, category: understanding.intent },
      output_summary: `Created ticket ${ticket.ticket_number}`,
      status: 'success',
    });

    return {
      agent: 'Action Execution Agent',
      reply: `🎫 I have logged support ticket **${ticket.ticket_number}** (Priority: ${ticket.priority.toUpperCase()}). Our team will follow up shortly.`,
      data: { ticket },
    };
  } catch (err) {
    await db.logAgentAction({
      conversation_id: conversationId,
      user_id: user.id,
      agent_name: 'Action Execution Agent',
      action_name: understanding.required_tool,
      input_payload: { orderNumber },
      output_summary: err.message,
      status: 'blocked',
    });

    return {
      agent: 'Action Execution Agent',
      actionBlocked: true,
      error: err.message,
      reply: `⚠️ I couldn't complete that automatically: ${err.message}`,
      data: {},
    };
  }
}
