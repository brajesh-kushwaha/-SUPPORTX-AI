import { getDb } from '../db/index.js';

export async function searchKnowledgeBase(query) {
  const db = getDb();
  const [faqs, policies] = await Promise.all([db.searchFaqs(query), db.listPolicies()]);
  const q = (query || '').toLowerCase();
  const matchingPolicies = q
    ? policies.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
    : policies;
  return { faqs, policies: matchingPolicies };
}
