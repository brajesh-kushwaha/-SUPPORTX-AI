import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { StoredOrderRecord, useStore } from '@/context/StoreContext';
import { formatINR } from '@/data/catalogData';

export function OrderDetailsPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const location = useLocation();
  const routeState = (location.state as { order?: StoredOrderRecord } | null) || null;
  const { resolveOrder, products } = useStore();

  const [order, setOrder] = useState<StoredOrderRecord | null>(routeState?.order || null);
  const [loading, setLoading] = useState(!routeState?.order);
  const [trackingExpanded, setTrackingExpanded] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!orderId) return;
      if (routeState?.order && routeState.order.order_number === orderId) {
        setOrder(routeState.order);
        setLoading(false);
        return;
      }
      setLoading(true);
      const found = await resolveOrder(decodeURIComponent(orderId));
      if (active) {
        setOrder(found);
        setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#101D3A]" />
        <p className="text-sm font-medium">Loading order details...</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <ShoppingBag className="w-12 h-12 mx-auto text-slate-500" />
        <h1 className="text-2xl font-bold text-[#101D3A]">Order Not Found</h1>
        <p className="text-sm text-slate-500">
          Could not locate order <span className="font-mono">{orderId}</span> in your session or order history.
        </p>
        <div className="flex justify-center gap-3">
          <Link to="/orders" className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-sm font-semibold">
            View Orders
          </Link>
          <Link to="/products" className="px-4 py-2 rounded-xl border border-cyan-200/80 text-sm font-semibold text-slate-700">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const firstItem = order.items?.[0];
  const matchedProduct = products.find(
    (p) =>
      p.id === (order.product_id || firstItem?.product_id) ||
      p.name.toLowerCase() === (order.product_name || firstItem?.product_name || firstItem?.name || '').toLowerCase()
  );
  const targetProductId = order.product_id || firstItem?.product_id || matchedProduct?.id;
  const displayProductName =
    order.product_name || firstItem?.product_name || firstItem?.name || 'Ordered Product';
  const displayImage = order.product_image || firstItem?.image_url || matchedProduct?.images[0];
  const displayVariant = order.variant || firstItem?.variant;
  const displayQty = order.quantity || firstItem?.quantity || 1;
  const isDemo = Boolean(order.isSimulated || order.is_mock || String(order.order_number).includes('DEMO'));

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#101D3A]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Orders</span>
        </Link>

        {isDemo && (
          <span className="px-3 py-1 rounded-full bg-[#F8FAFF] text-[#101D3A] border border-cyan-200/80 text-xs font-bold">
            Demo Order (Simulated)
          </span>
        )}
      </div>

      {/* Confirmation Hero */}
      <div className="bg-white rounded-3xl border border-cyan-200/80 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cyan-100 pb-5">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#F8FAFF] text-[#101D3A] flex items-center justify-center shrink-0">
              <PackageCheck className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#101D3A]">
                {order.order_status} • {order.payment_status}
              </p>
              <h1 className="text-2xl font-extrabold text-[#101D3A]">
                Order #{order.order_number}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {isDemo
                  ? 'This is a simulated Demo Order for platform testing — no real payment was charged.'
                  : 'Verified SupportX order record.'}
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-slate-500">Order Total</p>
            <p className="text-2xl font-extrabold text-[#101D3A]">
              {formatINR(order.total_amount, order.currency || 'INR')}
            </p>
          </div>
        </div>

        {/* Purchased Product Card */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-2xl bg-[#F8FAFF] border border-cyan-200/80">
          {displayImage ? (
            <img
              src={displayImage}
              alt={displayProductName}
              className="w-20 h-20 rounded-xl object-cover border border-cyan-200/80 bg-white shrink-0"
            />
          ) : (
            <div className="w-20 h-20 rounded-xl bg-[#DDFBFF] flex items-center justify-center text-slate-500 shrink-0">
              <ShoppingBag className="w-7 h-7" />
            </div>
          )}

          <div className="flex-1 min-w-0 space-y-1">
            <h2 className="text-base font-bold text-[#101D3A] truncate">{displayProductName}</h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              {displayVariant && (
                <span>
                  Variant: <strong>{displayVariant}</strong>
                </span>
              )}
              <span>
                Quantity: <strong>{displayQty}</strong>
              </span>
              {order.seller_name && (
                <span>
                  Seller: <strong>{order.seller_name}</strong>
                </span>
              )}
              <span>
                Price: <strong>{formatINR(order.total_amount, order.currency || 'INR')}</strong>
              </span>
            </div>
          </div>

          {targetProductId && (
            <Link
              to={`/products/${encodeURIComponent(targetProductId)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-cyan-200/80 text-xs font-semibold text-[#101D3A] hover:bg-[#F8FAFF] transition shrink-0"
            >
              <span>View Product Details</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {/* Tracking Info */}
        {trackingExpanded && (
          <div className="p-4 rounded-2xl bg-[#F8FAFF] border border-cyan-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#101D3A] font-bold text-sm">
                <Truck className="w-4 h-4 text-[#101D3A]" />
                <span>Order Tracking & Delivery</span>
              </div>
              <span className="text-xs font-mono text-[#101D3A]">
                Tracking ID: {order.tracking_number || 'Pending dispatch'}
              </span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#101D3A] font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Order Placed</span>
              </div>
              <div className="flex items-center gap-2 text-[#101D3A] font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>Status: {order.order_status}</span>
              </div>
              <div className="text-slate-500">
                Est. Delivery: <strong>{order.estimated_delivery || '3-5 business days'}</strong>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 pt-2">
          {targetProductId && (
            <Link
              to={`/products/${encodeURIComponent(targetProductId)}`}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] text-white text-sm font-semibold hover:brightness-110 transition"
            >
              View Product Details
            </Link>
          )}
          <button
            type="button"
            onClick={() => setTrackingExpanded((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-sm font-semibold hover:brightness-110 transition"
          >
            {trackingExpanded ? 'Hide Tracking Details' : 'Track Order'}
          </button>
          <Link
            to="/orders"
            className="px-4 py-2.5 rounded-xl border border-cyan-200/80 bg-white text-slate-700 text-sm font-semibold hover:bg-[#F8FAFF] transition"
          >
            View Order
          </Link>
          <Link
            to="/products"
            className="px-4 py-2.5 rounded-xl border border-cyan-200/80 bg-[#F8FAFF] text-[#101D3A] text-sm font-semibold hover:bg-[#F8FAFF] transition"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
