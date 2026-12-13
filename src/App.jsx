import { useState, useEffect } from 'react';
import './App.css';

const API_KEY = 'c52724434fe5be282d2ed7a70bc3eef8';
const GITHUB_REPO = 'roman-tt-ru-tt/Weather';
const CURRENT_VERSION = '1.3.0'; // Версия текущего приложения

// Функция для сравнения версий (возвращает true, если newV > currentV)
const isNewerVersion = (newV, currentV) => {
  const n = newV.replace('v', '').split('.').map(Number);
  const c = currentV.replace('v', '').split('.').map(Number);
  for (let i = 0; i < Math.max(n.length, c.length); i++) {
    const num1 = n[i] || 0;
    const num2 = c[i] || 0;
    if (num1 > num2) return true;
    if (num1 < num2) return false;
  }
  return false; // Версии равны
};

export default function App() {
  const [screen, setScreen] = useState('weather');
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [units, setUnits] = useState('metric');
  const [currentCity, setCurrentCity] = useState(localStorage.getItem('weather_city') || 'Minsk');
  const [geoStatus, setGeoStatus] = useState(null); // null | 'loading' | 'success'
  const [geoCity, setGeoCity] = useState('');
  const [updateInfo, setUpdateInfo] = useState(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);

  // Загрузка погоды
  const fetchWeather = async (city = null, lat = null, lon = null) => {
    setLoading(true);
    setError('');
    try {
      const unit = units === 'metric' ? 'metric' : 'imperial';
      let currentUrl = '';
      
      if (lat && lon) {
        currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=${unit}&lang=ru`;
      } else {
        currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${API_KEY}&units=${unit}&lang=ru`;
      }

      const currRes = await fetch(currentUrl);
      if (!currRes.ok) throw new Error('Город не найден');
      const currData = await currRes.json();
      
      setWeather(currData);
      if (!lat && !lon) {
        localStorage.setItem('weather_city', currData.name);
        setCurrentCity(currData.name);
      }

      const foreRes = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${currData.coord.lat}&lon=${currData.coord.lon}&appid=${API_KEY}&units=${unit}&lang=ru`);
      const foreData = await foreRes.json();
      setForecast(foreData);

      // Установка фона
      const isDay = currData.weather[0].icon.endsWith('d');
      const main = currData.weather[0].main.toLowerCase();
      document.body.className = '';
      if (!isDay) document.body.classList.add('night');
      else if (main.includes('clear')) document.body.classList.add('clear');
      else if (main.includes('cloud')) document.body.classList.add('clouds');
      else if (main.includes('rain') || main.includes('thunder')) document.body.classList.add('rain');
      else if (main.includes('snow')) document.body.classList.add('snow');

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather(currentCity);
  }, [units]);

  // Геолокация
  const handleGeo = async () => {
    setGeoStatus('loading');
    try {
      let coords;
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Geolocation) {
        const { Geolocation } = window.Capacitor.Plugins;
        const perm = await Geolocation.requestPermissions();
        if (perm.location === 'denied') throw new Error('Доступ запрещён');
        const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true });
        coords = pos.coords;
      } else {
        coords = await new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true }));
      }
      
      const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${coords.latitude}&lon=${coords.longitude}&appid=${API_KEY}&units=metric&lang=ru`);
      const data = await res.json();
      
      setGeoCity(`${data.name}${data.sys?.country ? ', ' + data.sys.country : ''}`);
      setGeoStatus('success');
      
      fetchWeather(null, coords.latitude, coords.longitude);
      setTimeout(() => setGeoStatus(null), 1500);
    } catch (err) {
      setGeoStatus(null);
      setError(err.message || 'Ошибка геолокации');
    }
  };

  // Проверка обновлений
  const checkUpdates = async () => {
    setCheckingUpdates(true);
    setUpdateInfo(null);
    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`);
      if (!res.ok) throw new Error('Ошибка GitHub API');
      const data = await res.json();
      
      const latestVersion = data.tag_name;
      
      if (isNewerVersion(latestVersion, CURRENT_VERSION)) {
        setUpdateInfo({ status: 'new', version: latestVersion, url: data.html_url });
      } else {
        setUpdateInfo({ status: 'latest' });
      }
    } catch (err) {
      setUpdateInfo({ status: 'error', message: err.message });
    } finally {
      setCheckingUpdates(false);
    }
  };

  const getForecastDays = () => {
    if (!forecast) return [];
    const byDay = {};
    forecast.list.forEach(item => {
      const d = new Date(item.dt * 1000);
      const key = d.toISOString().slice(0, 10);
      const hour = d.getHours();
      if (!byDay[key] || Math.abs(hour - 12) < Math.abs(byDay[key].hour - 12)) {
        byDay[key] = { ...item, hour };
      }
    });
    return Object.values(byDay).slice(0, 5);
  };

  return (
    <div className="app">
      {screen === 'weather' && (
        <div className="screen-weather">
          <header className="search-bar">
            <input 
              type="text" 
              placeholder="Введите город..." 
              onKeyDown={(e) => { if (e.key === 'Enter') { setCurrentCity(e.target.value); fetchWeather(e.target.value); e.target.value = ''; }}}
            />
            <button onClick={handleGeo}>📍</button>
            <button onClick={() => setUnits(u => u === 'metric' ? 'imperial' : 'metric')}>
              {units === 'metric' ? '°C' : '°F'}
            </button>
          </header>

          {error && <div className="error">{error}</div>}

          {loading && !weather && <div className="loader">Загрузка...</div>}

          {weather && (
            <main className="current-card">
              <div className="current-top">
                <div>
                  <h1>{weather.name}</h1>
                  <p>{new Date(weather.dt * 1000).toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
                </div>
                <img src={`https://openweathermap.org/img/wn/${weather.weather[0].icon}@4x.png`} alt="icon" />
              </div>
              <div className="current-main">
                <div className="temp">{Math.round(weather.main.temp)}°</div>
                <div className="details">
                  <p style={{ textTransform: 'capitalize' }}>{weather.weather[0].description}</p>
                  <p>Ощущается: {Math.round(weather.main.feels_like)}°</p>
                  <p>Влажность: {weather.main.humidity}%</p>
                  <p>Ветер: {weather.wind.speed} м/с</p>
                </div>
              </div>
            </main>
          )}

          {forecast && (
            <section className="forecast">
              <h2>Прогноз на 5 дней</h2>
              <div className="forecast-grid">
                {getForecastDays().map(day => {
                  const date = new Date(day.dt * 1000);
                  return (
                    <div key={day.dt} className="forecast-day">
                      <div className="day-name">{date.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
                      <img src={`https://openweathermap.org/img/wn/${day.weather[0].icon}@2x.png`} alt="icon" />
                      <div className="day-temp">{Math.round(day.main.temp_max)}° <span>{Math.round(day.main.temp_min)}°</span></div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {screen === 'settings' && (
        <div className="screen-settings">
          <div className="settings-card">
            <h2>Настройки</h2>
            <div className="settings-item">
              <span>Версия: {CURRENT_VERSION}</span>
            </div>
            <div className="settings-item" style={{ marginTop: '10px' }}>
              <span>Обновления</span>
              <button onClick={checkUpdates} disabled={checkingUpdates}>
                {checkingUpdates ? 'Проверка...' : 'Проверить'}
              </button>
            </div>
            {updateInfo && (
              <div className={`update-status ${updateInfo.status}`}>
                {updateInfo.status === 'latest' && 'У вас последняя версия ✓'}
                {updateInfo.status === 'new' && (
                  <>Доступна новая версия: <b>{updateInfo.version}</b><br/>
                  <a href={updateInfo.url} target="_blank" rel="noreferrer">Скачать</a></>
                )}
                {updateInfo.status === 'error' && `Ошибка: ${updateInfo.message}`}
              </div>
            )}
          </div>
        </div>
      )}

      <nav className="bottom-nav">
        <div className={`nav-item ${screen === 'weather' ? 'active' : ''}`} onClick={() => setScreen('weather')}>
          <span>☀️ Погода</span>
        </div>
        <div className={`nav-item ${screen === 'settings' ? 'active' : ''}`} onClick={() => setScreen('settings')}>
          <span>⚙️ Настройки</span>
        </div>
      </nav>

      {geoStatus && (
        <div className="geo-overlay active">
          <div className="geo-card">
            {geoStatus === 'loading' ? (
              <>
                <div className="spinner"></div>
                <div className="geo-title">Определяем местоположение…</div>
              </>
            ) : (
              <>
                <div className="success-check">✓</div>
                <div className="geo-title">Найдено!</div>
                <div className="geo-city">{geoCity}</div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
    }
