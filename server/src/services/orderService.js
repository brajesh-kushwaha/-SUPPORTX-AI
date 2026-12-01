import { getDb } from '../db/index.js';
import { AppError } from '../middleware/errorHandler.js';

const CANCELLABLE_STATUSES = ['placed', 'confirmed', 'packed'];
const RETURN_WINDOW_DAYS = 7;

export async function getCustomerOrders(userId) {
  return getDb().getOrdersByUser(userId);
}

export async function placeCustomerOrder({
  userId,
  productId,
  quantity = 1,
  shippingAddress,
  paymentMethod = 'UPI',
  confirmed = false,
}) {
  if (!confirmed) {
    throw new AppError('Explicit customer confirmation is required to place an order.', 400);
  }
  const db = getDb();
  const product = await db.getProductById(productId);
  if (!product || !product.is_active) {
    throw new AppError('Product not found or unavailable.', 404);
  }
  if (product.stock_quantity < quantity) {
    throw new AppError(`Insufficient stock for ${product.name}. Only ${product.stock_quantity} left.`, 400);
  }

  const unitPrice = Number(product.price);
  const totalAmount = unitPrice * quantity;
  const orderNumber = `SX-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const trackingNumber = `SX-${Math.floor(10000000 + Math.random() * 90000000)}IN`;

  const createdOrder = await db.createOrder({
    order: {
      order_number: orderNumber,
      user_id: userId,
      status: 'confirmed',
      payment_status: paymentMethod === 'Cash on Delivery' ? 'pending' : 'paid',
      payment_method: paymentMethod,
      total_amount: totalAmount,
      shipping_address: shippingAddress.trim(),
      tracking_number: trackingNumber,
      carrier: 'BlueDart Express',
      estimated_delivery: new Date(Date.now() + 4 * 86400000).toISOString(),
    },
    items: [
      {
        product_id: product.id,
        product_name: product.name,
        quantity,
        unit_price: unitPrice,
        total_price: totalAmount,
      },
    ],
  });

  await db.updateProduct(product.id, { stock_quantity: product.stock_quantity - quantity });

  return {
    order: createdOrder,
    message: `Order ${orderNumber} placed successfully for ${product.name} (x${quantity}) — Total ₹${totalAmount.toLocaleString('en-IN')}.`,
  };
}

export async function verifyAndGetOrder({ orderNumber, userId, role }) {
  const db = getDb();
  if (!orderNumber) {
    throw new AppError('Order number is required (e.g. SX-2026-1001).', 400);
  }
  const order = await db.getOrderByNumber(orderNumber);
  if (!order) {
    throw new AppError(`Order ${orderNumber} was not found.`, 404);
  }
  const isStaff = ['support_agent', 'sales_rep', 'admin'].includes(role);
  if (!isStaff && order.user_id !== userId) {
    throw new AppError('You are not authorized to access this order.', 403);
  }
  return order;
}

export async function requestOrderCancellation({ orderNumber, userId, role, reason, confirmed = false }) {
  const db = getDb();
  const order = await verifyAndGetOrder({ orderNumber, userId, role });

  if (!CANCELLABLE_STATUSES.includes(order.status)) {
    throw new AppError(
      `Order ${order.order_number} is currently '${order.status}' and cannot be cancelled per company policy. Shipped/delivered orders must use the 7-day return process.`,
      400
    );
  }

  if (!confirmed) {
    return {
      requiresConfirmation: true,
      order,
      message: `Please confirm you want to cancel order ${order.order_number} (₹${order.total_amount}).`,
    };
  }

  const requestNumber = `REQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const reqRecord = await db.createRequest({
    request_number: requestNumber,
    request_type: 'cancellation',
    order_id: order.id,
    user_id: order.user_id,
    reason,
    amount: order.payment_status === 'paid' ? order.total_amount : 0,
    status: 'pending_approval',
    customer_confirmed: true,
  });

  const updatedOrder = await db.updateOrder(order.id, { status: 'cancellation_requested' });

  return {
    requiresConfirmation: false,
    request: reqRecord,
    order: updatedOrder,
    message: `Cancellation request ${requestNumber} submitted for order ${order.order_number}. Refund/closure awaits support approval.`,
  };
}

export async function createReturnRequest({ orderNumber, userId, role, reason }) {
  const db = getDb();
  const order = await verifyAndGetOrder({ orderNumber, userId, role });

  if (order.status !== 'delivered') {
    throw new AppError(
      `Order ${order.order_number} has status '${order.status}'. Returns can only be requested for delivered orders.`,
      400
    );
  }

  if (order.delivered_at) {
    const daysSinceDelivery = (Date.now() - new Date(order.delivered_at).getTime()) / 86400000;
    if (daysSinceDelivery > RETURN_WINDOW_DAYS) {
      throw new AppError(
        `Order ${order.order_number} was delivered ${Math.floor(daysSinceDelivery)} days ago, exceeding our ${RETURN_WINDOW_DAYS}-day return window.`,
        400
      );
    }
  }

  const requestNumber = `RET-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const reqRecord = await db.createRequest({
    request_number: requestNumber,
    request_type: 'return',
    order_id: order.id,
    user_id: order.user_id,
    reason,
    amount: order.total_amount,
    status: 'pending_approval',
    customer_confirmed: true,
  });

  const updatedOrder = await db.updateOrder(order.id, { status: 'return_requested' });

  return {
    request: reqRecord,
    order: updatedOrder,
    message: `Return request ${requestNumber} created for order ${order.order_number}. Our team will review and schedule pickup.`,
  };
}

export async function createRefundRequest({ orderNumber, userId, role, reason, amount }) {
  const db = getDb();
  const order = await verifyAndGetOrder({ orderNumber, userId, role });

  const requestedAmount = amount !== undefined ? Number(amount) : Number(order.total_amount);
  if (requestedAmount <= 0 || requestedAmount > Number(order.total_amount)) {
    throw new AppError(`Invalid refund amount ₹${requestedAmount}. Must be between ₹1 and ₹${order.total_amount}.`, 400);
  }

  const requestNumber = `RFD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  // IMPORTANT: Refund requests are ALWAYS created as pending_approval and NEVER treated as completed refunds
  const reqRecord = await db.createRequest({
    request_number: requestNumber,
    request_type: 'refund',
    order_id: order.id,
    user_id: order.user_id,
    reason,
    amount: requestedAmount,
    status: 'pending_approval',
    customer_confirmed: true,
  });

  await db.updateOrder(order.id, { payment_status: 'refund_pending' });

  return {
    request: reqRecord,
    order: await db.getOrderById(order.id),
    message: `Refund request ${requestNumber} for ₹${requestedAmount} has been created with status 'pending_approval'. An authorized human support/finance agent must approve it before funds are issued.`,
  };
}
