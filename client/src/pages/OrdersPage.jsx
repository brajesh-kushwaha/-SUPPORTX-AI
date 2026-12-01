import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Truck,
  RefreshCw,
  XCircle,
  RotateCcw,
  Bot,
  ShoppingBag,
  MapPin,
  CreditCard,
  AlertCircle,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { StatusBadge } from '../components/StatusBadge';
import { SIMULATED_ORDERS_KEY } from '../components/OrderProductModal';
import { OrderTrackingPanel } from '../components/OrderTrackingPanel';
import { DEMO_FALLBACK_ORDERS, getOrderTrackingInfo } from '../utils/orderTracking';

function mergeOrdersUnique(primary, secondary) {
  const seen = new Set();
  const merged = [];
  for (const ord of [...primary, ...secondary]) {
    if (!ord) continue;
    const key = ord.order_number || ord.id;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(ord);
  }
  return merged;
}

export function OrdersPage({ onAskOrderAI }) {
  const { user, login } = useAuth();
  const { products } = useStore();
  const [orders, setOrders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [refreshingOrder, setRefreshingOrder] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [expandedTracking, setExpandedTracking] = useState({});
  const [modal, setModal] = useState(null); // { type: 'cancel'|'return'|'refund', order }
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const readLocalSimulatedOrders = useCallback(() => {
    try {
      const extra = JSON.parse(localStorage.getItem(SIMULATED_ORDERS_KEY) || '[]');
      return Array.isArray(extra) ? extra : [];
    } catch {
      return [];
    }
  }, []);

  const loadOrders = useCallback(
    async ({ silent = false } = {}) => {
      if (!user) return;
      if (!silent) setLoading(true);
      setLoadError('');

      const localExtra = readLocalSimulatedOrders();

      if (user.isSimulated) {
        setOrders(mergeOrdersUnique(localExtra, DEMO_FALLBACK_ORDERS));
        setRequests([]);
        setLastSyncedAt(new Date());
        setLoading(false);
        return;
      }

      try {
        const res = await api.get('/orders');
        const apiOrders = Array.isArray(res.data?.orders) ? res.data.orders : [];
        setOrders(mergeOrdersUnique(localExtra, apiOrders));
        setRequests(res.data?.requests || []);
        setLastSyncedAt(new Date());
      } catch (err) {
        setOrders(mergeOrdersUnique(localExtra, DEMO_FALLBACK_ORDERS));
        setRequests([]);
        setLastSyncedAt(new Date());
        setLoadError(
          err?.response?.data?.error ||
            'Live order server unavailable — displaying saved & clearly labelled demo orders.'
        );
      } finally {
        setLoading(false);
      }
    },
    [user, readLocalSimulatedOrders]
  );

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  async function handleRefreshAll() {
    setRefreshingAll(true);
    await loadOrders({ silent: true });
    setRefreshingAll(false);
  }

  async function handleRefreshSingleOrder(order) {
    const orderNumber = order.order_number;
    setRefreshingOrder(orderNumber);
    setLoadError('');

    if (user?.isSimulated || order.isSimulated || order.is_mock) {
      await loadOrders({ silent: true });
      setRefreshingOrder(null);
      return;
    }

    try {
      const res = await api.get(`/orders/${encodeURIComponent(orderNumber)}`);
      if (res.data?.order) {
        setOrders((prev) =>
          prev.map((o) => (o.order_number === orderNumber ? res.data.order : o))
        );
        setLastSyncedAt(new Date());
      }
    } catch (err) {
      setLoadError(
        err?.response?.data?.error || `Could not refresh tracking status for ${orderNumber}.`
      );
    } finally {
      setRefreshingOrder(null);
    }
  }

  function toggleTracking(orderNumber) {
    setExpandedTracking((prev) => ({
      ...prev,
      [orderNumber]: !prev[orderNumber],
    }));
  }

  function resolveItemImage(item, order) {
    if (item?.image_url) return item.image_url;
    if (order?.product_image) return order.product_image;
    const match = products.find(
      (p) =>
        p.id === item?.product_id ||
        p.id === order?.product_id ||
        p.name.toLowerCase() === (item?.product_name || order?.product_name || '').toLowerCase()
    );
    return match?.images?.[0] || null;
  }

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <Package className="w-12 h-12 text-[#101D3A] mx-auto" />
        <h1 className="text-2xl font-bold text-[#101D3A]">Sign in to view your orders</h1>
        <p className="text-sm text-slate-500">
          Order tracking, cancellations, returns, and refunds are strictly ownership-verified.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={() => login('aarav@customer.com', 'SupportX@123')}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 font-semibold text-sm transition"
          >
            Quick Demo Customer (Aarav)
          </button>
          <Link
            to="/login"
            className="inline-block px-6 py-2.5 rounded-xl bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] text-white font-semibold text-sm"
          >
            Sign In Page
          </Link>
        </div>
      </div>
    );
  }

  async function submitAction(e) {
    e.preventDefault();
    setError('');
    setFeedback('');

    const targetOrder = modal.order;
    const isLocalSim = Boolean(
      user?.isSimulated ||
        targetOrder.isSimulated ||
        String(targetOrder.id || '').startsWith('sim-ord-')
    );

    if (isLocalSim) {
      const nextStatus =
        modal.type === 'cancel'
          ? 'cancelled'
          : modal.type === 'return'
            ? 'return_requested'
            : 'refund_initiated';

      try {
        const stored = readLocalSimulatedOrders();
        const existsInStorage = stored.some((o) => o.order_number === targetOrder.order_number);
        const updatedList = existsInStorage
          ? stored.map((o) =>
              o.order_number === targetOrder.order_number
                ? { ...o, status: nextStatus, order_status: nextStatus, updated_at: new Date().toISOString() }
                : o
            )
          : [
              {
                ...targetOrder,
                status: nextStatus,
                order_status: nextStatus,
                updated_at: new Date().toISOString(),
              },
              ...stored,
            ];
        localStorage.setItem(SIMULATED_ORDERS_KEY, JSON.stringify(updatedList));
      } catch {
        // ignore storage errors
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.order_number === targetOrder.order_number
            ? { ...o, status: nextStatus, order_status: nextStatus, updated_at: new Date().toISOString() }
            : o
        )
      );
      setFeedback(
        `${modal.type.charAt(0).toUpperCase() + modal.type.slice(1)} confirmed for ${targetOrder.order_number} (Demo Order).`
      );
      setModal(null);
      setReason('');
      setLastSyncedAt(new Date());
      return;
    }

    try {
      const endpoint = `/orders/${encodeURIComponent(targetOrder.order_number)}/${modal.type}`;
      const res = await api.post(endpoint, { reason, confirmed: true });
      setFeedback(res.data.message);
      setModal(null);
      setReason('');
      await loadOrders({ silent: true });
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Action failed.');
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-cyan-200/80 shadow-sm shadow-cyan-500/5 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101D3A]">
            My Orders & Live Tracking
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor shipment status, delivery progress, courier updates, or ask SupportX AI about your orders.
          </p>
          {lastSyncedAt && (
            <p className="text-[11px] text-slate-400 mt-1">
              Last status check: {lastSyncedAt.toLocaleTimeString('en-IN')}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleRefreshAll}
          disabled={refreshingAll || loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 disabled:opacity-65 text-white text-xs font-semibold shadow-sm shadow-cyan-500/20 transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshingAll ? 'animate-spin' : ''}`} />
          {refreshingAll ? 'Refreshing...' : 'Refresh Status'}
        </button>
      </div>

      {feedback && (
        <div className="p-4 rounded-xl bg-white border border-cyan-300 text-[#101D3A] text-sm shadow-xs">
          {feedback}
        </div>
      )}

      {loadError && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={handleRefreshAll}
            className="px-3 py-1 rounded-lg bg-white border border-amber-300 text-xs font-semibold hover:bg-amber-100/50 transition"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-52 rounded-2xl bg-[#DDFBFF]/70 border border-cyan-200/70 animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-cyan-200/80 p-10 text-center space-y-3">
          <ShoppingBag className="w-10 h-10 text-slate-400 mx-auto" />
          <p className="text-base font-bold text-[#101D3A]">No orders found on this account</p>
          <p className="text-sm text-slate-500">
            Browse our catalog to place your first order and track it live here.
          </p>
          <Link
            to="/products"
            className="inline-block px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-sm font-semibold hover:brightness-110 transition"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const tracking = getOrderTrackingInfo(order);
            const isExpanded = Boolean(expandedTracking[order.order_number]);
            const displayItems =
              order.items && order.items.length > 0
                ? order.items
                : [
                    {
                      id: `fallback-${order.id}`,
                      product_id: order.product_id,
                      product_name: order.product_name || 'Ordered Item',
                      quantity: order.quantity || 1,
                      unit_price: order.total_amount,
                      total_price: order.total_amount,
                      image_url: order.product_image,
                    },
                  ];

            return (
              <div
                key={order.id || order.order_number}
                className="bg-white rounded-2xl border border-cyan-200/80 p-5 sm:p-6 shadow-sm shadow-cyan-500/5 space-y-5"
              >
                {/* Top Row: Order ID, Separated Shipment & Payment Status Badges, Actions */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-cyan-100 pb-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-base text-[#101D3A]">
                        {order.order_number}
                      </span>
                      <StatusBadge prefix="Shipment Status" status={tracking.shipmentStatusKey} />
                      <StatusBadge prefix="Payment Status" status={tracking.paymentStatusKey} />
                    </div>
                    <p className="text-xs text-slate-500">
                      Order Date:{' '}
                      <strong className="text-[#101D3A]">
                        {order.created_at
                          ? new Date(order.created_at).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : 'Recent'}
                      </strong>{' '}
                      • Payment Method:{' '}
                      <strong className="text-[#101D3A]">{order.payment_method || 'Online'}</strong> •
                      Total Amount:{' '}
                      <strong className="text-[#101D3A]">
                        ₹{Number(order.total_amount).toLocaleString('en-IN')}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/orders/${encodeURIComponent(order.order_number)}`}
                      state={{ order }}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] text-white hover:brightness-110 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                    >
                      View Order
                    </Link>

                    <button
                      type="button"
                      onClick={() => toggleTracking(order.order_number)}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#4775FF] to-[#06D6E8] text-white hover:brightness-110 text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs shadow-cyan-500/20 transition cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      {isExpanded ? 'Hide Tracking' : 'Track Order'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onAskOrderAI?.(
                          `Where is my order ${order.order_number}? Status: ${tracking.shipmentStatusLabel}, Payment: ${tracking.paymentStatusLabel}, Carrier: ${tracking.shipmentInfo.courierName}, Tracking: ${tracking.shipmentInfo.trackingNumber}, Est. Delivery: ${tracking.shipmentInfo.expectedDelivery}`
                        )
                      }
                      className="px-3.5 py-2 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-[#101D3A] hover:bg-[#DDFBFF] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Bot className="w-3.5 h-3.5 text-[#0891B2]" /> Ask AI
                    </button>

                    {tracking.canCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setError('');
                          setModal({ type: 'cancel', order });
                        }}
                        className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-100/70 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel Order
                      </button>
                    )}

                    {tracking.canReturnOrRefund && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setError('');
                            setModal({ type: 'return', order });
                          }}
                          className="px-3.5 py-2 rounded-xl border border-cyan-200/80 text-slate-700 hover:bg-[#F8FAFF] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Request Return
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setError('');
                            setModal({ type: 'refund', order });
                          }}
                          className="px-3.5 py-2 rounded-xl border border-cyan-200/80 text-[#101D3A] hover:bg-[#F8FAFF] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" /> Request Refund
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Product Items & Order Details */}
                <div className="grid md:grid-cols-12 gap-4 text-sm">
                  <div className="md:col-span-7 space-y-2">
                    {displayItems.map((item, idx) => {
                      const imgSrc = resolveItemImage(item, order);
                      const qty = item.quantity || order.quantity || 1;
                      const itemPrice = Number(
                        item.total_price ?? item.unit_price ?? order.total_amount
                      );
                      return (
                        <div
                          key={item.id || `${order.id}-${idx}`}
                          className="flex items-center justify-between gap-3 bg-[#F8FAFF] border border-cyan-200/60 p-3 rounded-xl"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt={item.product_name || 'Product'}
                                className="w-12 h-12 rounded-xl object-cover border border-cyan-200/70 bg-white shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-xl bg-[#DDFBFF] text-[#0891B2] flex items-center justify-center shrink-0">
                                <ShoppingBag className="w-5 h-5" />
                              </div>
                            )}
                            <div className="min-w-0">
                              {item.product_id ? (
                                <Link
                                  to={`/products/${encodeURIComponent(item.product_id)}`}
                                  className="font-semibold text-xs sm:text-sm text-[#101D3A] hover:underline block truncate"
                                >
                                  {item.product_name}
                                </Link>
                              ) : (
                                <span className="font-semibold text-xs sm:text-sm text-[#101D3A] block truncate">
                                  {item.product_name}
                                </span>
                              )}
                              <p className="text-[11px] text-slate-500">
                                Qty: <strong>{qty}</strong>
                                {item.variant ? ` • Variant: ${item.variant}` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="font-bold text-xs sm:text-sm text-[#101D3A] shrink-0">
                            ₹{itemPrice.toLocaleString('en-IN')}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="md:col-span-5 text-xs text-slate-600 space-y-1.5 bg-[#F8FAFF] border border-cyan-200/60 p-3.5 rounded-xl">
                    <p className="font-bold text-[#101D3A] inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#0891B2]" /> Delivery & Payment Details
                    </p>
                    <p>
                      <span className="text-slate-400">Address:</span>{' '}
                      {order.shipping_address || 'Registered customer address'}
                    </p>
                    <p className="inline-flex items-center gap-1.5 flex-wrap">
                      <CreditCard className="w-3.5 h-3.5 text-[#4775FF]" />
                      <span>
                        Payment: <strong className="text-[#101D3A]">{tracking.paymentStatusLabel}</strong>{' '}
                        ({order.payment_method || 'Online'})
                      </span>
                    </p>
                    <p>
                      <span className="text-slate-400">Courier:</span>{' '}
                      <strong className="text-[#101D3A]">{tracking.shipmentInfo.courierName}</strong>{' '}
                      {tracking.shipmentInfo.trackingNumber !== 'Pending dispatch' &&
                        `• Tracking: ${tracking.shipmentInfo.trackingNumber}`}
                    </p>
                  </div>
                </div>

                {/* Visual Tracking Timeline + Expandable Shipment Details */}
                <OrderTrackingPanel
                  tracking={tracking}
                  expanded={isExpanded}
                  onRefresh={() => handleRefreshSingleOrder(order)}
                  refreshing={refreshingOrder === order.order_number}
                  lastSyncedAt={lastSyncedAt}
                />

                {/* Quick AI Order Support Prompts */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                  <span className="text-slate-400 font-semibold mr-1 inline-flex items-center gap-1">
                    <Bot className="w-3 h-3 text-[#0891B2]" /> Quick AI Check:
                  </span>
                  {[
                    `When will my order ${order.order_number} arrive?`,
                    `Has my order ${order.order_number} been shipped?`,
                    `Why is my delivery delayed for ${order.order_number}?`,
                    `Can I cancel my order ${order.order_number}?`,
                    `What is my tracking number for ${order.order_number}?`,
                  ].map((promptText) => (
                    <button
                      key={promptText}
                      type="button"
                      onClick={() => onAskOrderAI?.(promptText)}
                      className="px-2.5 py-1 rounded-full bg-[#F8FAFF] border border-cyan-200/70 text-[#101D3A] hover:bg-[#DDFBFF] hover:border-cyan-300 transition cursor-pointer"
                    >
                      {promptText.replace(` for ${order.order_number}`, '').replace(` ${order.order_number}`, '')}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Return / Cancellation / Refund Requests */}
      {requests.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-bold text-[#101D3A]">Cancellation, Return & Refund Requests</h2>
          <div className="bg-white rounded-2xl border border-cyan-200/80 divide-y divide-cyan-100">
            {requests.map((r) => (
              <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-[#101D3A]">
                    {r.request_number} • <span className="capitalize">{r.request_type}</span> ({r.order_number})
                  </p>
                  <p className="text-xs text-slate-500">{r.reason}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-[#101D3A]">
                    ₹{Number(r.amount).toLocaleString('en-IN')}
                  </span>
                  <StatusBadge status={r.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 bg-[#101D3A]/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl border border-cyan-200/80">
            <h3 className="text-lg font-bold text-[#101D3A] capitalize">
              Confirm {modal.type} — {modal.order.order_number}
            </h3>
            <p className="text-xs text-slate-500">
              {modal.type === 'refund'
                ? 'Refund requests are created in pending_approval status and require authorized human review before payout.'
                : `By confirming, your ${modal.type} request for ₹${Number(modal.order.total_amount).toLocaleString('en-IN')} will be submitted per SupportX policy.`}
            </p>
            {error && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {error}
              </div>
            )}
            <form onSubmit={submitAction} className="space-y-3">
              <textarea
                required
                minLength={5}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={`Enter reason for ${modal.type}...`}
                className="w-full p-3 rounded-xl border border-cyan-200/80 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400/35"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-4 py-2 rounded-xl border border-cyan-200/80 text-sm font-medium text-[#101D3A] hover:bg-[#F8FAFF]"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-sm font-semibold hover:brightness-110"
                >
                  Confirm & Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
