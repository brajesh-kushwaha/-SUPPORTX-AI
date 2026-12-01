import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Heart,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import axios from 'axios';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { StoredOrderRecord, useStore } from '@/context/StoreContext';
import { FASTAPI_URL, Offer, UnifiedProduct, formatINR } from '@/data/catalogData';

const AI_CONTEXT_ACTIONS = [
  'Explain this product',
  'Compare with another product',
  'Find a cheaper alternative',
  'Check product specifications',
  'Check availability',
  'Show pros and cons',
];

export function ProductDetailsPage() {
  const { productId } = useParams<{ productId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    resolveProduct,
    getRelatedProducts,
    getCheaperAlternatives,
    isInWishlist,
    toggleWishlist,
    recentlyViewed,
    recordRecentlyViewed,
    saveDemoOrder,
    setActiveProductContext,
    sendChatPrompt,
  } = useStore();

  const [product, setProduct] = useState<UnifiedProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedOffer, setSelectedOffer] = useState<Offer | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [buying, setBuying] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      if (!productId) return;
      setLoading(true);
      setStatusNotice('');
      setSelectedImageIdx(0);
      setSelectedVariantIdx(0);
      const found = await resolveProduct(productId);
      if (!active) return;
      setProduct(found);
      if (found) {
        recordRecentlyViewed(found);
        const best = found.offers.find((o) => o.is_best_deal) || found.offers[0] || null;
        setSelectedOffer(best);
      }
      setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#101D3A]" />
        <p className="text-sm font-medium">Loading verified product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F8FAFF] flex items-center justify-center text-slate-500">
          <Package className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-[#101D3A]">Product Not Found</h1>
        <p className="text-sm text-slate-500">
          We could not locate product ID <span className="font-mono">{productId}</span> in the active catalog.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            to="/products"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-sm font-semibold hover:brightness-110"
          >
            Back to Products
          </Link>
          <Link
            to="/compare"
            className="px-4 py-2 rounded-xl border border-cyan-200/80 bg-white text-slate-700 text-sm font-semibold hover:bg-[#F8FAFF]"
          >
            Search Price Comparison
          </Link>
        </div>
      </div>
    );
  }

  const activeVariantObj = product.variants[selectedVariantIdx] || null;
  const activePrice = activeVariantObj?.price ?? selectedOffer?.product_price ?? product.currentPrice;
  const activeOriginal = selectedOffer?.original_price ?? product.originalPrice;
  const activeDiscount =
    selectedOffer?.discount_pct && selectedOffer.discount_pct > 0
      ? selectedOffer.discount_pct
      : product.discountPct;
  const activeCurrency = activeVariantObj?.currency || selectedOffer?.currency || product.currency || 'INR';
  const activeMarketplace = selectedOffer?.marketplace || product.marketplace;
  const activeSeller = selectedOffer?.seller || product.seller;
  const activeSellerUrl = selectedOffer?.source_url || product.sellerUrl;
  const activeAvailability = selectedOffer?.availability || product.availability;
  const activeDelivery = selectedOffer?.delivery_estimate ?? product.deliveryEstimate;
  const activeShipping =
    selectedOffer !== null ? selectedOffer.shipping_cost : product.shippingCost;
  const activeRating = selectedOffer?.rating ?? product.rating;
  const activeReviews = selectedOffer?.review_count ?? product.reviewCount;
  const activeTimestamp = selectedOffer?.collected_at || product.lastUpdated;
  const activeVariantLabel = activeVariantObj?.label || 'Standard';
  const activeShopifyVariantId = activeVariantObj?.shopifyVariantId;

  async function handleShopifyCartCheckout() {
    if (!activeShopifyVariantId || buying) return;
    setBuying(true);
    setStatusNotice('');
    try {
      const res = await api.post('/shopify/cart', {
        variantId: activeShopifyVariantId,
        quantity,
      });
      if (res.data?.checkoutUrl) {
        setStatusNotice('Shopify Cart created! Opening Shopify checkout in a new tab.');
        window.open(res.data.checkoutUrl, '_blank', 'noopener,noreferrer');
      } else {
        setStatusNotice('Shopify Cart created, but checkout URL is unavailable.');
      }
    } catch (err: any) {
      setStatusNotice(err?.message || 'Unable to create Shopify checkout cart.');
    } finally {
      setBuying(false);
    }
  }

  const wishlisted = isInWishlist(product.id);
  const relatedProducts = getRelatedProducts(product.id);
  const cheaperAlternatives = getCheaperAlternatives(product.id);
  const images = product.images;
  const currentImg = images[selectedImageIdx] || '';

  async function handleBuyNow() {
    if (!product || buying) return;
    setBuying(true);
    setStatusNotice('');
    try {
      const token = localStorage.getItem('supportx_token');
      const unitPrice = activePrice;
      const totalAmount = Number((unitPrice * quantity).toFixed(2));
      const orderNum = `SX-DEMO-${Math.floor(100000 + Math.random() * 900000)}`;
      const trackingNum = `TRK-${orderNum}`;

      let createdOrder: StoredOrderRecord | null = null;

      // Try Express backend order endpoint for UUID catalog products when JWT is active
      if (token && !user?.isSimulated && !product.id.startsWith('prod-')) {
        try {
          const res = await api.post('/orders', {
            productId: product.id,
            quantity,
            shippingAddress: '42 Indiranagar 100ft Rd, Bengaluru, KA 560038',
            paymentMethod: 'UPI (Demo)',
            confirmed: true,
          });
          if (res.data?.order) {
            createdOrder = {
              ...res.data.order,
              product_id: product.id,
              product_name: product.name,
              product_image: currentImg,
              variant: activeVariantLabel,
              quantity,
              seller_name: activeSeller,
              marketplace: activeMarketplace,
              is_mock: true,
              isSimulated: true,
            };
          }
        } catch {
          // fall back to FastAPI or local simulated demo order
        }
      }

      // Try FastAPI demo order endpoint when JWT is active
      if (!createdOrder && token && !user?.isSimulated) {
        try {
          const res = await axios.post(
            `${FASTAPI_URL}/api/orders`,
            {
              product_id: product.id,
              product_name: product.name,
              product_image: currentImg || null,
              seller_name: `${activeSeller} (${activeMarketplace})`,
              variant: activeVariantLabel,
              quantity,
              unit_price: unitPrice,
              currency: activeCurrency,
            },
            { headers: { Authorization: `Bearer ${token}` }, timeout: 3500 }
          );
          if (res.data) {
            createdOrder = {
              id: res.data.id || orderNum,
              order_number: res.data.order_id || orderNum,
              product_id: product.id,
              product_name: res.data.product_name || product.name,
              product_image: res.data.product_image || currentImg,
              variant: activeVariantLabel,
              quantity,
              seller_name: res.data.seller_name || activeSeller,
              marketplace: activeMarketplace,
              order_status: res.data.order_status || 'Confirmed',
              payment_status: res.data.payment_status || 'Demo Paid',
              total_amount: res.data.total_amount ?? totalAmount,
              currency: res.data.currency || activeCurrency,
              tracking_number: res.data.tracking_id || trackingNum,
              estimated_delivery: res.data.estimated_delivery || activeDelivery || '3-5 business days (Demo)',
              is_mock: true,
              isSimulated: true,
              created_at: res.data.created_at || new Date().toISOString(),
            };
          }
        } catch {
          // fallback to local demo order
        }
      }

      if (!createdOrder) {
        createdOrder = {
          id: `sim-ord-${Date.now()}`,
          order_number: orderNum,
          product_id: product.id,
          product_name: product.name,
          product_image: currentImg,
          variant: activeVariantLabel,
          quantity,
          seller_name: activeSeller,
          marketplace: activeMarketplace,
          shipping_address: '42 Indiranagar 100ft Rd, Bengaluru, KA 560038',
          payment_method: 'Demo Instant Checkout',
          order_status: 'Confirmed',
          payment_status: 'Demo Paid',
          total_amount: totalAmount,
          currency: activeCurrency,
          tracking_number: trackingNum,
          estimated_delivery: activeDelivery || '3-5 business days (Demo)',
          is_mock: true,
          isSimulated: true,
          created_at: new Date().toISOString(),
          items: [
            {
              product_id: product.id,
              product_name: product.name,
              quantity,
              unit_price: unitPrice,
              image_url: currentImg,
              variant: activeVariantLabel,
            },
          ],
        };
      }

      saveDemoOrder(createdOrder);
      navigate(`/orders/${encodeURIComponent(createdOrder.order_number)}`, {
        state: { order: createdOrder, product },
      });
    } finally {
      setBuying(false);
    }
  }

  async function handleToggleWishlist() {
    if (!product) return;
    const saved = await toggleWishlist(product);
    setStatusNotice(saved ? 'Saved to your Wishlist.' : 'Removed from your Wishlist.');
  }

  function handleAskAI(customPrompt?: string) {
    if (!product) return;
    setActiveProductContext(product);
    if (customPrompt) {
      sendChatPrompt(customPrompt, product);
    } else {
      sendChatPrompt(`Explain this product: ${product.name}`, product);
    }
    navigate('/chat');
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Breadcrumb & Back Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-500">
          <Link to="/" className="hover:text-[#101D3A] transition">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link to="/products" className="hover:text-[#101D3A] transition">
            Products
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link
            to={`/products?category=${encodeURIComponent(product.category)}`}
            className="hover:text-[#101D3A] transition"
          >
            {product.category}
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#101D3A] font-semibold truncate max-w-[220px] sm:max-w-md">
            {product.name}
          </span>
        </nav>

        <button
          type="button"
          onClick={() => navigate('/products')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-cyan-200/80 bg-white text-xs sm:text-sm font-semibold text-slate-700 hover:bg-[#F8FAFF] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Products</span>
        </button>
      </div>

      {/* Main Product Panel */}
      <div className="grid lg:grid-cols-12 gap-8 bg-white rounded-3xl border border-cyan-200/80 p-5 sm:p-8 shadow-sm">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-5 space-y-4">
          <div className="relative aspect-square rounded-2xl bg-[#F8FAFF] border border-cyan-200/80 overflow-hidden flex items-center justify-center">
            {currentImg ? (
              <img
                src={currentImg}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center text-slate-500 p-6">
                <Package className="w-12 h-12 mx-auto mb-2" />
                <p className="text-sm font-medium">Product image unavailable</p>
              </div>
            )}

            {activeDiscount ? (
              <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-xs font-bold shadow">
                {activeDiscount}% OFF
              </span>
            ) : null}

            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label={wishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
              className={`absolute top-3 right-3 p-2.5 rounded-full border shadow-sm transition ${
                wishlisted
                  ? 'bg-[#F8FAFF] border-cyan-200/80 text-[#101D3A]'
                  : 'bg-white/90 border-cyan-200/80 text-slate-500 hover:text-[#101D3A]'
              }`}
            >
              <Heart className={`w-5 h-5 ${wishlisted ? 'fill-amber-400' : ''}`} />
            </button>
          </div>

          {/* Thumbnail Navigation */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {images.length > 0 ? (
              images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                    selectedImageIdx === idx
                      ? 'border-cyan-200/80 ring-2 ring-cyan-400/30'
                      : 'border-cyan-200/80 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt={`${product.name} view ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))
            ) : (
              <span className="text-xs text-slate-500">No additional thumbnails available.</span>
            )}
          </div>
        </div>

        {/* Right: Product Info & Actions */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-[#F8FAFF] text-[#101D3A] font-semibold uppercase tracking-wide">
                {product.brand || 'Brand Unavailable'}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#F8FAFF] text-slate-700 font-medium">
                {product.category}
              </span>
              {product.model && (
                <span className="px-2.5 py-1 rounded-full bg-[#F8FAFF] text-slate-500">
                  Model: {product.model}
                </span>
              )}
              {product.gtin && (
                <span className="px-2.5 py-1 rounded-full bg-[#F8FAFF] text-slate-500 font-mono">
                  GTIN: {product.gtin}
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101D3A] leading-tight">
              {product.name}
            </h1>

            {/* Rating & Availability Row */}
            <div className="flex flex-wrap items-center gap-4 text-sm">
              {activeRating ? (
                <div className="inline-flex items-center gap-1.5 text-[#101D3A] font-semibold">
                  <Star className="w-4 h-4 fill-amber-400 text-cyan-200" />
                  <span>{activeRating}</span>
                  <span className="text-slate-500 font-normal">
                    ({activeReviews !== null && activeReviews !== undefined ? `${activeReviews.toLocaleString('en-IN')} reviews` : 'review count unavailable'})
                  </span>
                </div>
              ) : (
                <span className="text-xs text-slate-500">Rating unavailable</span>
              )}

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  activeAvailability.toLowerCase().includes('out')
                    ? 'bg-[#F8FAFF] text-[#101D3A]'
                    : activeAvailability.toLowerCase().includes('unavail')
                    ? 'bg-[#F8FAFF] text-slate-500'
                    : 'bg-[#F8FAFF] text-[#101D3A]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {activeAvailability}
              </span>
            </div>

            {/* Pricing Box */}
            <div className="p-4 rounded-2xl bg-[#F8FAFF] border border-cyan-200/80 space-y-2">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-extrabold text-[#101D3A]">
                  {formatINR(activePrice, activeCurrency)}
                </span>
                {activeOriginal && activeOriginal > activePrice ? (
                  <span className="text-base text-slate-500 line-through">
                    {formatINR(activeOriginal, activeCurrency)}
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">Original MRP unavailable</span>
                )}
                {activeDiscount ? (
                  <span className="text-xs font-bold text-[#101D3A] bg-[#F8FAFF] px-2 py-0.5 rounded-full">
                    Save {activeDiscount}%
                  </span>
                ) : null}
              </div>

              <div className="grid sm:grid-cols-2 gap-2 text-xs text-slate-500 pt-1">
                <div className="flex items-center gap-1.5">
                  <Store className="w-4 h-4 text-[#101D3A] shrink-0" />
                  <span>
                    Marketplace: <strong>{activeMarketplace}</strong> • Seller:{' '}
                    <strong>{activeSeller}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#101D3A] shrink-0" />
                  <span>
                    Shipping:{' '}
                    {activeShipping === null || activeShipping === undefined ? (
                      <span className="text-[#101D3A] font-medium">
                        Unavailable (Final checkout price may vary.)
                      </span>
                    ) : activeShipping === 0 ? (
                      <span className="text-[#101D3A] font-semibold">Free</span>
                    ) : (
                      formatINR(activeShipping, activeCurrency)
                    )}
                    {activeDelivery ? ` • Est. ${activeDelivery}` : ' • Delivery estimate unavailable'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Last updated:{' '}
                  {activeTimestamp ? new Date(activeTimestamp).toLocaleString() : 'Timestamp unavailable'}
                </span>
              </div>
            </div>

            {/* Description */}
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Description
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">
                {product.description || 'Detailed product description unavailable from seller listing.'}
              </p>
            </div>

            {/* Variant Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Variant Selection
                </span>
                <span className="text-xs text-slate-500">{activeVariantLabel}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant, idx) => {
                  const isCurrent =
                    (variant.targetProductId && variant.targetProductId === product.id) ||
                    selectedVariantIdx === idx;
                  return (
                    <button
                      key={`${variant.label}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (variant.targetProductId && variant.targetProductId !== product.id) {
                          navigate(`/products/${encodeURIComponent(variant.targetProductId)}`);
                        } else {
                          setSelectedVariantIdx(idx);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition ${
                        isCurrent
                          ? 'bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white border-cyan-200/80 shadow-sm'
                          : 'bg-white text-slate-700 border-cyan-200/80 hover:border-cyan-200/80'
                      }`}
                    >
                      {variant.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Listing / Seller Selector when multiple marketplace offers exist */}
            {product.offers.length > 1 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Marketplace Offer ({product.offers.length} verified sources)
                </span>
                <div className="grid sm:grid-cols-3 gap-2">
                  {product.offers.map((offer) => {
                    const isSelected = selectedOffer?.listing_id === offer.listing_id;
                    return (
                      <button
                        key={offer.listing_id}
                        type="button"
                        onClick={() => setSelectedOffer(offer)}
                        className={`text-left p-2.5 rounded-xl border transition ${
                          isSelected
                            ? 'border-cyan-200/80 bg-[#F8FAFF]'
                            : 'border-cyan-200/80 bg-white hover:border-cyan-200/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#101D3A]">{offer.marketplace}</span>
                          {offer.is_best_deal && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white">
                              LOWEST
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-extrabold text-[#101D3A] mt-0.5">
                          {formatINR(offer.total_estimated_cost, offer.currency)}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{offer.seller}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity + Primary 5 Action Buttons */}
            <div className="space-y-3 pt-2">
              {statusNotice && (
                <div className="text-xs font-medium text-[#101D3A] bg-[#F8FAFF] border border-cyan-200/80 px-3 py-2 rounded-xl">
                  {statusNotice}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 bg-[#F8FAFF] px-3 py-2 rounded-xl">
                  <span>Qty:</span>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="bg-transparent font-bold text-[#101D3A] focus:outline-none"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>

                {product.supportsDirectOrder && (
                  <button
                    type="button"
                    disabled={buying || activeAvailability.toLowerCase().includes('out')}
                    onClick={handleBuyNow}
                    className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-sm font-bold hover:brightness-110 disabled:opacity-50 transition shadow-sm"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{buying ? 'Placing Demo Order...' : 'Buy Now (Demo Order)'}</span>
                  </button>
                )}

                {product.isShopifyProduct && activeShopifyVariantId && (
                  <button
                    type="button"
                    disabled={buying}
                    onClick={handleShopifyCartCheckout}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-cyan-50 border border-cyan-300 text-[#101D3A] hover:bg-[#DDFBFF] text-sm font-semibold disabled:opacity-50 transition"
                  >
                    <ExternalLink className="w-4 h-4 text-[#0891B2]" />
                    <span>Shopify Cart Checkout</span>
                  </button>
                )}

                <Link
                  to={`/compare/${encodeURIComponent(product.id)}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] text-white text-sm font-semibold hover:brightness-110 transition"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  <span>Compare Prices</span>
                </Link>

                <button
                  type="button"
                  onClick={handleToggleWishlist}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition ${
                    wishlisted
                      ? 'bg-[#F8FAFF] border-cyan-200/80 text-[#101D3A]'
                      : 'bg-white border-cyan-200/80 text-slate-700 hover:bg-[#F8FAFF]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${wishlisted ? 'fill-amber-400 text-[#101D3A]' : ''}`} />
                  <span>{wishlisted ? 'Wishlisted' : 'Add to Wishlist'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleAskAI()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B2CF5] via-[#4775FF] to-[#06D6E8] text-white text-xs sm:text-sm font-semibold hover:opacity-95 transition"
                >
                  <Bot className="w-4 h-4" />
                  <span>Ask AI About This Product</span>
                </button>

                {activeSellerUrl ? (
                  <a
                    href={activeSellerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-cyan-200/80 bg-white text-slate-700 text-xs sm:text-sm font-semibold hover:bg-[#F8FAFF] transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>View Seller Website</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8FAFF] text-slate-500 text-xs">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Seller URL unavailable for this listing
                  </span>
                )}
              </div>

              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#101D3A] shrink-0" />
                Orders placed via Buy Now create a clearly marked Demo Order inside SupportX AI. Marketplace checkout links open the official seller page in a new tab.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications & Contextual AI Quick Questions */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-cyan-200/80 p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#101D3A]">Specifications & Features</h2>
          {Object.keys(product.specifications).length > 0 ? (
            <div className="grid sm:grid-cols-2 gap-3">
              {Object.entries(product.specifications).map(([key, val]) => (
                <div key={key} className="p-3 rounded-xl bg-[#F8FAFF] border border-cyan-200/80">
                  <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                    {key}
                  </p>
                  <p className="text-sm font-semibold text-[#101D3A] mt-0.5">{val}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">Specifications unavailable for this product.</p>
          )}

          {product.features.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                Key Features
              </p>
              <div className="flex flex-wrap gap-2">
                {product.features.map((feat) => (
                  <span
                    key={feat}
                    className="px-3 py-1 rounded-full bg-[#F8FAFF] text-[#101D3A] text-xs font-medium"
                  >
                    {feat}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-gradient-to-br from-[#101D3A] via-[#13284D] to-[#17365A] text-white rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-cyan-200" />
            <h2 className="text-lg font-bold">Ask AI About {product.brand}</h2>
          </div>
          <p className="text-xs text-cyan-200">
            Click any contextual prompt below to analyze this exact product inside SupportX AI Chat while preserving conversation history.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {AI_CONTEXT_ACTIONS.map((actionText) => (
              <button
                key={actionText}
                type="button"
                onClick={() => handleAskAI(actionText)}
                className="text-left px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-medium text-white transition"
              >
                {actionText}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cheaper Alternatives (when available) */}
      {cheaperAlternatives.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#101D3A]">Cheaper Alternatives</h2>
            <Link to={`/compare/${encodeURIComponent(product.id)}`} className="text-xs font-semibold text-[#101D3A] hover:underline">
              Compare All Prices
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cheaperAlternatives.map((item) => (
              <Link
                key={item.id}
                to={`/products/${encodeURIComponent(item.id)}`}
                className="bg-white rounded-2xl border border-cyan-200/80 p-4 hover:shadow-md hover:border-cyan-200/80 transition flex flex-col justify-between gap-3"
              >
                <div className="aspect-[4/3] rounded-xl bg-[#F8FAFF] overflow-hidden">
                  {item.images[0] ? (
                    <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-[#101D3A]">{item.brand}</p>
                  <p className="text-sm font-bold text-[#101D3A] line-clamp-2">{item.name}</p>
                  <p className="text-base font-extrabold text-[#101D3A] mt-1">
                    {formatINR(item.currentPrice, item.currency)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#101D3A]">Related Products</h2>
            <Link to="/products" className="text-xs font-semibold text-[#101D3A] hover:underline">
              Browse Catalog
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedProducts.map((item) => (
              <Link
                key={item.id}
                to={`/products/${encodeURIComponent(item.id)}`}
                className="bg-white rounded-2xl border border-cyan-200/80 p-4 hover:shadow-md hover:border-cyan-200/80 transition flex flex-col justify-between gap-3"
              >
                <div className="aspect-[4/3] rounded-xl bg-[#F8FAFF] overflow-hidden">
                  {item.images[0] ? (
                    <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                  ) : null}
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-[#101D3A]">{item.brand}</p>
                  <p className="text-sm font-bold text-[#101D3A] line-clamp-2">{item.name}</p>
                  <p className="text-base font-extrabold text-[#101D3A] mt-1">
                    {formatINR(item.currentPrice, item.currency)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed Products */}
      {recentlyViewed.length > 1 && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-[#101D3A]">Recently Viewed Products</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {recentlyViewed
              .filter((rv) => rv.id !== product.id)
              .slice(0, 5)
              .map((item) => (
                <Link
                  key={item.id}
                  to={`/products/${encodeURIComponent(item.id)}`}
                  className="bg-white rounded-2xl border border-cyan-200/80 p-3 hover:shadow-md hover:border-cyan-200/80 transition space-y-2"
                >
                  <div className="aspect-[4/3] rounded-xl bg-[#F8FAFF] overflow-hidden">
                    {item.images[0] ? (
                      <img src={item.images[0]} alt={item.name} className="w-full h-full object-cover" />
                    ) : null}
                  </div>
                  <p className="text-xs font-bold text-[#101D3A] line-clamp-2">{item.name}</p>
                  <p className="text-sm font-extrabold text-[#101D3A]">
                    {formatINR(item.currentPrice, item.currency)}
                  </p>
                </Link>
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
