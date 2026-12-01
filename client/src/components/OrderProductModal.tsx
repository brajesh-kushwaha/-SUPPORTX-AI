import { useState, FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X, Check, Star, ShoppingBag, PackageCheck, Loader2, ShieldCheck } from 'lucide-react';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';

export interface ProductItem {
  id: string;
  name: string;
  brand?: string;
  category?: string;
  description?: string;
  price: number;
  mrp?: number;
  stock_quantity?: number;
  rating?: number;
  review_count?: number;
  features?: string[];
  specs?: Record<string, string>;
  image_url?: string;
}

interface OrderProductModalProps {
  product: ProductItem | null;
  onClose: () => void;
  onOrderSuccess?: (orderNumber: string, product: ProductItem, totalAmount: number) => void;
}

export const SIMULATED_ORDERS_KEY = 'supportx_simulated_orders';

export function OrderProductModal({ product, onClose, onOrderSuccess }: OrderProductModalProps) {
  const { user, login, loginSimulated } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [shippingAddress, setShippingAddress] = useState(
    '42 Indiranagar 100ft Rd, Bengaluru, KA 560038'
  );
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Credit Card' | 'Debit Card' | 'Cash on Delivery'>('UPI');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<{
    order_number: string;
    total_amount: number;
    tracking_number?: string;
  } | null>(null);

  if (!product) return null;

  const totalAmount = Number(product.price) * quantity;
  const availableStock =
    typeof product.stock_quantity === 'number' ? product.stock_quantity : 10;
  const mrpValue = Number(product.mrp || product.price || 0);
  const discount =
    mrpValue > product.price
      ? Math.round(((mrpValue - product.price) / mrpValue) * 100)
      : 0;

  async function handleQuickCustomerAuth() {
    setError('');
    try {
      await login('aarav@customer.com', 'SupportX@123', true);
    } catch {
      loginSimulated(
        {
          id: 'demo-customer-1',
          full_name: 'Aarav Sharma',
          email: 'aarav@customer.com',
          role: 'customer',
        },
        true
      );
    }
  }

  async function handlePlaceOrder(e: FormEvent) {
    e.preventDefault();
    if (!product || submitting) return;
    setError('');
    setSubmitting(true);

    try {
      const hasJwt = Boolean(localStorage.getItem('supportx_token'));
      const canUseExpressOrder = hasJwt && !user?.isSimulated && !product.id.startsWith('prod-');
      if (canUseExpressOrder) {
        try {
          const res = await api.post('/orders', {
            productId: product.id,
            quantity,
            shippingAddress,
            paymentMethod,
            confirmed: true,
          });
          if (res.data?.order) {
            const ord = res.data.order;
            setPlacedOrder(ord);
            onOrderSuccess?.(ord.order_number, product, ord.total_amount);
            return;
          }
        } catch {
          // Fall back seamlessly to local Demo Order persistence if Express /orders is unreachable or 405 on static deploy
        }
      }

      // Simulated / local Demo Order persistence
      const orderNumber = `SX-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const trackingNumber = `SX-${Math.floor(10000000 + Math.random() * 90000000)}IN`;
      const simOrder = {
        id: `sim-ord-${Date.now()}`,
        order_number: orderNumber,
        product_id: product.id,
        product_name: product.name,
        product_image: product.image_url,
        status: 'confirmed',
        order_status: 'Confirmed',
        payment_status: paymentMethod === 'Cash on Delivery' ? 'pending' : 'paid',
        payment_method: paymentMethod,
        total_amount: totalAmount,
        shipping_address: shippingAddress.trim(),
        tracking_number: trackingNumber,
        carrier: 'BlueDart Express',
        isSimulated: true,
        is_mock: true,
        created_at: new Date().toISOString(),
        items: [
          {
            id: `item-${Date.now()}`,
            product_id: product.id,
            product_name: product.name,
            quantity,
            total_price: totalAmount,
          },
        ],
      };
      try {
        const existing = JSON.parse(localStorage.getItem(SIMULATED_ORDERS_KEY) || '[]');
        localStorage.setItem(SIMULATED_ORDERS_KEY, JSON.stringify([simOrder, ...existing]));
      } catch {
        // Ignore storage error
      }
      setPlacedOrder(simOrder);
      onOrderSuccess?.(orderNumber, product, totalAmount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-[#101D3A]/65 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-cyan-200/80">
        {/* Header */}
        <div className="p-5 border-b border-cyan-100 flex items-start justify-between gap-3">
          <div className="flex gap-3.5 items-center min-w-0">
            <img
              src={product.image_url || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=80'}
              alt={product.name}
              className="w-16 h-16 rounded-2xl object-cover bg-[#F8FAFF] shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-bold text-[#101D3A]">{product.brand}</span>
                <span>•</span>
                <span>{product.category}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-0.5 text-[#101D3A] font-semibold">
                  <Star className="w-3 h-3 fill-amber-400 text-cyan-200" /> {product.rating}
                </span>
              </div>
              <h3 className="font-bold text-[#101D3A] text-base leading-snug mt-0.5">
                {product.name}
              </h3>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-lg font-extrabold text-[#101D3A]">
                  ₹{Number(product.price).toLocaleString('en-IN')}
                </span>
                {mrpValue > product.price && (
                  <>
                    <span className="text-xs text-slate-500 line-through">
                      ₹{mrpValue.toLocaleString('en-IN')}
                    </span>
                    <span className="text-[11px] font-bold text-[#101D3A] bg-[#F8FAFF] px-2 py-0.5 rounded-full">
                      {discount}% OFF
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product modal"
            className="p-1.5 rounded-xl text-slate-500 hover:text-slate-700 hover:bg-[#F8FAFF]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <p className="text-xs text-slate-500 leading-relaxed">{product.description}</p>

          {(product.features?.length || 0) > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {product.features!.map((f) => (
                <span
                  key={f}
                  className="inline-flex items-center gap-1 text-[11px] bg-[#F8FAFF] text-slate-700 px-2.5 py-1 rounded-lg"
                >
                  <Check className="w-3 h-3 text-[#101D3A]" /> {f}
                </span>
              ))}
            </div>
          )}

          {product.specs && Object.keys(product.specs).length > 0 && (
            <div className="grid grid-cols-2 gap-2 p-3 rounded-2xl bg-[#F8FAFF] border border-cyan-100 text-xs">
              {Object.entries(product.specs).map(([k, v]) => (
                <div key={k}>
                  <span className="text-slate-500 capitalize">{k}: </span>
                  <span className="font-semibold text-[#101D3A]">{v}</span>
                </div>
              ))}
            </div>
          )}

          {placedOrder ? (
            <div className="p-4 rounded-2xl bg-[#F8FAFF] border border-cyan-200/80 space-y-2.5">
              <div className="flex items-center gap-2 text-[#101D3A] font-bold text-sm">
                <PackageCheck className="w-5 h-5 text-[#101D3A]" />
                Order Confirmed — {placedOrder.order_number}
              </div>
              <p className="text-xs text-[#101D3A]">
                Your order for <strong>{product.name}</strong> (×{quantity}) totaling{' '}
                <strong>₹{Number(placedOrder.total_amount).toLocaleString('en-IN')}</strong> has been placed!
                {placedOrder.tracking_number && (
                  <> Tracking ID: <code className="font-mono">{placedOrder.tracking_number}</code></>
                )}
              </p>
              <div className="flex gap-2 pt-1">
                <Link
                  to="/orders"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 text-xs font-semibold"
                >
                  View in My Orders
                </Link>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-white border border-cyan-200/80 text-[#101D3A] text-xs font-semibold"
                >
                  Done
                </button>
              </div>
            </div>
          ) : product.stock_quantity === 0 ? (
            <div className="p-3.5 rounded-2xl bg-[#F8FAFF] border border-cyan-200/80 text-[#101D3A] text-xs font-semibold">
              This item is currently out of stock. Ask SupportX AI for in-stock alternatives!
            </div>
          ) : !user ? (
            <div className="p-4 rounded-2xl bg-[#F8FAFF] border border-cyan-200/80 space-y-2.5">
              <p className="text-xs text-[#101D3A] font-semibold inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#101D3A]" /> Sign in required to place an order
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleQuickCustomerAuth}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 text-xs font-semibold"
                >
                  Quick Demo Login (Aarav)
                </button>
                <Link
                  to="/login"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-white border border-cyan-200/80 text-[#101D3A] text-xs font-semibold"
                >
                  Go to Login Page
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePlaceOrder} className="space-y-3 pt-2 border-t border-cyan-100">
              {error && (
                <div className="p-2.5 rounded-xl bg-[#F8FAFF] border border-cyan-200/80 text-[#101D3A] text-xs">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">Quantity</label>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-cyan-200/80 text-xs bg-white"
                  >
                    {[1, 2, 3, 4, 5]
                      .filter((n) => n <= availableStock)
                      .map((n) => (
                        <option key={n} value={n}>
                          {n} ({availableStock} available)
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}
                    className="w-full px-3 py-2 rounded-xl border border-cyan-200/80 text-xs bg-white"
                  >
                    <option value="UPI">UPI</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Cash on Delivery">Cash on Delivery</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Shipping Address
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-cyan-200/80 text-xs"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div>
                  <p className="text-[11px] text-slate-500">Order Total</p>
                  <p className="text-lg font-extrabold text-[#101D3A]">
                    ₹{totalAmount.toLocaleString('en-IN')}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] hover:brightness-110 text-white shadow-sm shadow-cyan-500/20 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Placing Order...
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" /> Confirm &amp; Place Order
                    </>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
