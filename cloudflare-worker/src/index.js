/**
 * Optional secure OpenWeatherMap proxy for Cloudflare Workers.
 * Deploy this separately. Set the OPENWEATHER_API_KEY secret in the Worker.
 * Set VITE_WEATHER_API_BASE in GitHub Actions to the deployed Worker URL.
 */
const ALLOWED_PATHS = new Set(['weather', 'forecast', 'air_pollution']);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }
    if (request.method !== 'GET') return json({ message: 'Method not allowed' }, 405);
    const endpoint = url.pathname.replace(/^\/+|\/+$/g, '');
    if (!ALLOWED_PATHS.has(endpoint)) return json({ message: 'Not found' }, 404);
    if (!env.OPENWEATHER_API_KEY) return json({ message: 'Weather service is not configured' }, 503);
    const upstream = new URL(`https://api.openweathermap.org/data/2.5/${endpoint}`);
    for (const key of ['q', 'lat', 'lon', 'units', 'lang']) {
      const value = url.searchParams.get(key);
      if (value) upstream.searchParams.set(key, value);
    }
    upstream.searchParams.set('appid', env.OPENWEATHER_API_KEY);
    const response = await fetch(upstream.toString(), { headers: { Accept: 'application/json' } });
    const body = await response.text();
    return new Response(body, { status: response.status, headers: { ...corsHeaders(), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60' } });
  },
};
function corsHeaders() {
  return { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
}
function json(data, status) { return new Response(JSON.stringify(data), { status, headers: { ...corsHeaders(), 'Content-Type': 'application/json; charset=utf-8' } }); }
