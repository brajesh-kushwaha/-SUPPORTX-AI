import { searchProducts } from '../services/productService.js';
import { generateTextResponse } from './geminiClient.js';

export async function runSalesAssistantAgent({ understanding, message }) {
  const { category, max_price, min_price, product_keywords, compare_mode } =
    understanding.extracted_entities || {};

  // Query real product catalog using extracted constraints
  let products = await searchProducts({
    category: category || undefined,
    maxPrice: max_price || undefined,
    minPrice: min_price || undefined,
    query: !category && product_keywords ? product_keywords : undefined,
    inStockOnly: true,
    sort: max_price ? 'price_desc' : 'rating',
  });

  // Broaden search if strict keyword filter returned empty while category/budget was given
  if (products.length === 0 && (category || max_price)) {
    products = await searchProducts({
      category: category || undefined,
      maxPrice: max_price || undefined,
      inStockOnly: true,
      sort: 'rating',
    });
  }

  // Check if user asked about a specific out-of-stock item so we can suggest alternatives
  let outOfStockMatches = [];
  if (products.length === 0 && product_keywords) {
    const allMatches = await searchProducts({ query: product_keywords });
    outOfStockMatches = allMatches.filter((p) => p.stock_quantity === 0);
    if (outOfStockMatches.length > 0) {
      products = await searchProducts({
        category: outOfStockMatches[0].category,
        inStockOnly: true,
        sort: 'rating',
      });
    }
  }

  if (products.length === 0) {
    const alternatives = await searchProducts({ inStockOnly: true, sort: 'rating' });
    const topAlts = alternatives.slice(0, 3);
    return {
      agent: 'Sales Assistant Agent',
      reply:
        `I couldn't find an exact in-stock match for those filters${max_price ? ` under ₹${max_price.toLocaleString('en-IN')}` : ''}. ` +
        `Here are our top-rated in-stock products you might like instead:`,
      data: { products: topAlts, alternativesSuggested: true },
    };
  }

  const isDetailOrOrder = /\b(explain|details|specs|specifications|pros|cons|features|warranty|buy|order|purchase)\b/i.test(message);
  const wantsList = /\b(list|all|catalog|give me|show me)\b/i.test(message) && !max_price && !category && !product_keywords;
  const topProducts = products.slice(0, compare_mode ? 3 : wantsList ? 6 : isDetailOrOrder && product_keywords ? 1 : 4);

  const fallbackSalesText = () => {
    if (isDetailOrOrder && topProducts.length === 1) {
      const p = topProducts[0];
      const specLines = Object.entries(p.specs || {})
        .map(([k, v]) => `• **${k}:** ${v}`)
        .join('\n');
      const prosLines = (p.features || []).map((f) => `✓ ${f}`).join('\n');
      const discount = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;
      const buyNote = /\b(buy|order|purchase)\b/i.test(message)
        ? `\n\nReady to place an order? Click **Buy** on the **${p.name}** card below to choose quantity, shipping address, and payment method.`
        : '';

      return (
        `**${p.name}** (${p.brand}) — **₹${p.price.toLocaleString('en-IN')}**` +
        `${p.mrp > p.price ? ` (MRP ₹${p.mrp.toLocaleString('en-IN')}, ${discount}% off)` : ''}\n` +
        `Rating: ${p.rating}★ (${p.review_count || 0} reviews) • Stock: ${p.stock_quantity > 0 ? `${p.stock_quantity} available` : 'Out of stock'}\n\n` +
        `${p.description}\n\n` +
        (specLines ? `**Specifications:**\n${specLines}\n\n` : '') +
        (prosLines ? `**Key Pros & Highlights:**\n${prosLines}\n` : '') +
        `\n**Notes:** Standard 1-year brand warranty & 7-day return window apply per SupportX policy.${buyNote}`
      );
    }

    const intro = outOfStockMatches.length
      ? `**${outOfStockMatches[0].name}** is currently out of stock, so here are great in-stock alternatives:\n\n`
      : compare_mode
        ? `Here is a side-by-side comparison of the best matching products from our live catalog:\n\n`
        : /\b(buy|order|purchase)\b/i.test(message)
          ? `Select any product below and click **Buy** to complete your order:\n\n`
          : `Here are the best matching in-stock products${max_price ? ` under ₹${max_price.toLocaleString('en-IN')}` : ''}:\n\n`;

    const lines = topProducts.map((p, idx) => {
      const feats = (p.features || []).slice(0, 3).join(' • ');
      return (
        `${idx + 1}. **${p.name}** (${p.brand}) — **₹${p.price.toLocaleString('en-IN')}** (MRP ₹${p.mrp.toLocaleString('en-IN')}, Rating: ${p.rating}★, Stock: ${p.stock_quantity} left)\n` +
        `   ${p.description}\n` +
        `   *Key Highlights:* ${feats}`
      );
    });

    return intro + lines.join('\n\n');
  };

  const { text } = await generateTextResponse({
    systemInstruction:
      'You are Agent 5 (Sales Assistant Agent) for SupportX AI. Recommend, explain, or compare ONLY the exact products provided in the JSON catalog below. NEVER invent product names, prices, specs, or stock numbers. Use ₹ for Indian Rupee prices.',
    prompt: `Customer query: "${message}"\nExtracted constraints: ${JSON.stringify(understanding.extracted_entities)}\nMatching Live Products JSON: ${JSON.stringify(topProducts)}`,
    fallbackFn: fallbackSalesText,
  });

  return {
    agent: 'Sales Assistant Agent',
    reply: text,
    data: {
      products: topProducts,
      compareMode: Boolean(compare_mode),
    },
  };
}
