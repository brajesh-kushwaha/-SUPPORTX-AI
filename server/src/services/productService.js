import { getDb } from '../db/index.js';

export async function searchProducts(filters = {}) {
  const db = getDb();
  return db.searchProducts(filters);
}

export async function getProductById(id) {
  return getDb().getProductById(id);
}

export async function compareProducts(ids) {
  const products = await getDb().getProductByIds(ids);
  return products;
}
