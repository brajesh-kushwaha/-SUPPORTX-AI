import { getDb } from '../db/index.js';
import { AppError } from '../middleware/errorHandler.js';
import { sendTransactionalEmail } from './emailService.js';

export async function createSupportTicket({
  userId,
  orderNumber,
  conversationId,
  subject,
  description,
  category = 'general',
  priority = 'medium',
  status = 'open',
  aiSummary = null,
  escalationReason = null,
  attachmentUrl = null,
}) {
  const db = getDb();
  let orderId = null;
  if (orderNumber) {
    const order = await db.getOrderByNumber(orderNumber);
    if (order && order.user_id === userId) {
      orderId = order.id;
    }
  }

  const ticketNumber = `TKT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  return db.createTicket({
    ticket_number: ticketNumber,
    user_id: userId,
    order_id: orderId,
    conversation_id: conversationId || null,
    subject,
    description,
    category,
    priority,
    status,
    ai_summary: aiSummary,
    escalation_reason: escalationReason,
    attachment_url: attachmentUrl,
  });
}

export async function reviewReturnRefundRequest({ requestId, reviewerId, decision, reviewNotes }) {
  const db = getDb();
  const reqRecord = await db.getRequestById(requestId);
  if (!reqRecord) throw new AppError('Request not found.', 404);
  if (reqRecord.status !== 'pending_approval') {
    throw new AppError(`Request ${reqRecord.request_number} has already been ${reqRecord.status}.`, 400);
  }

  const updated = await db.updateRequest(requestId, {
    status: decision,
    reviewed_by: reviewerId,
    review_notes: reviewNotes || null,
  });

  if (decision === 'approved') {
    if (reqRecord.request_type === 'cancellation') {
      await db.updateOrder(reqRecord.order_id, {
        status: 'cancelled',
        payment_status: reqRecord.amount > 0 ? 'refunded' : 'paid',
      });
    } else if (reqRecord.request_type === 'return') {
      await db.updateOrder(reqRecord.order_id, {
        status: 'returned',
        payment_status: 'refunded',
      });
    } else if (reqRecord.request_type === 'refund') {
      await db.updateOrder(reqRecord.order_id, {
        payment_status: 'refunded',
      });
    }
  } else if (decision === 'rejected') {
    const order = await db.getOrderById(reqRecord.order_id);
    if (order && order.payment_status === 'refund_pending') {
      await db.updateOrder(order.id, { payment_status: 'paid' });
    }
  }

  const customer = await db.findUserById(reqRecord.user_id);
  if (customer) {
    await sendTransactionalEmail({
      toEmail: customer.email,
      toName: customer.full_name,
      subject: `[SupportX AI] Request ${reqRecord.request_number} ${decision.toUpperCase()}`,
      htmlContent: `<p>Hi ${customer.full_name},</p><p>Your ${reqRecord.request_type} request <strong>${reqRecord.request_number}</strong> (₹${reqRecord.amount}) has been <strong>${decision}</strong>.</p>${reviewNotes ? `<p>Notes: ${reviewNotes}</p>` : ''}`,
    });
  }

  return updated;
}
