import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { FileOpener } from '@capawesome-team/capacitor-file-opener';
import { NativeSettings, AndroidSettings } from 'capacitor-native-settings';
import { getWeather } from './services/weather';
import { groupForecastByLocalDay, isNewerVersion, localDate, windSpeed } from './utils/weather';

const GITHUB_REPO = 'roman-tt-ru-tt/Weather';
const APP_VERSION = import.meta.env.VITE_APP_VERSION || '1.5.0';
const readJSON = (key, fallback) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
const weatherIcon = icon => `https://openweathermap.org/img/wn/${icon}@2x.png`;
const titleCase = s => s ? s[0].toLocaleUpperCase('ru-RU') + s.slice(1) : '';

function Icon({ name, size = 22 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4"/></>, geo: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.5 2.6-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.9h-3l-.3-1.9a8 8 0 0 1-1.7-1l-1.7.7-1.5-2.6 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.5-2.6 1.7.7a8 8 0 0 1 1.7-1l.3-1.9h3l.3 1.9a8 8 0 0 1 1.7 1l1.7-.7 1.5 2.6-1.4 1.1a7 7 0 0 1 0 2Z" transform="translate(-1 -1)"/></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.4-3"/></>, bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/></>,
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2"/></>, heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.sun}</svg>;
}

export default function App() {
  const [screen, setScreen] = useState('weather');
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [airQuality, setAirQuality] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [units, setUnits] = useState(() => localStorage.getItem('weather_units') || 'metric');
  const [windUnits, setWindUnits] = useState(() => localStorage.getItem('weather_wind_units') || 'kmh');
  const [theme, setTheme] = useState(() => localStorage.getItem('weather_theme') || 'dark');
  const [refreshMinutes, setRefreshMinutes] = useState(() => Number(localStorage.getItem('weather_refresh_minutes') || 30));
  const [lastUpdated, setLastUpdated] = useState(null);
  const [cityInput, setCityInput] = useState('');
  const [savedLocation, setSavedLocation] = useState(() => readJSON('weather_location', { type: 'city', value: 'Minsk' }));
  const [favorites, setFavorites] = useState(() => readJSON('weather_favorites', ['Minsk']));
  const [geoStatus, setGeoStatus] = useState('');
  const [geoCity, setGeoCity] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(() => localStorage.getItem('weather_notifications') === 'true');
  const [updateInfo, setUpdateInfo] = useState(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState('');
  const lastWeatherRef = useRef(null);
  const requestId = useRef(0);

  const fetchWeather = useCallback(async (location = savedLocation, background = false) => {
    const id = ++requestId.current;
    if (!background) { setLoading(true); setError(''); }
    try {
      const data = await getWeather(location, units);
      if (id !== requestId.current) return;
      setWeather(data.current); setForecast(data.forecast); setAirQuality(data.airQuality); lastWeatherRef.current = data.current; setLastUpdated(new Date());
      if (location.type === 'city') {
        const normalized = { type: 'city', value: data.current.name };
        setSavedLocation(normalized); localStorage.setItem('weather_location', JSON.stringify(normalized));
      }
      const main = data.current.weather?.[0]?.main?.toLowerCase() || '';
      document.body.className = theme === 'light' ? 'light-theme' : '';
      if (theme !== 'light') {
        const isDay = data.current.weather?.[0]?.icon?.endsWith('d');
        if (!isDay) document.body.classList.add('night');
        else if (main.includes('clear')) document.body.classList.add('clear');
        else if (main.includes('cloud')) document.body.classList.add('clouds');
        else if (main.includes('rain') || main.includes('thunder')) document.body.classList.add('rain');
        else if (main.includes('snow')) document.body.classList.add('snow');
      }
    } catch (e) { if (!background && id === requestId.current) setError(e.message || 'Не удалось загрузить погоду.'); }
    finally { if (!background && id === requestId.current) setLoading(false); }
  }, [savedLocation, units, theme]);

  useEffect(() => { fetchWeather(savedLocation); /* initial load and units/location changes */ }, [savedLocation.type, savedLocation.value, savedLocation.lat, savedLocation.lon, units]);
  useEffect(() => { localStorage.setItem('weather_units', units); }, [units]);
  useEffect(() => { localStorage.setItem('weather_wind_units', windUnits); }, [windUnits]);
  useEffect(() => { localStorage.setItem('weather_theme', theme); document.body.classList.toggle('light-theme', theme === 'light'); }, [theme]);
  useEffect(() => { localStorage.setItem('weather_refresh_minutes', String(refreshMinutes)); }, [refreshMinutes]);
  useEffect(() => { localStorage.setItem('weather_favorites', JSON.stringify(favorites)); }, [favorites]);

  const updateNotification = useCallback(async () => {
    const w = lastWeatherRef.current;
    if (!w || !notificationsEnabled || !Capacitor.isNativePlatform()) return;
    try {
      const permission = await LocalNotifications.checkPermissions();
      if (permission.display !== 'granted') return;
      const tempUnit = units === 'metric' ? '°C' : '°F';
  const aqi = airQuality?.list?.[0]?.main?.aqi;
  const aqiLabel = ({ 1: 'Хорошее', 2: 'Удовлетворительное', 3: 'Умеренное', 4: 'Плохое', 5: 'Очень плохое' })[aqi] || 'Нет данных';
      await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
      await LocalNotifications.schedule({ notifications: [{ id: 1, title: `Погода в ${w.name}: ${Math.round(w.main.temp)}${tempUnit}`, body: `${titleCase(w.weather?.[0]?.description)} · Ощущается ${Math.round(w.main.feels_like)}${tempUnit}`, ongoing: false, autoCancel: false, schedule: { at: new Date(Date.now() + 1000) } }] });
    } catch (e) { console.warn('Не удалось обновить уведомление', e); }
  }, [notificationsEnabled, units]);

  useEffect(() => {
    if (!notificationsEnabled || !Capacitor.isNativePlatform()) return undefined;
    let cancelled = false;
    const start = async () => {
      try {
        const permission = await LocalNotifications.requestPermissions();
        if (cancelled) return;
        if (permission.display !== 'granted') { setNotificationsEnabled(false); localStorage.setItem('weather_notifications', 'false'); return; }
        await updateNotification();
      } catch (e) { console.warn(e); }
    };
    start();
    // This refresh runs only while the app process is alive. Android may suspend it in the background.
    const timer = window.setInterval(async () => { await fetchWeather(savedLocation, true); await updateNotification(); }, refreshMinutes * 60 * 1000);
    return () => { cancelled = true; window.clearInterval(timer); };
  }, [notificationsEnabled, refreshMinutes, savedLocation, fetchWeather, updateNotification]);

  const toggleNotifications = async () => {
    const next = !notificationsEnabled;
    if (next && !Capacitor.isNativePlatform()) { setError('Уведомления доступны в установленном Android-приложении.'); return; }
    setNotificationsEnabled(next); localStorage.setItem('weather_notifications', String(next));
    if (!next) { try { await LocalNotifications.cancel({ notifications: [{ id: 1 }] }); } catch {} }
  };

  const searchCity = async e => {
    e?.preventDefault();
    const value = cityInput.trim();
    if (!value) { setError('Введите название города.'); return; }
    const location = { type: 'city', value };
    setSavedLocation(location); localStorage.setItem('weather_location', JSON.stringify(location)); setCityInput(''); setScreen('weather');
    await fetchWeather(location);
  };

  const handleGeo = async () => {
    setGeoStatus('loading'); setError('');
    try {
      let position;
      if (Capacitor.isNativePlatform()) {
        const permission = await Geolocation.requestPermissions();
        if (permission.location === 'denied' || permission.location === 'prompt-with-rationale') throw new Error('Доступ к геолокации не разрешён. Проверьте разрешения приложения.');
        position = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
      } else {
        position = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, err => reject(new Error(err.code === 1 ? 'Доступ к геолокации запрещён.' : err.code === 2 ? 'Местоположение недоступно. Проверьте GPS.' : 'Не удалось определить местоположение: истекло время ожидания.')), { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }));
      }
      const location = { type: 'coords', lat: position.coords.latitude, lon: position.coords.longitude };
      setSavedLocation(location); localStorage.setItem('weather_location', JSON.stringify(location)); setGeoCity('Ваше местоположение'); setGeoStatus('success'); setScreen('weather'); await fetchWeather(location);
      window.setTimeout(() => setGeoStatus(''), 1400);
    } catch (e) {
      setGeoStatus(''); setError(e.message || 'Не удалось определить местоположение.');
      if (/разреш|GPS|местоположени/i.test(e.message || '') && Capacitor.isNativePlatform()) NativeSettings.openAndroid({ option: AndroidSettings.ApplicationDetails }).catch(() => {});
    }
  };

  const toggleFavorite = () => {
    if (!weather?.name) return;
    setFavorites(prev => prev.some(x => x.toLowerCase() === weather.name.toLowerCase()) ? prev.filter(x => x.toLowerCase() !== weather.name.toLowerCase()) : [...prev, weather.name]);
  };
  const isFavorite = weather ? favorites.some(x => x.toLowerCase() === weather.name.toLowerCase()) : false;

  const checkUpdates = async () => {
    setCheckingUpdates(true); setUpdateInfo(null);
    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error(res.status === 404 ? 'Релизы не найдены.' : res.status === 403 ? 'GitHub ограничил запросы. Попробуйте позже.' : `Ошибка GitHub (${res.status}).`);
      const release = await res.json(); const latest = release.tag_name || '';
      if (isNewerVersion(latest, APP_VERSION)) {
        const apk = release.assets?.find(a => a.name.toLowerCase().endsWith('.apk'));
        setUpdateInfo(apk ? { status: 'new', version: latest, apkUrl: apk.browser_download_url } : { status: 'error', message: 'В релизе нет APK-файла.' });
      } else setUpdateInfo({ status: 'latest' });
    } catch (e) { setUpdateInfo({ status: 'error', message: e.message || 'Не удалось проверить обновления.' }); }
    finally { setCheckingUpdates(false); }
  };

  const installUpdate = async () => {
    if (!updateInfo?.apkUrl) return;
    setIsDownloading(true); setDownloadProgress('Скачивание APK…');
    try {
      const response = await fetch(updateInfo.apkUrl);
      if (!response.ok) throw new Error(`Не удалось скачать APK (${response.status}).`);
      const blob = await response.blob();
      const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onerror = () => reject(new Error('Не удалось прочитать APK.')); reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.readAsDataURL(blob); });
      const result = await Filesystem.writeFile({ path: `weather-update-${updateInfo.version.replace(/[^a-zA-Z0-9.-]/g, '')}.apk`, data: base64, directory: Directory.Cache });
      setDownloadProgress('Открываем установщик…');
      await FileOpener.open({ filePath: result.uri, contentType: 'application/vnd.android.package-archive' });
      setDownloadProgress('');
    } catch (e) {
      setDownloadProgress(e.message || 'Ошибка установки.');
      if (/permission|denied|install/i.test(e.message || '') && Capacitor.isNativePlatform()) NativeSettings.openAndroid({ option: AndroidSettings.ApplicationDetails }).catch(() => {});
      window.setTimeout(() => setDownloadProgress(''), 4000);
    } finally { setIsDownloading(false); }
  };

  const daily = useMemo(() => groupForecastByLocalDay(forecast?.list, weather?.timezone || 0), [forecast, weather]);
  const hourly = useMemo(() => (forecast?.list || []).slice(0, 8), [forecast]);
  const wind = value => { const metresPerSecond = units === 'metric' ? value : value * 0.44704; return windUnits === 'kmh' ? `${Math.round(metresPerSecond * 3.6)} км/ч` : windUnits === 'ms' ? `${metresPerSecond.toFixed(1)} м/с` : `${Math.round(metresPerSecond * 2.23694)} миль/ч`; };
  const tempUnit = units === 'metric' ? '°C' : '°F';
  const aqi = airQuality?.list?.[0]?.main?.aqi;
  const aqiLabel = ({ 1: 'Хорошее', 2: 'Удовлетворительное', 3: 'Умеренное', 4: 'Плохое', 5: 'Очень плохое' })[aqi] || 'Нет данных';

  return <div className={`app-shell ${theme === 'light' ? 'theme-light' : ''}`}>
    <div className="app-container">
      <header className="topbar"><div className="brand-mark"><Icon name="sun" size={25}/></div><div className="brand"><strong>Погода</strong><span>Прогноз рядом с вами</span></div><button className="icon-button" onClick={() => fetchWeather(savedLocation)} title="Обновить"><Icon name="refresh"/></button></header>
      <nav className="main-tabs"><button className={screen === 'weather' ? 'selected' : ''} onClick={() => setScreen('weather')}><Icon name="sun" size={18}/> Погода</button><button className={screen === 'settings' ? 'selected' : ''} onClick={() => setScreen('settings')}><Icon name="settings" size={18}/> Настройки</button></nav>
      {screen === 'weather' ? <>
        <form className="search-row" onSubmit={searchCity}><div className="search-field"><Icon name="search" size={19}/><input value={cityInput} onChange={e => setCityInput(e.target.value)} placeholder="Найти город…" aria-label="Название города"/></div><button className="primary-button" type="submit">Найти</button><button className="icon-button geo-button" type="button" onClick={handleGeo} title="Моё местоположение"><Icon name="geo"/></button></form>
        {error && <div className="error-banner" role="alert">{error}<button onClick={() => setError('')} aria-label="Закрыть">×</button></div>}
        {loading && <div className="loading-line"><span className="spinner-small"/> Загружаем погоду…</div>}
        {weather && <>
          <section className="hero-weather"><div className="hero-heading"><div><div className="eyebrow"><Icon name="pin" size={14}/> ТЕКУЩАЯ ПОГОДА</div><h1>{weather.name}{weather.sys?.country ? <span className="country-code">{weather.sys.country}</span> : null}</h1><p>{localDate(weather.dt, weather.timezone, { weekday: 'long', day: 'numeric', month: 'long' })}</p></div><button className={`favorite-button ${isFavorite ? 'is-favorite' : ''}`} onClick={toggleFavorite} title={isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}><Icon name="heart" size={20}/></button></div>
            <div className="hero-main"><div><div className="hero-temp">{Math.round(weather.main.temp)}<span>{tempUnit}</span></div><div className="weather-description">{titleCase(weather.weather?.[0]?.description)}</div><div className="feels-like">Ощущается как {Math.round(weather.main.feels_like)}{tempUnit}</div></div><img className="hero-icon" src={weatherIcon(weather.weather?.[0]?.icon)} alt={weather.weather?.[0]?.description || 'Погода'} /></div>
            <div className="metrics-grid"><Metric label="Влажность" value={`${weather.main.humidity}%`} icon="💧"/><Metric label="Ветер" value={wind(weather.wind.speed)} icon="🌬️"/><Metric label="Давление" value={`${Math.round(weather.main.pressure * 0.750062)} мм`} icon="◉"/><Metric label="Видимость" value={`${(weather.visibility / 1000).toFixed(1)} км`} icon="◎"/><Metric label="Восход" value={localDate(weather.sys.sunrise, weather.timezone, { hour: '2-digit', minute: '2-digit' })} icon="🌅"/><Metric label="Закат" value={localDate(weather.sys.sunset, weather.timezone, { hour: '2-digit', minute: '2-digit' })} icon="🌇"/><Metric label="Качество воздуха" value={aqiLabel} icon="🍃"/></div>
            <div className="hero-footer"><span>Обновлено {lastUpdated?.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) || '—'}</span><button onClick={() => fetchWeather(savedLocation)}><Icon name="refresh" size={15}/> Обновить</button></div>
          </section>
          {hourly.length > 0 && <section className="content-card"><SectionTitle title="Ближайшие часы" subtitle="Прогноз на 24 часа"/><div className="hourly-list">{hourly.map(item => <div className="hour-item" key={item.dt}><span>{localDate(item.dt, weather.timezone, { hour: '2-digit', minute: '2-digit' })}</span><img src={weatherIcon(item.weather[0].icon)} alt=""/><strong>{Math.round(item.main.temp)}°</strong><small>💧 {Math.round((item.pop || 0) * 100)}%</small></div>)}</div></section>}
          {daily.length > 0 && <section className="content-card"><SectionTitle title="Прогноз на 5 дней" subtitle="Погода по дням"/><div className="daily-list">{daily.map((day, i) => <div className="daily-item" key={day.dt}><span className="daily-day">{i === 0 ? 'Сегодня' : localDate(day.dt, weather.timezone, { weekday: 'short', day: 'numeric', month: 'short' })}</span><img src={weatherIcon(day.weather[0].icon)} alt=""/><span className="daily-desc">{titleCase(day.weather[0].description)}</span><div className="daily-range"><strong>{Math.round(day.main.temp_max)}°</strong><span>{Math.round(day.main.temp_min)}°</span></div></div>)}</div></section>}
          {favorites.length > 0 && <section className="content-card"><SectionTitle title="Избранные города" subtitle="Нажмите, чтобы открыть"/><div className="favorite-cities">{favorites.map(city => <button key={city} className="city-chip" onClick={() => { const loc = { type: 'city', value: city }; setSavedLocation(loc); localStorage.setItem('weather_location', JSON.stringify(loc)); }}><Icon name="pin" size={15}/>{city}<span>›</span></button>)}</div></section>}
        </>}
        {!weather && !loading && !error && <div className="empty-state"><Icon name="sun" size={42}/><h2>Узнайте погоду</h2><p>Введите город или определите местоположение.</p></div>}
      </> : <>
        <section className="settings-intro"><div className="eyebrow">ПЕРСОНАЛИЗАЦИЯ</div><h1>Настройки</h1><p>Настройте приложение под себя.</p></section>
        <SettingsGroup title="Единицы измерения"><SettingRow title="Температура" description="Единицы отображения температуры"><select value={units} onChange={e => setUnits(e.target.value)}><option value="metric">Цельсий (°C)</option><option value="imperial">Фаренгейт (°F)</option></select></SettingRow><SettingRow title="Скорость ветра" description="Выберите удобную единицу"><select value={windUnits} onChange={e => setWindUnits(e.target.value)}><option value="kmh">Км/ч</option><option value="ms">М/с</option><option value="mph">Миль/ч</option></select></SettingRow></SettingsGroup>
        <SettingsGroup title="Внешний вид"><SettingRow title="Тема приложения" description="Выберите оформление"><select value={theme} onChange={e => setTheme(e.target.value)}><option value="dark">Тёмная</option><option value="light">Светлая</option></select></SettingRow></SettingsGroup>
        <SettingsGroup title="Обновление погоды"><SettingRow title="Интервал обновления" description="Когда приложение открыто"><select value={refreshMinutes} onChange={e => setRefreshMinutes(Number(e.target.value))}><option value="15">Каждые 15 минут</option><option value="30">Каждые 30 минут</option><option value="60">Каждый час</option><option value="180">Каждые 3 часа</option></select></SettingRow><SettingRow title="Уведомления" description={Capacitor.isNativePlatform() ? 'Показывать сводку погоды' : 'Доступны в Android-приложении'}><label className="toggle"><input type="checkbox" checked={notificationsEnabled} onChange={toggleNotifications}/><span/></label></SettingRow><p className="settings-note">Автообновление по интервалу работает, пока приложение активно. Android может приостанавливать фоновые задачи; гарантированное обновление после закрытия требует отдельного нативного фонового сервиса.</p></SettingsGroup>
        <SettingsGroup title="Обновление приложения"><SettingRow title="Версия приложения" description={`Установлена версия ${APP_VERSION}`}><button className="secondary-button" onClick={checkUpdates} disabled={checkingUpdates}>{checkingUpdates ? 'Проверяем…' : 'Проверить'}</button></SettingRow>{updateInfo && <div className={`update-panel ${updateInfo.status}`}>{updateInfo.status === 'latest' && 'У вас последняя версия.'}{updateInfo.status === 'error' && updateInfo.message}{updateInfo.status === 'new' && <><strong>Доступна версия {updateInfo.version}</strong><button className="primary-button" onClick={installUpdate} disabled={isDownloading}>{isDownloading ? downloadProgress || 'Подготовка…' : 'Скачать и установить APK'}</button></>}</div>}</SettingsGroup>
        <p className="version-footer">Weather · {APP_VERSION}</p>
      </>}
      <footer className="app-footer">Данные о погоде предоставлены OpenWeather</footer>
    </div>
    {geoStatus && <div className="geo-overlay"><div className="geo-card">{geoStatus === 'loading' ? <div className="spinner-large"/> : <div className="geo-success">✓</div>}<strong>{geoStatus === 'loading' ? 'Определяем местоположение…' : 'Местоположение определено'}</strong>{geoStatus === 'success' && <span>{geoCity}</span>}</div></div>}
  </div>;
}

function Metric({ label, value, icon }) { return <div className="metric"><span className="metric-icon">{icon}</span><div><small>{label}</small><strong>{value}</strong></div></div>; }
function SectionTitle({ title, subtitle }) { return <div className="section-title"><div><h2>{title}</h2><p>{subtitle}</p></div></div>; }
function SettingsGroup({ title, children }) { return <section className="settings-group"><h2>{title}</h2><div className="settings-card">{children}</div></section>; }
function SettingRow({ title, description, children }) { return <div className="setting-row"><div className="setting-copy"><strong>{title}</strong><span>{description}</span></div>{children}</div>; }
