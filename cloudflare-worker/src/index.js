const corsHeaders = {
  'Access-Control-Allow-Origin': '*', // Restrict to your frontend domain before production.
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
    const allowed = ['/api/menu', '/api/orders', '/api/admin/orders'];
    if (!allowed.includes(url.pathname)) return json({ ok:false, error:'Not found' }, 404);

    const target = new URL(env.APPS_SCRIPT_URL);
    // Apps Script web apps accept a single action parameter and JSON body.
    target.searchParams.set('path', url.pathname);
    if (request.method === 'GET') {
      for (const [key, value] of url.searchParams) target.searchParams.set(key, value);
    }
    // Google Apps Script web apps expose doGet/doPost (not doPatch).
    // Tunnel PATCH requests through POST with an explicit method override.
    if (request.method === 'PATCH') target.searchParams.set('_method', 'PATCH');
    const init = { method: request.method === 'PATCH' ? 'POST' : request.method, redirect: 'follow', headers: { 'Content-Type': 'application/json' } };
    if (request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS') {
      init.body = await request.text();
    }
    try {
      const upstream = await fetch(target.toString(), init);
      const body = await upstream.text();
      return new Response(body, { status: upstream.status, headers: { ...corsHeaders, 'Content-Type':'application/json' } });
    } catch (err) {
      return json({ ok:false, error:'Backend connection failed', detail:err.message }, 502);
    }
  }
};
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:{...corsHeaders,'Content-Type':'application/json'}})}
