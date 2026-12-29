export default {
  async fetch(req) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const u = new URL(req.url);
    const live = u.searchParams.get('live') === '1';
    u.searchParams.delete('live');
    const host = live ? 'https://api-fxtrade.oanda.com' : 'https://api-fxpractice.oanda.com';

    const upstream = await fetch(host + u.pathname + u.search, {
      method: req.method,
      headers: {
        Authorization: req.headers.get('Authorization') || '',
        'Content-Type': 'application/json',
      },
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : req.body,
    });

    const out = new Headers(upstream.headers);
    Object.entries(cors).forEach(([k, v]) => out.set(k, v));
    return new Response(upstream.body, { status: upstream.status, headers: out });
  },
};
