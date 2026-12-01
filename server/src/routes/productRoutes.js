import { Router } from 'express';
import { searchProducts, getProductById, compareProducts } from '../services/productService.js';
import { searchBrightDataMarket } from '../services/brightDataService.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { q, category, maxPrice, minPrice, inStock, sort } = req.query;
    const products = await searchProducts({
      query: q || undefined,
      category: category || undefined,
      maxPrice: maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : undefined,
      minPrice: minPrice !== undefined && minPrice !== '' ? Number(minPrice) : undefined,
      inStockOnly: inStock === 'true',
      sort: sort || undefined,
    });
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.get('/compare', async (req, res, next) => {
  try {
    const ids = String(req.query.ids || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const products = await compareProducts(ids);
    res.json({ products });
  } catch (err) {
    next(err);
  }
});

router.get('/market-lookup', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.status(400).json({ error: 'Query parameter q is required.' });
    const result = await searchBrightDataMarket(q);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

export default router;
