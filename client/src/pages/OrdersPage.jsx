import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Truck, RefreshCw, XCircle, RotateCcw, Bot } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { SIMULATED_ORDERS_KEY } from '../components/OrderProductModal';

const SIMULATED_ORDERS = [
  {
    id: 'sim-ord-1',
    order_number: 'SX-2026-1001',
    status: 'shipped',
    payment_status: 'paid',
    payment_method: 'UPI',
    total_amount: 2499,
    shipping_address: '42 Indiranagar 100ft Rd, Bengaluru, KA 560038',
    tracking_number: 'BD-99482710IN',
    carrier: 'BlueDart Express',
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    items: [{ id: 'i1', product_name: 'boAt Rockerz 550 ANC Wireless Headphones', quantity: 1, total_price: 2499 }],
  },
  {
    id: 'sim-ord-2',
    order_number: 'SX-2026-1002',
    status: 'delivered',
    payment_status: 'paid',
    payment_method: 'Credit Card',
    total_amount: 6999,
    shipping_address: '42 Indiranagar 100ft Rd, Bengaluru, KA 560038',
    tracking_number: 'DLV-44219081IN',
    carrier: 'Delhivery Air',
    created_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    items: [{ id: 'i2', product_name: 'Amazfit GTS 4 Mini Smart Watch', quantity: 1, total_price: 6999 }],
  },
];

export function OrdersPage({ onAskOrderAI }) {
  const { user, login } = useAuth();
  const [orders, setOrders] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // { type: 'cancel'|'return'|'refund', order }
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  async function loadOrders() {
    if (!user) return;
    const readSimOrders = () => {
      try {
        const extra = JSON.parse(localStorage.getItem(SIMULATED_ORDERS_KEY) || '[]');
        return [...extra, ...SIMULATED_ORDERS];
      } catch {
        return SIMULATED_ORDERS;
      }
    };
    if (user.isSimulated) {
      setOrders(readSimOrders());
      setRequests([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get('/orders');
      setOrders(res.data.orders);
      setRequests(res.data.requests);
    } catch {
      setOrders(readSimOrders());
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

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
    try {
      const endpoint = `/orders/${modal.order.order_number}/${modal.type}`;
      const res = await api.post(endpoint, { reason, confirmed: true });
      setFeedback(res.data.message);
      setModal(null);
      setReason('');
      await loadOrders();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-[#101D3A]">My Orders & Requests</h1>
        <p className="text-sm text-slate-500">
          Track real-time shipments or initiate policy-verified cancellations, returns, and refunds.
        </p>
      </div>

      {feedback && (
        <div className="p-4 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-[#101D3A] text-sm">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-[#DDFBFF] animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-cyan-200/80 p-8 text-center text-sm text-slate-500">
          No orders found on this account.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="bg-white rounded-2xl border border-cyan-200/80 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cyan-100 pb-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-[#101D3A]">{order.order_number}</span>
                    <StatusBadge status={order.status} />
                    <StatusBadge status={order.payment_status} />
                  </div>
                  <p className="text-xs text-slate-500">
                    Placed {new Date(order.created_at).toLocaleDateString('en-IN')} • {order.payment_method} • Total:{' '}
                    <strong className="text-[#101D3A]">₹{Number(order.total_amount).toLocaleString('en-IN')}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/orders/${encodeURIComponent(order.order_number)}`}
                    state={{ order }}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] text-white hover:brightness-110 text-xs font-semibold inline-flex items-center gap-1 transition"
                  >
                    View Order
                  </Link>
                  <button
                    onClick={() => onAskOrderAI(`Where is my order ${order.order_number}?`)}
                    className="px-3 py-1.5 rounded-xl bg-[#F8FAFF] text-[#101D3A] hover:bg-[#F8FAFF] text-xs font-semibold inline-flex items-center gap-1"
                  >
                    <Bot className="w-3.5 h-3.5" /> Ask AI
                  </button>

                  {['placed', 'confirmed', 'packed'].includes(order.status) && (
                    <button
                      onClick={() => {
                        setError('');
                        setModal({ type: 'cancel', order });
                      }}
                      className="px-3 py-1.5 rounded-xl border border-cyan-200/80 text-[#101D3A] hover:bg-[#F8FAFF] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel Order
                    </button>
                  )}

                  {order.status === 'delivered' && (
                    <>
                      <button
                        onClick={() => {
                          setError('');
                          setModal({ type: 'return', order });
                        }}
                        className="px-3 py-1.5 rounded-xl border border-cyan-200/80 text-slate-700 hover:bg-[#F8FAFF] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Request Return
                      </button>
                      <button
                        onClick={() => {
                          setError('');
                          setModal({ type: 'refund', order });
                        }}
                        className="px-3 py-1.5 rounded-xl border border-cyan-200/80 text-[#101D3A] hover:bg-[#F8FAFF] text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Request Refund
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-1.5">
                  {(order.items || []).map((item, idx) => (
                    <div key={item.id || `${order.id}-${idx}`} className="flex items-center justify-between text-xs bg-[#F8FAFF] p-2.5 rounded-xl">
                      {item.product_id ? (
                        <Link
                          to={`/products/${encodeURIComponent(item.product_id)}`}
                          className="font-medium text-[#101D3A] hover:underline"
                        >
                          {item.product_name} × {item.quantity}
                        </Link>
                      ) : (
                        <span className="font-medium text-[#101D3A]">
                          {item.product_name} × {item.quantity}
                        </span>
                      )}
                      <span className="font-semibold text-[#101D3A]">
                        ₹{Number(item.total_price ?? item.unit_price ?? order.total_amount).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="text-xs text-slate-500 space-y-1 bg-[#F8FAFF] p-3 rounded-xl">
                  <p className="font-semibold text-[#101D3A] inline-flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#101D3A]" /> Delivery Details
                  </p>
                  <p>Address: {order.shipping_address}</p>
                  <p>
                    Carrier: {order.carrier || 'Pending'}{' '}
                    {order.tracking_number && `• Tracking: ${order.tracking_number}`}
                  </p>
                </div>
              </div>
            </div>
          ))}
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
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-[#101D3A] capitalize">
              Confirm {modal.type} — {modal.order.order_number}
            </h3>
            <p className="text-xs text-slate-500">
              {modal.type === 'refund'
                ? 'Refund requests are created in pending_approval status and require authorized human review before payout.'
                : `By confirming, your ${modal.type} request for ₹${modal.order.total_amount} will be submitted per SupportX policy.`}
            </p>
            {error && (
              <div className="p-2.5 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-[#101D3A] text-xs">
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
                className="w-full p-3 rounded-xl border border-cyan-200/80 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModal(null)}
                  className="px-4 py-2 rounded-xl border border-cyan-200/80 text-sm font-medium"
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
