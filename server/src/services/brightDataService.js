import { env } from '../config/env.js';

export function isBrightDataEnabled() {
  if (process.env.NODE_ENV === 'test') return false;
  return Boolean(env.brightDataApiKey && env.brightDataApiKey.trim().length > 10);
}

/**
 * Queries Bright Data's Request API (e.g. SERP / Web Unlocker zone) for external
 * e-commerce market context when BRIGHT_DATA_API_KEY is configured.
 */
export async function searchBrightDataMarket(query) {
  if (!isBrightDataEnabled()) {
    return { enabled: false, results: null, reason: 'BRIGHT_DATA_API_KEY not configured' };
  }

  const targetUrl = `https://www.google.com/search?q=${encodeURIComponent(`${query} price india`)}&gl=in&hl=en&brd_json=1`;

  try {
    const res = await fetch('https://api.brightdata.com/request', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.brightDataApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        zone: env.brightDataZone,
        url: targetUrl,
        format: 'raw',
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return { enabled: true, ok: false, status: res.status, error: errText.slice(0, 300) };
    }

    const bodyText = await res.text();
    let parsed = null;
    try {
      parsed = JSON.parse(bodyText);
    } catch {
      parsed = { rawSnippet: bodyText.slice(0, 500) };
    }

    return { enabled: true, ok: true, data: parsed };
  } catch (err) {
    return { enabled: true, ok: false, error: err.message };
  }
}
