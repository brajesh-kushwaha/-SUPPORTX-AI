import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createTicketSchema, ticketReplySchema } from '../validators/schemas.js';
import { createSupportTicket } from '../services/ticketService.js';
import { uploadTicketAttachment } from '../services/storageService.js';
import { getDb } from '../db/index.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const db = getDb();
    const isStaff = ['support_agent', 'sales_rep', 'admin'].includes(req.user.role);
    const tickets = isStaff
      ? await db.listAllTickets({ status: req.query.status, priority: req.query.priority })
      : await db.listTicketsByUser(req.user.id);
    res.json({ tickets });
  } catch (err) {
    next(err);
  }
});

router.post('/', upload.single('attachment'), async (req, res, next) => {
  try {
    const parsed = createTicketSchema.parse(req.body);
    let attachmentUrl = null;
    if (req.file) {
      attachmentUrl = await uploadTicketAttachment(req.file, req.user.id);
    }
    const ticket = await createSupportTicket({
      userId: req.user.id,
      orderNumber: parsed.orderNumber,
      subject: parsed.subject,
      description: parsed.description,
      category: parsed.category || 'general',
      priority: parsed.priority || 'medium',
      attachmentUrl,
    });
    res.status(201).json({ ticket });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const db = getDb();
    const ticket = await db.getTicketById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });

    const isStaff = ['support_agent', 'sales_rep', 'admin'].includes(req.user.role);
    if (!isStaff && ticket.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized access to ticket.' });
    }

    let messages = [];
    if (ticket.conversation_id) {
      messages = await db.getMessagesByConversation(ticket.conversation_id);
    }

    let order = null;
    if (ticket.order_id) {
      order = await db.getOrderById(ticket.order_id);
    }

    res.json({ ticket, messages, order });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reply', validate(ticketReplySchema), async (req, res, next) => {
  try {
    const db = getDb();
    const ticket = await db.getTicketById(req.params.id);
    if (!ticket) return res.status(404).json({ error: 'Ticket not found.' });

    const isStaff = ['support_agent', 'sales_rep', 'admin'].includes(req.user.role);
    if (!isStaff && ticket.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized.' });
    }

    let conversationId = ticket.conversation_id;
    if (!conversationId) {
      const conv = await db.createConversation({
        user_id: ticket.user_id,
        title: ticket.subject,
        status: ticket.status === 'escalated' ? 'escalated' : 'active',
      });
      conversationId = conv.id;
    }

    const msg = await db.addMessage({
      conversation_id: conversationId,
      sender: isStaff ? 'human_agent' : 'customer',
      content: req.body.message,
      agent_name: isStaff ? req.user.full_name : null,
      metadata: { ticket_id: ticket.id, via: 'ticket_reply' },
    });

    const nextStatus = req.body.status || (isStaff && ticket.status === 'escalated' ? 'in_progress' : ticket.status);
    const updatedTicket = await db.updateTicket(ticket.id, {
      status: nextStatus,
      assigned_agent_id: isStaff ? req.user.id : ticket.assigned_agent_id,
    });

    res.json({ ticket: updatedTicket, message: msg });
  } catch (err) {
    next(err);
  }
});

export default router;
