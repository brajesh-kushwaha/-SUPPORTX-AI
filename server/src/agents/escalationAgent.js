import { getDb } from '../db/index.js';
import { createSupportTicket } from '../services/ticketService.js';
import { sendTransactionalEmail } from '../services/emailService.js';
import { generateTextResponse } from './geminiClient.js';

export function shouldEscalate({ understanding, history = [], retrievalResult = null, actionResult = null }) {
  if (understanding.escalation_recommendation) {
    return {
      escalate: true,
      reason: understanding.escalation_reason || 'Escalation recommended by Customer Understanding Agent',
      priority: understanding.priority === 'urgent' ? 'urgent' : 'high',
    };
  }
  if (understanding.confidence !== undefined && understanding.confidence < 0.55) {
    return {
      escalate: true,
      reason: 'Low AI confidence score requires human specialist verification',
      priority: 'medium',
    };
  }
  if (retrievalResult?.escalationNeeded) {
    return {
      escalate: true,
      reason: 'Missing or contradictory order information detected',
      priority: 'high',
    };
  }
  if (actionResult?.actionBlocked && understanding.sentiment === 'frustrated') {
    return {
      escalate: true,
      reason: `Action outside automated policy scope: ${actionResult.error}`,
      priority: 'high',
    };
  }

  const recentCustomerMsgs = history.filter((m) => m.sender === 'customer').slice(-3);
  if (
    recentCustomerMsgs.length >= 2 &&
    recentCustomerMsgs.every((m) => /\b(still|not working|help|problem|issue|again)\b/i.test(m.content))
  ) {
    return {
      escalate: true,
      reason: 'Repeated unresolved customer issue across multiple turns',
      priority: 'high',
    };
  }

  return { escalate: false, reason: null, priority: 'medium' };
}

export async function runEscalationAgent({
  user,
  conversationId,
  understanding,
  history = [],
  message,
  escalationReason,
  priority = 'high',
}) {
  const db = getDb();

  if (!user) {
    return {
      agent: 'Escalation Agent',
      requiresAuth: true,
      reply:
        'I understand you need a human specialist right away. Please sign in to your SupportX account so I can create a priority escalated ticket with your order history and connect you to our support team.',
      data: {},
    };
  }

  const orderNumber = understanding.extracted_entities?.order_number || null;
  let orderContext = null;
  if (orderNumber) {
    const order = await db.getOrderByNumber(orderNumber);
    if (order && order.user_id === user.id) {
      orderContext = order;
    }
  } else {
    const userOrders = await db.getOrdersByUser(user.id);
    orderContext = userOrders[0] || null;
  }

  const fullHistoryText = [...history, { sender: 'customer', content: message }]
    .slice(-10)
    .map((m) => `${m.sender.toUpperCase()}: ${m.content}`)
    .join('\n');

  const fallbackSummary = () =>
    `Customer ${user.full_name} (${user.email}) triggered escalation (${escalationReason}). ` +
    `Intent: ${understanding.intent}, Sentiment: ${understanding.sentiment}. ` +
    (orderContext
      ? `Related Order: ${orderContext.order_number} (Status: ${orderContext.status}, Payment: ${orderContext.payment_status}, Amount: ₹${orderContext.total_amount}). `
      : 'No specific order matched. ') +
    `Latest message: "${message.slice(0, 180)}"`;

  const { text: aiSummary } = await generateTextResponse({
    systemInstruction:
      'You are Agent 4 (Escalation Agent). Write a concise 2-3 sentence summary for a human support specialist describing the customer problem, order details, and why it was escalated. Use ONLY factual details provided.',
    prompt: `Conversation:\n${fullHistoryText}\n\nOrder context: ${JSON.stringify(orderContext)}\nEscalation reason: ${escalationReason}`,
    fallbackFn: fallbackSummary,
  });

  const ticket = await createSupportTicket({
    userId: user.id,
    orderNumber: orderContext?.order_number || orderNumber,
    conversationId,
    subject: `[ESCALATED] ${understanding.intent.replaceAll('_', ' ')} — ${user.full_name}`,
    description: message,
    category: understanding.intent,
    priority,
    status: 'escalated',
    aiSummary,
    escalationReason,
  });

  if (conversationId) {
    await db.updateConversation(conversationId, {
      status: 'escalated',
      last_intent: understanding.intent,
      sentiment: understanding.sentiment,
    });
  }

  await db.logAgentAction({
    conversation_id: conversationId,
    user_id: user.id,
    agent_name: 'Escalation Agent',
    action_name: 'escalateToHuman',
    input_payload: { ticketNumber: ticket.ticket_number, priority, escalationReason },
    output_summary: aiSummary,
    status: 'escalated',
  });

  await sendTransactionalEmail({
    toEmail: user.email,
    toName: user.full_name,
    subject: `[SupportX AI] Ticket ${ticket.ticket_number} Escalated to Human Support`,
    htmlContent: `<p>Hi ${user.full_name},</p><p>Your support request has been escalated to a human specialist under ticket <strong>${ticket.ticket_number}</strong> (Priority: ${ticket.priority.toUpperCase()}).</p><p><strong>Summary:</strong> ${aiSummary}</p>`,
  });

  return {
    agent: 'Escalation Agent',
    escalated: true,
    reply:
      `🚨 I have escalated your case to a human support specialist.\n\n` +
      `• **Ticket Number:** \`${ticket.ticket_number}\`\n` +
      `• **Priority:** ${ticket.priority.toUpperCase()}\n` +
      `• **Status:** ESCALATED\n` +
      `• **Summary Shared with Agent:** ${aiSummary}\n\n` +
      `Our human support team has received your full conversation history and will respond shortly via your Support Portal.`,
    data: { ticket, order: orderContext },
  };
}
