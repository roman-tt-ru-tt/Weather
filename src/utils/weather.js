export function isNewerVersion(a = '', b = '') {
  const parse = v => String(v).replace(/^v/i, '').split('.').map(x => Number.parseInt(x, 10) || 0);
  const av = parse(a), bv = parse(b);
  for (let i = 0; i < Math.max(av.length, bv.length); i++) {
    if ((av[i] || 0) > (bv[i] || 0)) return true;
    if ((av[i] || 0) < (bv[i] || 0)) return false;
  }
  return false;
}
export const temperature = value => `${Math.round(value)}°`;
export const windSpeed = (value, units) => units === 'metric' ? `${Math.round(value * 3.6)} км/ч` : `${Math.round(value)} миль/ч`;
export const localDate = (unix, timezone = 0, options = {}) => new Date((unix + timezone) * 1000).toLocaleString('ru-RU', { timeZone: 'UTC', ...options });
export function groupForecastByLocalDay(list, timezone = 0) {
  const days = new Map();
  for (const item of list || []) {
    const d = new Date((item.dt + timezone) * 1000);
    const key = `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
    const hour = d.getUTCHours();
    const existing = days.get(key);
    if (!existing || Math.abs(hour - 12) < Math.abs(existing.hour - 12)) days.set(key, { ...item, hour });
  }
  return [...days.values()].slice(0, 5);
}
