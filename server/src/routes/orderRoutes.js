import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { orderActionSchema, createOrderSchema } from '../validators/schemas.js';
import {
  getCustomerOrders,
  placeCustomerOrder,
  verifyAndGetOrder,
  requestOrderCancellation,
  createReturnRequest,
  createRefundRequest,
} from '../services/orderService.js';
import { getDb } from '../db/index.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const orders = await getCustomerOrders(req.user.id);
    const requests = await getDb().listRequestsByUser(req.user.id);
    res.json({ orders, requests });
  } catch (err) {
    next(err);
  }
});

router.post('/', validate(createOrderSchema), async (req, res, next) => {
  try {
    const result = await placeCustomerOrder({
      userId: req.user.id,
      productId: req.body.productId,
      quantity: req.body.quantity,
      shippingAddress: req.body.shippingAddress,
      paymentMethod: req.body.paymentMethod,
      confirmed: req.body.confirmed,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:orderNumber', async (req, res, next) => {
  try {
    const order = await verifyAndGetOrder({
      orderNumber: req.params.orderNumber,
      userId: req.user.id,
      role: req.user.role,
    });
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

router.post('/:orderNumber/cancel', validate(orderActionSchema), async (req, res, next) => {
  try {
    const result = await requestOrderCancellation({
      orderNumber: req.params.orderNumber,
      userId: req.user.id,
      role: req.user.role,
      reason: req.body.reason,
      confirmed: req.body.confirmed,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/:orderNumber/return', validate(orderActionSchema), async (req, res, next) => {
  try {
    const result = await createReturnRequest({
      orderNumber: req.params.orderNumber,
      userId: req.user.id,
      role: req.user.role,
      reason: req.body.reason,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.post('/:orderNumber/refund', validate(orderActionSchema), async (req, res, next) => {
  try {
    const result = await createRefundRequest({
      orderNumber: req.params.orderNumber,
      userId: req.user.id,
      role: req.user.role,
      reason: req.body.reason,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
