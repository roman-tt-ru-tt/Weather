const API_BASE = 'https://api.openweathermap.org/data/2.5';
const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY || '';
const PROXY_BASE = (import.meta.env.VITE_WEATHER_API_BASE || '').replace(/\/$/, '');

export class WeatherError extends Error {
  constructor(message, code = 'UNKNOWN') { super(message); this.name = 'WeatherError'; this.code = code; }
}

async function request(endpoint, params = {}) {
  if (!PROXY_BASE && !API_KEY) throw new WeatherError('Не настроен погодный API. Укажите VITE_WEATHER_API_BASE (рекомендуется) или VITE_OPENWEATHER_API_KEY в GitHub Secrets.', 'NO_KEY');
  const url = new URL(PROXY_BASE ? `${PROXY_BASE}/${endpoint}` : `${API_BASE}/${endpoint}`);
  Object.entries({ ...params, ...(PROXY_BASE ? {} : { appid: API_KEY }), lang: 'ru' }).forEach(([k, v]) => url.searchParams.set(k, String(v)));
  let response;
  try { response = await fetch(url, { headers: { Accept: 'application/json' } }); }
  catch { throw new WeatherError('Нет соединения с интернетом. Проверьте сеть и повторите попытку.', 'NETWORK'); }
  let data = {};
  try { data = await response.json(); } catch { /* response may not contain JSON */ }
  if (!response.ok) {
    if (response.status === 401) throw new WeatherError('API-ключ погоды недействителен или ещё не активирован.', 'API_KEY');
    if (response.status === 404) throw new WeatherError('Город не найден. Проверьте название и попробуйте ещё раз.', 'NOT_FOUND');
    if (response.status === 429) throw new WeatherError('Превышен лимит запросов к погодному сервису. Попробуйте позже.', 'RATE_LIMIT');
    throw new WeatherError(data.message || `Ошибка погодного сервиса (${response.status}).`, 'HTTP');
  }
  return data;
}

export async function getWeather(location, units = 'metric') {
  const params = location.type === 'coords'
    ? { lat: location.lat, lon: location.lon, units }
    : { q: location.value, units };
  const current = await request('weather', params);
  const forecast = await request('forecast', { lat: current.coord.lat, lon: current.coord.lon, units });
  let airQuality = null;
  try { airQuality = await request('air_pollution', { lat: current.coord.lat, lon: current.coord.lon }); } catch { /* Air-quality endpoint may not be available for every API plan. */ }
  return { current, forecast, airQuality };
}

export async function getCurrentByCoords(lat, lon, units = 'metric') {
  return request('weather', { lat, lon, units });
                                  }
