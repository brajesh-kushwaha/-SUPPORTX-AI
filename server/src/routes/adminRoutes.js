import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { reviewRequestSchema, createProductSchema, createFaqSchema } from '../validators/schemas.js';
import { getAdminAnalytics } from '../services/analyticsService.js';
import { reviewReturnRefundRequest } from '../services/ticketService.js';
import { getDb } from '../db/index.js';

const router = Router();

router.use(authenticate, requireRole('support_agent', 'sales_rep', 'admin'));

router.get('/analytics', async (_req, res, next) => {
  try {
    const analytics = await getAdminAnalytics();
    res.json(analytics);
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (_req, res, next) => {
  try {
    const orders = await getDb().listAllOrders();
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id/status', requireRole('support_agent', 'admin'), async (req, res, next) => {
  try {
    const updated = await getDb().updateOrder(req.params.id, {
      status: req.body.status,
      tracking_number: req.body.tracking_number,
      carrier: req.body.carrier,
    });
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/requests', async (req, res, next) => {
  try {
    const requests = await getDb().listAllRequests({
      status: req.query.status,
      requestType: req.query.type,
    });
    res.json({ requests });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/requests/:id/review',
  requireRole('support_agent', 'admin'),
  validate(reviewRequestSchema),
  async (req, res, next) => {
    try {
      const updated = await reviewReturnRefundRequest({
        requestId: req.params.id,
        reviewerId: req.user.id,
        decision: req.body.decision,
        reviewNotes: req.body.review_notes,
      });
      res.json({ request: updated });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await getDb().listAuditLogs(100);
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.post('/products', requireRole('sales_rep', 'admin'), validate(createProductSchema), async (req, res, next) => {
  try {
    const product = await getDb().createProduct(req.body);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.post('/faqs', requireRole('support_agent', 'admin'), validate(createFaqSchema), async (req, res, next) => {
  try {
    const faq = await getDb().createFaq(req.body);
    res.status(201).json({ faq });
  } catch (err) {
    next(err);
  }
});

router.delete('/faqs/:id', requireRole('admin'), async (req, res, next) => {
  try {
    await getDb().deleteFaq(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

export default router;
