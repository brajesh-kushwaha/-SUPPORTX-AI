import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { AppError } from '../middleware/errorHandler.js';
import { createTicketSchema, ticketReplySchema } from '../validators/schemas.js';
import { createSupportTicket } from '../services/ticketService.js';
import {
  ALLOWED_TICKET_ATTACHMENT_MIME_TYPES,
  MAX_TICKET_ATTACHMENT_BYTES,
  uploadTicketAttachment,
} from '../services/storageService.js';
import { getDb } from '../db/index.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_TICKET_ATTACHMENT_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_TICKET_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          'Unsupported attachment format. Only PNG, JPG, WEBP, GIF images and PDF files are allowed.',
          400
        )
      );
      return;
    }
    cb(null, true);
  },
});

function handleAttachmentUpload(req, res, next) {
  upload.single('attachment')(req, res, (err) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(new AppError('Attachment exceeds the 5 MB maximum file size limit.', 400));
        return;
      }
      next(new AppError(`Attachment upload error: ${err.message}`, 400));
      return;
    }
    next(err);
  });
}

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

router.post('/', handleAttachmentUpload, async (req, res, next) => {
  try {
    const parsedResult = createTicketSchema.safeParse(req.body || {});
    if (!parsedResult.success) {
      const firstIssue = parsedResult.error.issues[0];
      throw new AppError(
        firstIssue?.message || 'Please complete all required ticket fields.',
        400,
        parsedResult.error.issues
      );
    }

    const parsed = parsedResult.data;
    let attachmentUrl = null;
    if (req.file) {
      attachmentUrl = await uploadTicketAttachment(req.file, req.user.id);
    }

    const ticket = await createSupportTicket({
      userId: req.user.id,
      userRole: req.user.role,
      orderNumber: parsed.orderNumber,
      subject: parsed.subject,
      description: parsed.description,
      category: parsed.category || 'general',
      priority: parsed.priority || 'medium',
      status: 'open',
      attachmentUrl,
      validateOrderOwnership: true,
    });
    res.status(201).json({
      ticket,
      message: `Support ticket ${ticket.ticket_number} submitted successfully.`,
    });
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
