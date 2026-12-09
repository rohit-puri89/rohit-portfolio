// Netlify function: the portfolio's Digital Twin chat proxy.
// The OpenRouter key lives only in the Netlify environment variable OPENROUTER_API_KEY.
// Free models only, so requests cost $0 (OpenRouter's free tier allows about 50 requests a day).

const PRIMARY_MODEL  = 'nvidia/nemotron-3-super-120b-a12b:free';
// OpenRouter's Free Models Router: picks any model that is currently free, and never a paid one.
const FALLBACK_MODEL = 'openrouter/free';

// Only the portfolio's own pages may use this function.
const ALLOWED_HOSTS = ['rohitpuri.dataweld.dev', 'rohitpuri.netlify.app', 'localhost', '127.0.0.1'];

const MAX_MESSAGES     = 13;     // 1 system prompt + the last 12 turns, as the page sends
const MAX_SYSTEM_CHARS = 20000;  // the portfolio's own system prompt is about 8,000 characters
const MAX_TURN_CHARS   = 4000;   // the page caps a visitor's message at 1,000 characters

const json = (statusCode, obj) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(obj),
});

const hostOf = (url) => {
  try { return new URL(url).hostname; } catch { return ''; }
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  // Reject calls that don't come from the portfolio (stops others using your free quota).
  const origin = event.headers?.origin || event.headers?.referer || '';
  if (!ALLOWED_HOSTS.includes(hostOf(origin))) {
    return json(403, { error: 'Forbidden' });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return json(500, { error: 'API key not configured' });
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return json(400, { error: 'Invalid JSON' });
  }

  const { messages } = body || {};
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) {
    return json(400, { error: 'messages array required (at most ' + MAX_MESSAGES + ')' });
  }

  // Keep only well-formed messages within size limits; at most one system message, and only first.
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    const okRole = m && (m.role === 'user' || m.role === 'assistant' || (m.role === 'system' && i === 0));
    const limit = m && m.role === 'system' ? MAX_SYSTEM_CHARS : MAX_TURN_CHARS;
    if (!okRole || typeof m.content !== 'string' || m.content.length > limit) {
      return json(400, { error: 'Invalid message' });
    }
  }

  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`,
    'HTTP-Referer': 'https://rohitpuri.dataweld.dev',
    'X-Title': 'Rohit Puri Portfolio - Digital Twin',
  };

  const tryModel = (model) => fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers,
    body: JSON.stringify({ model, messages, temperature: 0.72, max_tokens: 500 }),
  });

  try {
    let res = await tryModel(PRIMARY_MODEL);

    // Primary free model busy, removed or no longer free: try the free router once.
    if (!res.ok && res.status !== 401 && res.status !== 403) {
      res = await tryModel(FALLBACK_MODEL);
    }

    const data = await res.json();

    // Daily free limit reached: give the visitor a friendly message instead of a raw error.
    if (res.status === 429) {
      return json(429, { error: { message: "I've hit today's chat limit. Please email me at rohit.puri89@outlook.com, or try again tomorrow." } });
    }

    return json(res.status, data);
  } catch (err) {
    return json(502, { error: 'Upstream request failed', detail: err.message });
  }
};
