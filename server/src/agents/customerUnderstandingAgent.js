import { generateStructuredJson } from './geminiClient.js';

const SYSTEM_PROMPT = `You are Agent 1: Customer Understanding Agent for SupportX AI (an e-commerce platform).
Analyze the customer message and conversation history.
Return ONLY valid JSON with these exact keys:
{
  "intent": one of ["order_tracking", "product_enquiry", "product_recommendation", "payment_issue", "return_request", "refund_enquiry", "cancellation_request", "complaint", "general_faq", "human_support_request"],
  "sentiment": one of ["positive", "neutral", "frustrated", "angry"],
  "priority": one of ["low", "medium", "high", "urgent"],
  "required_tool": one of ["checkOrderStatus", "searchProducts", "createSupportTicket", "requestOrderCancellation", "createReturnRequest", "createRefundRequest", "updateCustomerDetails", "searchKnowledgeBase", "escalateToHuman"],
  "next_action": short string describing the next step,
  "escalation_recommendation": boolean,
  "escalation_reason": string or null,
  "target_agent": one of ["data_retrieval", "action_execution", "escalation", "sales_assistant"],
  "confidence": number between 0 and 1,
  "extracted_entities": {
    "order_number": string or null (format like SX-2026-1001),
    "max_price": number or null,
    "min_price": number or null,
    "category": string or null,
    "product_keywords": string or null,
    "compare_mode": boolean,
    "reason": string or null
  }
}`;

function deterministicClassify(message, history = []) {
  const text = message.toLowerCase();
  const orderMatch = message.match(/\b(SX-\d{4}-\d{3,6})\b/i);
  const order_number = orderMatch ? orderMatch[1].toUpperCase() : null;

  // Budget extraction (e.g. "under 3000", "under ₹3,000", "below 5000")
  const priceMatch = message.match(/(?:under|below|less than|within|max|budget|upto|up to)\s*[₹rs.\s]*([\d,]+)/i);
  const max_price = priceMatch ? Number(priceMatch[1].replace(/,/g, '')) : null;
  const minPriceMatch = message.match(/(?:above|over|more than|min)\s*[₹rs.\s]*([\d,]+)/i);
  const min_price = minPriceMatch ? Number(minPriceMatch[1].replace(/,/g, '')) : null;

  const compare_mode = /\b(compare|vs|versus|difference between)\b/i.test(text);

  // Detect sentiment
  let sentiment = 'neutral';
  if (/\b(scam|fraud|cheated|worst|useless|angry|furious|ridiculous|pathetic|terrible|unacceptable|stolen|lawsuit|consumer court)\b/i.test(text)) {
    sentiment = 'angry';
  } else if (/\b(disappointed|frustrated|still waiting|delayed|broken|damaged|not working|annoyed|bad|problem|issue|failed)\b/i.test(text)) {
    sentiment = 'frustrated';
  } else if (/\b(thanks|thank you|great|love|awesome|good|helpful)\b/i.test(text)) {
    sentiment = 'positive';
  }

  // Detect human escalation triggers
  const asksHuman = /\b(human|real person|agent|representative|manager|supervisor|escalate|talk to someone|live support)\b/i.test(text);
  const fraudOrDispute = /\b(fraud|scam|unauthorized|double charge|charged twice|dispute|chargeback)\b/i.test(text);
  const paymentFailure = /\b(payment fail|transaction fail|debited|deducted|upi fail|card declined|payment issue)\b/i.test(text);

  // Check repeated unresolved turns
  const frustratedHistoryCount = history.filter((m) => m.sender === 'customer' && /\b(still|again|not resolved|didn't work|help)\b/i.test(m.content)).length;

  let intent = 'general_faq';
  let required_tool = 'searchKnowledgeBase';
  let target_agent = 'data_retrieval';
  let priority = 'low';
  let escalation_recommendation = false;
  let escalation_reason = null;
  let next_action = 'Retrieve relevant FAQ or policy from database';
  let confidence = 0.85;

  if (asksHuman) {
    intent = 'human_support_request';
    required_tool = 'escalateToHuman';
    target_agent = 'escalation';
    priority = 'high';
    escalation_recommendation = true;
    escalation_reason = 'Customer explicitly requested a human support agent';
    next_action = 'Escalate conversation and create priority support ticket';
    confidence = 0.96;
  } else if (fraudOrDispute || paymentFailure) {
    intent = 'payment_issue';
    required_tool = 'escalateToHuman';
    target_agent = 'escalation';
    priority = 'urgent';
    escalation_recommendation = true;
    escalation_reason = fraudOrDispute ? 'Fraud allegation or billing dispute detected' : 'Payment failure requires human finance/gateway review';
    next_action = 'Escalate payment issue with order context to human agent';
    confidence = 0.94;
  } else if (sentiment === 'angry') {
    intent = 'complaint';
    required_tool = 'escalateToHuman';
    target_agent = 'escalation';
    priority = 'urgent';
    escalation_recommendation = true;
    escalation_reason = 'Customer is angry or highly dissatisfied';
    next_action = 'Escalate to human support with full conversation summary';
    confidence = 0.92;
  } else if (/\b(cancel|cancellation)\b/i.test(text)) {
    intent = 'cancellation_request';
    required_tool = 'requestOrderCancellation';
    target_agent = 'action_execution';
    priority = 'high';
    next_action = 'Verify order ownership & eligibility and ask for explicit confirmation';
    confidence = 0.92;
  } else if (/\b(return|replace|replacement|exchange|defective|damaged)\b/i.test(text) && !/\bpolicy|window|how\b/i.test(text)) {
    intent = 'return_request';
    required_tool = 'createReturnRequest';
    target_agent = 'action_execution';
    priority = 'high';
    next_action = 'Check order delivery status and 7-day return eligibility';
    confidence = 0.9;
  } else if (/\b(refund|money back|reimburse)\b/i.test(text) && !/\bhow long|policy|when\b/i.test(text)) {
    intent = 'refund_enquiry';
    required_tool = 'createRefundRequest';
    target_agent = 'action_execution';
    priority = 'high';
    next_action = 'Create pending_approval refund request or check existing refund status';
    confidence = 0.89;
  } else if (
    order_number ||
    /\b(where is my order|track|tracking|tracking number|order status|shipment|delivery status|my orders|when will.*arrive|has my order|is my order|been shipped|shipped yet|delivery delayed|order delayed|why.*delay|estimated delivery)\b/i.test(text)
  ) {
    intent = 'order_tracking';
    required_tool = 'checkOrderStatus';
    target_agent = 'data_retrieval';
    priority = 'medium';
    next_action = 'Authenticate customer, verify ownership, and retrieve real order status';
    confidence = 0.94;
  } else if (
    /\b(recommend|suggest|looking for|need|want to buy|buy|purchase|order\s+(?!sx-|status|track|cancel|return|refund)|best|under|budget|compare|alternative|product|products|catalog|list|items|give me|show me|browse|explain|details|specs|specifications|pros|cons|features|review|headphone|headphones|earbud|earbuds|watch|watches|smartwatch|smartwatches|keyboard|keyboards|mouse|mice|charger|chargers|lamp|lamps|soundcore|boat|sony|noise|amazfit|fire-boltt|keychron|logitech|anker|philips|q20i|rockerz|vs104|ch720n|gts|phoenix|stock|available|price)\b/i.test(text)
  ) {
    intent = compare_mode || max_price || /\b(recommend|suggest|need|looking for|best|alternative|list|catalog|give me|show me|products)\b/i.test(text)
      ? 'product_recommendation'
      : 'product_enquiry';
    required_tool = 'searchProducts';
    target_agent = 'sales_assistant';
    priority = 'low';
    next_action = 'Query product database with extracted filters and answer product question or assist with purchase';
    confidence = 0.92;
  } else if (/\b(complain|complaint|unhappy|poor service|late delivery)\b/i.test(text)) {
    intent = 'complaint';
    required_tool = 'createSupportTicket';
    target_agent = 'action_execution';
    priority = 'high';
    if (frustratedHistoryCount >= 1) {
      escalation_recommendation = true;
      escalation_reason = 'Repeated unresolved complaint';
      target_agent = 'escalation';
    }
    next_action = 'Create support ticket for customer complaint';
    confidence = 0.85;
  } else if (/\b(policy|faq|warranty|shipping|return|refund|cancel|delivery time|how long)\b/i.test(text)) {
    intent = 'general_faq';
    required_tool = 'searchKnowledgeBase';
    target_agent = 'data_retrieval';
    priority = 'low';
    next_action = 'Search FAQs and company policies';
    confidence = 0.88;
  } else {
    confidence = 0.5;
    if (frustratedHistoryCount >= 2) {
      escalation_recommendation = true;
      escalation_reason = 'Low confidence after repeated customer turns';
      target_agent = 'escalation';
      required_tool = 'escalateToHuman';
    }
  }

  // Extract category / product keywords
  let category = null;
  if (/headphone|earbud|audio|tws|anc|speaker/i.test(text)) category = 'Audio';
  else if (/watch|smartwatch|wearable|fitness/i.test(text)) category = 'Wearables';
  else if (/keyboard|mouse|charger|cable|accessory|accessories/i.test(text)) category = 'Accessories';
  else if (/lamp|light|smart home/i.test(text)) category = 'Smart Home';

  let product_keywords = null;
  const kwMatches = text.match(/\b(wireless|headphones|anc|earbuds|smartwatch|watch|keyboard|mouse|charger|lamp|boat|sony|soundcore|noise|amazfit|fire-boltt|keychron|logitech|anker|philips)\b/gi);
  if (kwMatches) {
    product_keywords = [...new Set(kwMatches.map((k) => k.toLowerCase()))].join(' ');
  }

  return {
    intent,
    sentiment,
    priority,
    required_tool,
    next_action,
    escalation_recommendation,
    escalation_reason,
    target_agent,
    confidence,
    extracted_entities: {
      order_number,
      max_price,
      min_price,
      category,
      product_keywords,
      compare_mode,
      reason: message.slice(0, 250),
    },
  };
}

export async function runCustomerUnderstandingAgent({ message, history = [] }) {
  const historySummary = history
    .slice(-6)
    .map((m) => `${m.sender.toUpperCase()}: ${m.content}`)
    .join('\n');

  const prompt = `Recent conversation:\n${historySummary || 'None'}\n\nLatest customer message: "${message}"`;

  const { data, provider } = await generateStructuredJson({
    systemInstruction: SYSTEM_PROMPT,
    prompt,
    fallbackFn: () => deterministicClassify(message, history),
  });

  // Safety normalization to guarantee valid fields and prevent false Escalation Agent triggers on product queries
  const fallback = deterministicClassify(message, history);
  const merged = {
    ...fallback,
    ...data,
    extracted_entities: {
      ...fallback.extracted_entities,
      ...(data.extracted_entities || {}),
    },
    provider,
  };

  if (
    fallback.target_agent === 'sales_assistant' &&
    merged.target_agent !== 'sales_assistant' &&
    !['human_support_request', 'payment_issue', 'complaint'].includes(fallback.intent)
  ) {
    merged.intent = fallback.intent;
    merged.target_agent = 'sales_assistant';
    merged.required_tool = 'searchProducts';
    merged.escalation_recommendation = false;
    merged.escalation_reason = null;
    merged.confidence = Math.max(Number(merged.confidence || 0), 0.92);
  }

  return merged;
}
