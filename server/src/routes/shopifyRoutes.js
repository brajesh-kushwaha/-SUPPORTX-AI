import { Router } from 'express';
import {
  createShopifyCart,
  fetchShopifyProduct,
  fetchShopifyProducts,
  getShopifyConfigStatus,
} from '../services/shopifyStorefrontService.js';

const router = Router();

router.get('/status', (_req, res) => {
  res.json(getShopifyConfigStatus());
});

router.get('/products', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const limit = Number(req.query.limit || 12);
    const result = await fetchShopifyProducts({ query: q, limit });
    res.json({
      products: result.products,
      count: result.products.length,
      source: result.status.mode,
      storeDomain: result.status.storeDomain,
    });
  } catch (err) {
    res.status(502).json({
      error: err.message || 'Unable to query Shopify Storefront API.',
      products: [],
      source: getShopifyConfigStatus().mode,
    });
  }
});

router.get('/products/:handle', async (req, res) => {
  try {
    const result = await fetchShopifyProduct(req.params.handle);
    if (!result.product) {
      return res.status(404).json({ error: 'Shopify product not found.' });
    }
    return res.json({
      product: result.product,
      source: result.status.mode,
      storeDomain: result.status.storeDomain,
    });
  } catch (err) {
    return res.status(502).json({ error: err.message || 'Unable to fetch Shopify product.' });
  }
});

router.post('/cart', async (req, res) => {
  try {
    const { variantId, quantity } = req.body || {};
    const cart = await createShopifyCart({ variantId, quantity });
    res.status(201).json(cart);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Unable to create Shopify cart.' });
  }
});

export default router;
