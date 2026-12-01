import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import axios from 'axios';
import api from '@/services/api';
import {
  ComparisonResult,
  DEMO_FALLBACK_CATALOG,
  EXPRESS_FALLBACK_PRODUCTS,
  ExpressProductShape,
  FASTAPI_URL,
  UnifiedProduct,
  formatINR,
  fromComparisonResult,
  fromExpressProduct,
  matchFallbackCatalogForChat,
} from '@/data/catalogData';
import { SIMULATED_ORDERS_KEY } from '@/components/OrderProductModal';

const WISHLIST_STORAGE_KEY = 'supportx_wishlist_v1';
const RECENTLY_VIEWED_KEY = 'supportx_recently_viewed_v1';
const CHAT_HISTORY_KEY = 'supportx_chat_history_v1';
const CHAT_CONV_KEY = 'supportx_chat_conv_v1';
const CHAT_PRODUCT_CTX_KEY = 'supportx_chat_product_ctx_v1';

export interface PersistentChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  intent?: string;
  sentiment?: string;
  urgency?: string;
  agentFlow?: string[];
  data?: {
    products?: any[];
    order?: any;
    ticket?: any;
    comparison?: any;
    [key: string]: any;
  };
  productContextId?: string | null;
  createdAt?: string;
}

export interface StoredOrderRecord {
  id: string;
  order_number: string;
  product_id?: string;
  product_name: string;
  product_image?: string;
  variant?: string;
  quantity?: number;
  seller_name?: string;
  marketplace?: string;
  shipping_address?: string;
  payment_method?: string;
  order_status: string;
  payment_status: string;
  total_amount: number;
  currency?: string;
  tracking_number?: string;
  estimated_delivery?: string;
  return_status?: string;
  is_mock?: boolean;
  isSimulated?: boolean;
  created_at?: string;
  items?: Array<{
    product_id?: string;
    product_name?: string;
    name?: string;
    quantity?: number;
    unit_price?: number;
    price?: number;
    image_url?: string;
    variant?: string;
  }>;
}

const DEFAULT_WELCOME_MESSAGE: PersistentChatMessage = {
  id: 'welcome-1',
  sender: 'assistant',
  text: 'Welcome to SupportX Multi-Agent AI! Ask me to recommend products, compare marketplace prices, explain product specs, track your orders, or escalate a support issue.',
  agentFlow: ['Orchestrator Ready (5 Agents)'],
};

interface StoreContextValue {
  products: UnifiedProduct[];
  loadingCatalog: boolean;
  resolveProduct: (productId: string) => Promise<UnifiedProduct | null>;
  registerComparisonProducts: (comps: ComparisonResult[]) => void;
  registerExpressProducts: (prods: ExpressProductShape[]) => void;
  getRelatedProducts: (productId: string) => UnifiedProduct[];
  getCheaperAlternatives: (productId: string) => UnifiedProduct[];
  wishlist: UnifiedProduct[];
  wishlistIds: Set<string>;
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (product: UnifiedProduct) => Promise<boolean>;
  removeFromWishlist: (productId: string) => Promise<void>;
  recentlyViewed: UnifiedProduct[];
  recordRecentlyViewed: (product: UnifiedProduct) => void;
  saveDemoOrder: (order: StoredOrderRecord) => void;
  resolveOrder: (orderId: string) => Promise<StoredOrderRecord | null>;
  chatMessages: PersistentChatMessage[];
  chatConversationId: string | null;
  chatLoading: boolean;
  activeProductContext: UnifiedProduct | null;
  setActiveProductContext: (product: UnifiedProduct | null) => void;
  sendChatPrompt: (text: string, productContext?: UnifiedProduct | null) => Promise<void>;
  clearChatHistory: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function safeReadJson<T>(storage: Storage, key: string, fallback: T): T {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [catalogMap, setCatalogMap] = useState<Record<string, UnifiedProduct>>(() => {
    const initial: Record<string, UnifiedProduct> = {};
    for (const p of EXPRESS_FALLBACK_PRODUCTS) {
      const u = fromExpressProduct(p);
      initial[u.id] = u;
    }
    for (const comp of DEMO_FALLBACK_CATALOG) {
      const u = fromComparisonResult(comp, DEMO_FALLBACK_CATALOG);
      initial[u.id] = u;
    }
    return initial;
  });
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [wishlist, setWishlist] = useState<UnifiedProduct[]>(() =>
    safeReadJson<UnifiedProduct[]>(localStorage, WISHLIST_STORAGE_KEY, [])
  );

  const [recentlyViewed, setRecentlyViewed] = useState<UnifiedProduct[]>(() =>
    safeReadJson<UnifiedProduct[]>(localStorage, RECENTLY_VIEWED_KEY, [])
  );

  const [chatMessages, setChatMessages] = useState<PersistentChatMessage[]>(() => {
    const saved = safeReadJson<PersistentChatMessage[]>(sessionStorage, CHAT_HISTORY_KEY, []);
    return saved.length > 0 ? saved : [DEFAULT_WELCOME_MESSAGE];
  });
  const [chatConversationId, setChatConversationId] = useState<string | null>(() =>
    sessionStorage.getItem(CHAT_CONV_KEY)
  );
  const [activeProductContext, setActiveProductContextState] = useState<UnifiedProduct | null>(() =>
    safeReadJson<UnifiedProduct | null>(sessionStorage, CHAT_PRODUCT_CTX_KEY, null)
  );
  const [chatLoading, setChatLoading] = useState(false);

  // Sync persistent browser storages
  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(recentlyViewed));
    } catch {
      // ignore
    }
  }, [recentlyViewed]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(chatMessages));
    } catch {
      // ignore
    }
  }, [chatMessages]);

  useEffect(() => {
    try {
      if (chatConversationId) sessionStorage.setItem(CHAT_CONV_KEY, chatConversationId);
      else sessionStorage.removeItem(CHAT_CONV_KEY);
    } catch {
      // ignore
    }
  }, [chatConversationId]);

  const setActiveProductContext = useCallback((product: UnifiedProduct | null) => {
    setActiveProductContextState(product);
    try {
      if (product) sessionStorage.setItem(CHAT_PRODUCT_CTX_KEY, JSON.stringify(product));
      else sessionStorage.removeItem(CHAT_PRODUCT_CTX_KEY);
    } catch {
      // ignore
    }
  }, []);

  const registerComparisonProducts = useCallback((comps: ComparisonResult[]) => {
    if (!Array.isArray(comps) || comps.length === 0) return;
    setCatalogMap((prev) => {
      const next = { ...prev };
      for (const comp of comps) {
        if (!comp?.product?.id) continue;
        const unified = fromComparisonResult(comp, comps);
        next[unified.id] = unified;
      }
      return next;
    });
  }, []);

  const registerExpressProducts = useCallback((prods: ExpressProductShape[]) => {
    if (!Array.isArray(prods) || prods.length === 0) return;
    setCatalogMap((prev) => {
      const next = { ...prev };
      for (const p of prods) {
        if (!p?.id) continue;
        const existing = next[p.id];
        const unified = fromExpressProduct(p);
        // Preserve multi-offer comparison if already populated
        if (existing && existing.offers.length > 1) {
          next[p.id] = { ...unified, offers: existing.offers, summary: existing.summary };
        } else {
          next[p.id] = unified;
        }
      }
      return next;
    });
  }, []);

  // Load Express, Shopify Storefront & FastAPI catalogs on startup
  useEffect(() => {
    let active = true;
    async function hydrateCatalogs() {
      setLoadingCatalog(true);
      await Promise.allSettled([
        api.get('/products').then((res) => {
          if (active && Array.isArray(res.data?.products)) {
            registerExpressProducts(res.data.products);
          }
        }),
        api.get('/shopify/products?limit=12').then((res) => {
          if (active && Array.isArray(res.data?.products)) {
            registerExpressProducts(res.data.products);
          }
        }),
        FASTAPI_URL
          ? axios
              .get(`${FASTAPI_URL}/api/products?page=1&page_size=50`, { timeout: 3500 })
              .then((res) => {
                if (active && Array.isArray(res.data?.products)) {
                  registerComparisonProducts(res.data.products);
                }
              })
          : Promise.resolve(),
      ]);
      if (active) setLoadingCatalog(false);
    }
    hydrateCatalogs();
    return () => {
      active = false;
    };
  }, [registerComparisonProducts, registerExpressProducts]);

  const products = useMemo(() => Object.values(catalogMap), [catalogMap]);

  const resolveProduct = useCallback(
    async (productId: string): Promise<UnifiedProduct | null> => {
      if (!productId) return null;
      if (catalogMap[productId]) {
        // Also try refreshing full multi-marketplace offers from FastAPI in background if prod-*
        if (productId.startsWith('prod-')) {
          try {
            const res = await axios.get(`${FASTAPI_URL}/api/products/${productId}`, { timeout: 2500 });
            if (res.data?.product?.id) {
              const allSiblings = Object.values(catalogMap).map((u) => ({
                product: {
                  id: u.id,
                  canonical_name: u.name,
                  brand: u.brand,
                  model: u.model,
                  gtin: u.gtin,
                  category: u.category,
                  image_url: u.images[0] || null,
                  description: u.description,
                  specifications: u.specifications,
                },
                offers: u.offers,
                summary: u.summary || {
                  best_deal_marketplace: null,
                  best_total_cost: null,
                  highest_total_cost: null,
                  potential_savings: 0,
                  savings_percentage: 0,
                  claim: '',
                  sources_checked: u.offers.length,
                },
              }));
              const refreshed = fromComparisonResult(res.data, allSiblings);
              setCatalogMap((prev) => ({ ...prev, [refreshed.id]: refreshed }));
              return refreshed;
            }
          } catch {
            return catalogMap[productId];
          }
        }
        return catalogMap[productId];
      }

      // Direct Shopify Storefront lookup
      if (productId.startsWith('shopify-')) {
        try {
          const handle = productId.replace(/^shopify-/, '');
          const res = await api.get(`/shopify/products/${encodeURIComponent(handle)}`);
          if (res.data?.product?.id) {
            registerExpressProducts([res.data.product]);
            return fromExpressProduct(res.data.product);
          }
        } catch {
          // ignore
        }
      }

      // Direct FastAPI lookup
      if (FASTAPI_URL) {
        try {
          const res = await axios.get(`${FASTAPI_URL}/api/products/${productId}`, { timeout: 3500 });
          if (res.data?.product?.id) {
            const unified = fromComparisonResult(res.data);
            setCatalogMap((prev) => ({ ...prev, [unified.id]: unified }));
            return unified;
          }
        } catch {
          // Fallback to Express catalog refresh
        }
      }

      try {
        const res = await api.get('/products');
        if (Array.isArray(res.data?.products)) {
          registerExpressProducts(res.data.products);
          const match = res.data.products.find((p: ExpressProductShape) => p.id === productId);
          if (match) return fromExpressProduct(match);
        }
      } catch {
        // ignore
      }

      return null;
    },
    [catalogMap, registerExpressProducts]
  );

  const getRelatedProducts = useCallback(
    (productId: string): UnifiedProduct[] => {
      const target = catalogMap[productId];
      if (!target) return products.slice(0, 4);
      const sameCategory = products.filter(
        (p) => p.id !== productId && p.category.toLowerCase() === target.category.toLowerCase()
      );
      if (sameCategory.length >= 4) return sameCategory.slice(0, 4);
      const extras = products.filter(
        (p) => p.id !== productId && !sameCategory.some((s) => s.id === p.id)
      );
      return [...sameCategory, ...extras].slice(0, 4);
    },
    [catalogMap, products]
  );

  const getCheaperAlternatives = useCallback(
    (productId: string): UnifiedProduct[] => {
      const target = catalogMap[productId];
      if (!target) return [];
      return products
        .filter(
          (p) =>
            p.id !== productId &&
            p.currentPrice > 0 &&
            p.currentPrice < target.currentPrice &&
            (p.category.toLowerCase() === target.category.toLowerCase() || p.brand === target.brand)
        )
        .sort((a, b) => a.currentPrice - b.currentPrice)
        .slice(0, 4);
    },
    [catalogMap, products]
  );

  const wishlistIds = useMemo(() => new Set(wishlist.map((w) => w.id)), [wishlist]);

  const isInWishlist = useCallback((productId: string) => wishlistIds.has(productId), [wishlistIds]);

  const toggleWishlist = useCallback(
    async (product: UnifiedProduct): Promise<boolean> => {
      const exists = wishlistIds.has(product.id);
      const token = localStorage.getItem('supportx_token');
      if (exists) {
        setWishlist((prev) => prev.filter((item) => item.id !== product.id));
        if (token && product.id.startsWith('prod-')) {
          axios
            .delete(`${FASTAPI_URL}/api/wishlist/${product.id}`, {
              headers: { Authorization: `Bearer ${token}` },
            })
            .catch(() => {});
        }
        return false;
      } else {
        setWishlist((prev) => [product, ...prev.filter((item) => item.id !== product.id)]);
        if (token && product.id.startsWith('prod-')) {
          axios
            .post(
              `${FASTAPI_URL}/api/wishlist`,
              { product_id: product.id },
              { headers: { Authorization: `Bearer ${token}` } }
            )
            .catch(() => {});
        }
        return true;
      }
    },
    [wishlistIds]
  );

  const removeFromWishlist = useCallback(async (productId: string) => {
    setWishlist((prev) => prev.filter((item) => item.id !== productId));
    const token = localStorage.getItem('supportx_token');
    if (token && productId.startsWith('prod-')) {
      axios
        .delete(`${FASTAPI_URL}/api/wishlist/${productId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .catch(() => {});
    }
  }, []);

  const recordRecentlyViewed = useCallback((product: UnifiedProduct) => {
    if (!product?.id) return;
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((item) => item.id !== product.id);
      return [product, ...filtered].slice(0, 10);
    });
  }, []);

  const saveDemoOrder = useCallback((order: StoredOrderRecord) => {
    try {
      const existing = safeReadJson<StoredOrderRecord[]>(localStorage, SIMULATED_ORDERS_KEY, []);
      const next = [
        order,
        ...existing.filter(
          (o) => o.order_number !== order.order_number && o.id !== order.id
        ),
      ];
      localStorage.setItem(SIMULATED_ORDERS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const resolveOrder = useCallback(async (orderId: string): Promise<StoredOrderRecord | null> => {
    if (!orderId) return null;
    const localOrders = safeReadJson<StoredOrderRecord[]>(localStorage, SIMULATED_ORDERS_KEY, []);
    const localMatch = localOrders.find(
      (o) => o.id === orderId || o.order_number === orderId
    );
    if (localMatch) return localMatch;

    // Check Express orders API
    try {
      const res = await api.get('/orders');
      const list = (res.data?.orders || []) as StoredOrderRecord[];
      const match = list.find((o) => o.id === orderId || o.order_number === orderId);
      if (match) return match;
    } catch {
      // ignore if guest/simulated
    }

    // Check FastAPI orders endpoint
    const token = localStorage.getItem('supportx_token');
    if (token) {
      try {
        const res = await axios.get(`${FASTAPI_URL}/api/orders/${orderId}`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 3000,
        });
        if (res.data) {
          return {
            id: res.data.id,
            order_number: res.data.order_id,
            product_id: res.data.product_id,
            product_name: res.data.product_name,
            product_image: res.data.product_image,
            seller_name: res.data.seller_name,
            total_amount: res.data.total_amount,
            currency: res.data.currency || 'INR',
            order_status: res.data.order_status,
            payment_status: res.data.payment_status,
            tracking_number: res.data.tracking_id,
            estimated_delivery: res.data.estimated_delivery,
            return_status: res.data.return_status,
            is_mock: Boolean(res.data.is_mock),
            isSimulated: Boolean(res.data.is_mock),
            created_at: res.data.created_at,
          };
        }
      } catch {
        // ignore
      }
    }

    return null;
  }, []);

  function buildLocalProductAnswer(question: string, p: UnifiedProduct): PersistentChatMessage {
    const q = question.toLowerCase();
    let answer = '';
    const related = getRelatedProducts(p.id);
    const cheaper = getCheaperAlternatives(p.id);

    if (q.includes('cheaper') || q.includes('alternative')) {
      if (cheaper.length > 0) {
        const lines = cheaper
          .map(
            (c) =>
              `• ${c.name} (${c.brand}) — ${formatINR(c.currentPrice, c.currency)} (${c.marketplace})`
          )
          .join('\n');
        answer = `Cheaper alternatives to ${p.name} (${formatINR(p.currentPrice, p.currency)}):\n${lines}`;
      } else {
        answer = `No verified cheaper alternative in ${p.category} was found in the current catalog below ${formatINR(p.currentPrice, p.currency)}. Here are related products you can inspect:`;
      }
      return {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: answer,
        intent: 'cheaper_alternative',
        agentFlow: ['Sales Assistant Agent', 'Price Comparison Engine'],
        data: { products: (cheaper.length > 0 ? cheaper : related).slice(0, 3) },
        productContextId: p.id,
        createdAt: new Date().toISOString(),
      };
    }

    if (q.includes('spec')) {
      const entries = Object.entries(p.specifications || {});
      answer =
        entries.length > 0
          ? `Specifications for ${p.name}:\n` +
            entries.map(([k, v]) => `• ${k}: ${v}`).join('\n')
          : `Detailed technical specifications for ${p.name} are currently unavailable from this listing. Description: ${p.description || 'Unavailable'}`;
    } else if (q.includes('availab') || q.includes('stock') || q.includes('delivery')) {
      answer = `${p.name} availability & delivery:\n• Status: ${p.availability}\n• Marketplace / Seller: ${p.marketplace} (${p.seller})\n• Delivery Estimate: ${p.deliveryEstimate || 'Unavailable'}\n• Shipping: ${
        p.shippingCost === null || p.shippingCost === undefined
          ? 'Unavailable (Final checkout price may vary.)'
          : p.shippingCost === 0
          ? 'Free Shipping'
          : formatINR(p.shippingCost, p.currency)
      }`;
    } else if (q.includes('pros') || q.includes('cons')) {
      const pros: string[] = [];
      const cons: string[] = [];
      if (p.discountPct && p.discountPct > 0) pros.push(`${p.discountPct}% verified discount off original price`);
      if (p.rating && p.rating >= 4.4) pros.push(`Strong rating (${p.rating}★ across ${p.reviewCount ?? 'verified'} reviews)`);
      if (p.shippingCost === 0) pros.push('Free shipping on selected offer');
      if (p.features.length > 0) pros.push(...p.features.slice(0, 2));
      if (!p.deliveryEstimate) cons.push('Estimated delivery timeline not provided by seller');
      if (p.shippingCost === null || p.shippingCost === undefined) cons.push('Shipping charges unavailable — final checkout price may vary');
      if (p.stockQuantity !== null && p.stockQuantity !== undefined && p.stockQuantity <= 5) cons.push(`Limited stock (${p.stockQuantity} left)`);
      if (cons.length === 0) cons.push('Compare variants & marketplace shipping fees before final checkout');

      answer = `Pros & Cons for ${p.name}:\n\nPros:\n${(pros.length ? pros : ['Competitive price for category']).map((x) => `✓ ${x}`).join('\n')}\n\nCons / Notes:\n${cons.map((x) => `! ${x}`).join('\n')}`;
    } else if (q.includes('compare')) {
      if (p.offers.length > 1) {
        answer =
          `Marketplace price comparison for ${p.name}:\n` +
          p.offers
            .map(
              (o) =>
                `• #${o.rank} ${o.marketplace} (${o.seller}): ${formatINR(o.total_estimated_cost, o.currency)} total ${
                  o.is_best_deal ? '— Lowest price among the sources checked.' : ''
                }`
            )
            .join('\n');
      } else {
        const peer = related[0];
        answer = peer
          ? `Side-by-side comparison:\n• ${p.name}: ${formatINR(p.currentPrice, p.currency)} (${p.rating ?? 'N/A'}★, ${p.availability})\n• ${peer.name}: ${formatINR(peer.currentPrice, peer.currency)} (${peer.rating ?? 'N/A'}★, ${peer.availability})`
          : `${p.name} is currently listed at ${formatINR(p.currentPrice, p.currency)} on ${p.marketplace}.`;
      }
      return {
        id: `a-${Date.now()}`,
        sender: 'assistant',
        text: answer,
        intent: 'compare_product',
        agentFlow: ['Price Comparison Agent'],
        data: { products: [p, ...related.slice(0, 2)] },
        productContextId: p.id,
        createdAt: new Date().toISOString(),
      };
    } else {
      answer = `${p.name} by ${p.brand} (${p.category}):\n${p.description || 'No description provided.'}\n• Current Best Price: ${formatINR(p.currentPrice, p.currency)} on ${p.marketplace}\n• Availability: ${p.availability}${p.rating ? `\n• Rating: ${p.rating}★ (${p.reviewCount ?? 0} reviews)` : ''}`;
    }

    return {
      id: `a-${Date.now()}`,
      sender: 'assistant',
      text: answer,
      intent: 'product_context_qa',
      agentFlow: ['Customer Understanding', 'Product Intelligence Agent'],
      data: { products: [p] },
      productContextId: p.id,
      createdAt: new Date().toISOString(),
    };
  }

  const sendChatPrompt = useCallback(
    async (rawText: string, explicitProduct?: UnifiedProduct | null) => {
      const trimmed = rawText.trim();
      if (!trimmed || chatLoading) return;

      const ctxProduct = explicitProduct !== undefined ? explicitProduct : activeProductContext;
      if (explicitProduct) {
        setActiveProductContext(explicitProduct);
      }

      const userMsg: PersistentChatMessage = {
        id: `u-${Date.now()}`,
        sender: 'user',
        text: trimmed,
        productContextId: ctxProduct?.id || null,
        createdAt: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, userMsg]);
      setChatLoading(true);

      const isProductContextualQuery =
        Boolean(ctxProduct) &&
        /\b(explain this|compare with|cheaper alternative|specifications|availability|pros and cons)\b/i.test(
          trimmed
        );

      if (isProductContextualQuery && ctxProduct) {
        const localReply = buildLocalProductAnswer(trimmed, ctxProduct);
        setChatMessages((prev) => [...prev, localReply]);
        setChatLoading(false);
        return;
      }

      const enrichedMessage = ctxProduct
        ? `[Context Product: ${ctxProduct.name} | Brand: ${ctxProduct.brand} | Price: ${formatINR(ctxProduct.currentPrice, ctxProduct.currency)} | ID: ${ctxProduct.id}] ${trimmed}`
        : trimmed;

      try {
        const res = await api.post('/chat/message', {
          message: enrichedMessage,
          conversationId: chatConversationId,
        });
        if (res.data?.conversation?.id) setChatConversationId(res.data.conversation.id);
        else if (res.data?.conversationId) setChatConversationId(res.data.conversationId);

        const aiMsg = res.data?.aiMessage;
        const msgProducts =
          aiMsg?.metadata?.data?.products ||
          aiMsg?.metadata?.products ||
          res.data?.data?.products;
        if (Array.isArray(msgProducts)) {
          registerExpressProducts(msgProducts);
        }

        if (!aiMsg && !res.data?.reply) {
          throw new Error('Non-API response');
        }

        const assistantMsg: PersistentChatMessage = {
          id: aiMsg?.id || `a-${Date.now()}`,
          sender: 'assistant',
          text: aiMsg?.content || res.data?.reply || 'Response received.',
          intent: aiMsg?.metadata?.understanding?.intent || aiMsg?.metadata?.intent || res.data?.intent,
          sentiment: aiMsg?.metadata?.understanding?.sentiment || aiMsg?.metadata?.sentiment || res.data?.sentiment,
          urgency: aiMsg?.metadata?.understanding?.priority || aiMsg?.metadata?.urgency || res.data?.urgency,
          agentFlow: aiMsg?.agent_name
            ? [aiMsg.agent_name]
            : res.data?.agentFlow || ['SupportX Multi-Agent AI'],
          data: aiMsg?.metadata?.data || aiMsg?.metadata || res.data?.data,
          productContextId: ctxProduct?.id || null,
          createdAt: new Date().toISOString(),
        };
        setChatMessages((prev) => [...prev, assistantMsg]);
      } catch {
        if (ctxProduct) {
          const fallbackReply = buildLocalProductAnswer(trimmed, ctxProduct);
          setChatMessages((prev) => [...prev, fallbackReply]);
        } else {
          const localCatalogMatch = matchFallbackCatalogForChat(trimmed);
          setChatMessages((prev) => [
            ...prev,
            {
              id: `a-${Date.now()}`,
              sender: 'assistant',
              text: localCatalogMatch.reply,
              intent: 'product_recommendation',
              agentFlow: ['Sales Assistant Agent', 'Catalog Index'],
              data: { products: localCatalogMatch.products },
              createdAt: new Date().toISOString(),
            },
          ]);
        }
      } finally {
        setChatLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeProductContext, chatConversationId, chatLoading, products, registerExpressProducts, setActiveProductContext]
  );

  const clearChatHistory = useCallback(() => {
    setChatMessages([DEFAULT_WELCOME_MESSAGE]);
    setChatConversationId(null);
    setActiveProductContext(null);
    try {
      sessionStorage.removeItem(CHAT_HISTORY_KEY);
      sessionStorage.removeItem(CHAT_CONV_KEY);
      sessionStorage.removeItem(CHAT_PRODUCT_CTX_KEY);
    } catch {
      // ignore
    }
  }, [setActiveProductContext]);

  return (
    <StoreContext.Provider
      value={{
        products,
        loadingCatalog,
        resolveProduct,
        registerComparisonProducts,
        registerExpressProducts,
        getRelatedProducts,
        getCheaperAlternatives,
        wishlist,
        wishlistIds,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
        recentlyViewed,
        recordRecentlyViewed,
        saveDemoOrder,
        resolveOrder,
        chatMessages,
        chatConversationId,
        chatLoading,
        activeProductContext,
        setActiveProductContext,
        sendChatPrompt,
        clearChatHistory,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
