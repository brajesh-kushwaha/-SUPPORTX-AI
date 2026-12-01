import { Router } from 'express';
import { getDb } from '../db/index.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const db = getDb();
    const [faqs, policies] = await Promise.all([
      req.query.q ? db.searchFaqs(req.query.q) : db.listFaqs(),
      db.listPolicies(),
    ]);
    res.json({ faqs, policies });
  } catch (err) {
    next(err);
  }
});

export default router;
