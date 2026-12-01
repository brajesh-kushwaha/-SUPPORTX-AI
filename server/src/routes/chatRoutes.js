import { Router } from 'express';
import { optionalAuth, authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { chatMessageSchema } from '../validators/schemas.js';
import { processCustomerMessage } from '../agents/agentOrchestrator.js';
import { getDb } from '../db/index.js';

const router = Router();

router.post('/message', optionalAuth, validate(chatMessageSchema), async (req, res, next) => {
  try {
    const response = await processCustomerMessage({
      user: req.user || null,
      conversationId: req.body.conversationId || null,
      message: req.body.message,
      confirmAction: req.body.confirmAction || null,
    });
    res.json(response);
  } catch (err) {
    next(err);
  }
});

router.get('/conversations', authenticate, async (req, res, next) => {
  try {
    const conversations = await getDb().listConversationsByUser(req.user.id);
    res.json({ conversations });
  } catch (err) {
    next(err);
  }
});

router.get('/conversations/:id', authenticate, async (req, res, next) => {
  try {
    const db = getDb();
    const conv = await db.getConversationById(req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });

    const isStaff = ['support_agent', 'sales_rep', 'admin'].includes(req.user.role);
    if (!isStaff && conv.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized access to conversation.' });
    }
    const messages = await db.getMessagesByConversation(conv.id);
    res.json({ conversation: conv, messages });
  } catch (err) {
    next(err);
  }
});

export default router;
