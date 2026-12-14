import { useState, useEffect, useRef } from 'react';
import './App.css';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { FileOpener } from '@capawesome-team/capacitor-file-opener';
import { NativeSettings, AndroidSettings } from 'capacitor-native-settings';

const API_KEY = 'c52724434fe5be282d2ed7a70bc3eef8';
const GITHUB_REPO = 'roman-tt-ru-tt/Weather';
const CURRENT_VERSION = '1.4.0'; // <--- МЕНЯТЬ НЕ НУЖНО, ЭКШЕН ОБНОВИТ САМ

const Icon = ({ name, size = 24, color = 'currentColor' }) => {
  const icons = {
    search: <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>,
    geo: <path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/>,
    weather: <path d="M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.79 1.42-1.41zM4 10.5H1v2h3v-2zm9-9.95h-2V3.5h2V.55zm7.45 3.91l-1.41-1.41-1.79 1.79 1.41 1.41 1.79-1.79zm-3.21 13.7l1.79 1.8 1.41-1.41-1.8-1.79-1.4 1.4zM20 10.5v2h3v-2h-3zm-8-5c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm-1 16.95h2V19.5h-2v2.95zm-7.45-3.91l1.41 1.41 1.79-1.8-1.41-1.41-1.79 1.8z"/>,
    settings: <path d="M19.14,12.94c0.04-0.3,0.06-0.61,0.06-0.94c0-0.32-0.02-0.64-0.06-0.94l2.03-1.58c0.18-0.14,0.23-0.41,0.12-0.61 l-1.92-3.32c-0.12-0.22-0.37-0.29-0.59-0.22l-2.39,0.96c-0.5-0.38-1.03-0.7-1.62-0.94L14.4,2.81c-0.04-0.24-0.24-0.41-0.48-0.41 h-3.84c-0.24,0-0.43,0.17-0.47,0.41L9.25,5.35C8.66,5.59,8.12,5.92,7.63,6.29L5.24,5.33c-0.22-0.08-0.47,0-0.59,0.22L2.73,8.87 C2.62,9.08,2.66,9.34,2.86,9.48l2.03,1.58C4.84,11.36,4.8,11.69,4.8,12s0.02,0.64,0.06,0.94l-2.03,1.58 c-0.18,0.14-0.23,0.41-0.12,0.61l1.92,3.32c0.12,0.22,0.37,0.29,0.59,0.22l2.39-0.96c0.5,0.38,1.03,0.7,1.62,0.94l0.36,2.54 c0.05,0.24,0.24,0.41,0.48,0.41h3.84c0.24,0,0.44-0.17,0.47-0.41l0.36-2.54c0.59-0.24,1.13-0.56,1.62-0.94l2.39,0.96 c0.22,0.08,0.47,0,0.59-0.22l1.92-3.32c0.12-0.22,0.07-0.49-0.12-0.61L19.14,12.94z M12,15.6c-1.98,0-3.6-1.62-3.6-3.6 s1.62-3.6,3.6-3.6s3.6,1.62,3.6,3.6S13.98,15.6,12,15.6z"/>,
    check: <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>,
    download: <path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/>,
    bell: <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2zm-2 1H8v-6c0-2.48 1.51-4.5 4-4.5s4 2.02 4 4.5v6z"/>,
    install: <path d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z"/>,
    refresh: <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/>
  };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill={color}>
      {icons[name]}
    </svg>
  );
};

const isNewerVersion = (newV, currentV) => {
  const n = newV.replace('v', '').split('.').map(Number);
  const c = currentV.replace('v', '').split('.').map(Number);
  for (let i = 0; i < Math.max(n.length, c.length); i++) {
    const num1 = n[i] || 0;
    const num2 = c[i] || 0;
    if (num1 > num2) return true;
    if (num1 < num2) return false;
  }
  return false;
};

export default function App() {
  const [screen, setScreen] = useState('weather');
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [units, setUnits] = useState('metric');
  const [lastUpdated, setLastUpdated] = useState(null);
  
  const [savedLocation, setSavedLocation] = useState(() => {
    const saved = localStorage.getItem('weather_location');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) {}
    }
    return { type: 'city', value: 'Minsk' };
  });
  
  const [geoStatus, setGeoStatus] = useState(null);
  const [geoCity, setGeoCity] = useState('');
  const [updateInfo, setUpdateInfo] = useState(null);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState('');

  const [notificationsEnabled, setNotificationsEnabled] = useState(() => {
    return localStorage.getItem('weather_notifications') === 'true';
  });
  
  const [keepNotification, setKeepNotification] = useState(() => {
    return localStorage.getItem('weather_keep_notification') === 'true';
  });
  
  const lastWeatherRef = useRef(null);

  const fetchWeather = async (location, isBackground = false) => {
    if (!isBackground) setLoading(true);
    if (!isBackground) setError('');
    
    try {
      const unit = units === 'metric' ? 'metric' : 'imperial';
      let currentUrl = '';
      
      if (location.type === 'coords') {
        currentUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${location.lat}&lon=${location.lon}&appid=${API_KEY}&units=${unit}&lang=ru`;
      } else {
        currentUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(location.value)}&appid=${API_KEY}&units=${unit}&lang=ru`;
      }

      const currRes = await fetch(currentUrl);
      if (!currRes.ok) {
        if (currRes.status === 404) throw new Error('Город не найден.');
        if (currRes.status === 401) throw new Error('Ошибка ключа API.');
        throw new Error('Не удалось загрузить погоду.');
      }
      const currData = await currRes.json();
      
      setWeather(currData);
      lastWeatherRef.current = currData;
      setLastUpdated(new Date());

      if (location.type === 'city') {
        const newLoc = { type: 'city', value: currData.name };
        localStorage.setItem('weather_location', JSON.stringify(newLoc));
        setSavedLocation(newLoc);
      }

      if (!isBackground) {
        const foreRes = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${currData.coord.lat}&lon=${currData.coord.lon}&appid=${API_KEY}&units=${unit}&lang=ru`);
        const foreData = await foreRes.json();
        setForecast(foreData);
      }

      const isDay = currData.weather[0].icon.endsWith('d');
      const main = currData.weather[0].main.toLowerCase();
      document.body.className = '';
      if (!isDay) document.body.classList.add('night');
      else if (main.includes('clear')) document.body.classList.add('clear');
      else if (main.includes('cloud')) document.body.classList.add('clouds');
      else if (main.includes('rain') || main.includes('thunder')) document.body.classList.add('rain');
      else if (main.includes('snow')) document.body.classList.add('snow');

    } catch (err) {
      if (!isBackground) setError(err.message);
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  useEffect(() => {
    const setupNotifications = async () => {
      try {
        await LocalNotifications.registerActionTypes({
          types: [
            {
              id: 'WEATHER_ACTIONS',
              actions: [
                {
                  id: 'refresh',
                  title: 'Обновить',
                  foreground: true
                }
              ]
            }
          ]
        });
      } catch (e) {
        console.log('Action types error', e);
      }
    };
    setupNotifications();

    const listener = LocalNotifications.addListener('localNotificationActionPerformed', (notification) => {
      if (notification.actionId === 'refresh') {
        fetchWeather(savedLocation);
      }
    });

    return () => {
      listener.then(l => l.remove());
    };
  }, [savedLocation]);

  useEffect(() => {
    fetchWeather(savedLocation);
  }, [units]);

  useEffect(() => {
    let intervalId;

    const updateNotification = async () => {
      if (!lastWeatherRef.current) return;
      
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display !== 'granted') {
        const req = await LocalNotifications.requestPermissions();
        if (req.display !== 'granted') return;
      }

      const w = lastWeatherRef.current;
      const temp = Math.round(w.main.temp);
      const desc = w.weather[0].description;
      const timeString = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

      await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
      await LocalNotifications.schedule({
        notifications: [
          {
            title: `Погода в ${w.name}: ${temp}°C`,
            body: `${desc.charAt(0).toUpperCase() + desc.slice(1)}. Ощущается как ${Math.round(w.main.feels_like)}°C\n🕒 Обновлено в ${timeString}`,
            id: 1,
            ongoing: keepNotification,
            autoCancel: !keepNotification,
            actionTypeId: 'WEATHER_ACTIONS'
          }
        ]
      });
    };

    if (notificationsEnabled) {
      LocalNotifications.requestPermissions().then(perm => {
        if (perm.display === 'granted') {
          updateNotification();
          intervalId = setInterval(() => {
            fetchWeather(savedLocation, true).then(() => {
              updateNotification();
            });
          }, 15 * 60 * 1000);
        } else {
          setNotificationsEnabled(false);
          localStorage.setItem('weather_notifications', 'false');
        }
      });
    } else {
      LocalNotifications.cancel({ notifications: [{ id: 1 }] });
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [notificationsEnabled, keepNotification, savedLocation]);

  const handleNotificationToggle = () => {
    const newVal = !notificationsEnabled;
    setNotificationsEnabled(newVal);
    localStorage.setItem('weather_notifications', newVal.toString());
  };

  const handleKeepNotificationToggle = () => {
    const newVal = !keepNotification;
    setKeepNotification(newVal);
    localStorage.setItem('weather_keep_notification', newVal.toString());
  };

  const handleGeo = async () => {
    setGeoStatus('loading');
    setError('');
    try {
      let coords;
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Geolocation) {
        const { Geolocation } = window.Capacitor.Plugins;
        const perm = await Geolocation.requestPermissions();
        if (perm.location === 'denied') {
          setGeoStatus(null);
          setError('Доступ к геолокации запрещён. Откройте настройки и разрешите доступ.');
          NativeSettings.openAndroid({ option: AndroidSettings.ApplicationDetails }).catch(() => {});
          return;
        }
        
        const pos = await Geolocation.getCurrentPosition({ 
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        });
        coords = pos.coords;
      } else {
        coords = await new Promise((res, rej) => 
          navigator.geolocation.getCurrentPosition(
            res, 
            (err) => {
              const msgs = {
                1: 'Доступ к геолокации запрещён',
                2: 'Службы геолокации выключены. Включите GPS в настройках.',
                3: 'Превышено время ожидания GPS. Попробуйте выйти на улицу.'
              };
              rej(new Error(msgs[err.code] || 'Неизвестная ошибка геолокации'));
            }, 
            { enableHighAccuracy: true, timeout: 10000 }
          )
        );
      }
      
      const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${coords.latitude}&lon=${coords.longitude}&appid=${API_KEY}&units=metric&lang=ru`);
      const data = await res.json();
      
      setGeoCity(`${data.name}${data.sys?.country ? ', ' + data.sys.country : ''}`);
      setGeoStatus('success');
      
      const newLoc = { type: 'coords', lat: coords.latitude, lon: coords.longitude };
      localStorage.setItem('weather_location', JSON.stringify(newLoc));
      setSavedLocation(newLoc);

      fetchWeather(newLoc);
      setTimeout(() => setGeoStatus(null), 1500);
    } catch (err) {
      setGeoStatus(null);
      let errorMsg = err.message || '';
      if (errorMsg.includes('Location services are not enabled')) {
        errorMsg = 'Службы геолокации выключены. Откройте настройки и включите GPS.';
        NativeSettings.openAndroid({ option: AndroidSettings.Location }).catch(() => {});
      } else if (errorMsg.includes('Could not obtain location in time')) {
        errorMsg = 'Не удалось определить местоположение вовремя. Убедитесь, что вы на улице или у окна.';
      }
      setError(errorMsg || 'Не удалось определить местоположение');
    }
  };

  const checkUpdates = async () => {
    setCheckingUpdates(true);
    setUpdateInfo(null);
    setError('');
    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
        headers: { 'Accept': 'application/vnd.github.v3+json' }
      });
      
      if (!res.ok) {
        if (res.status === 404) throw new Error('Релизы не найдены. Сначала создайте релиз на GitHub.');
        throw new Error('Ошибка сервера GitHub. Попробуйте позже.');
      }
      
      const data = await res.json();
      const latestVersion = data.tag_name;
      
      if (isNewerVersion(latestVersion, CURRENT_VERSION)) {
        const apkAsset = data.assets.find(a => a.name.endsWith('.apk'));
        if (!apkAsset) {
          setUpdateInfo({ status: 'error', message: 'В релизе нет APK файла.' });
          return;
        }
        
        setUpdateInfo({ 
          status: 'new', 
          version: latestVersion, 
          url: data.html_url,
          apkUrl: apkAsset.browser_download_url 
        });
      } else {
        setUpdateInfo({ status: 'latest' });
      }
    } catch (err) {
      setUpdateInfo({ status: 'error', message: err.message || 'Ошибка сети' });
    } finally {
      setCheckingUpdates(false);
    }
  };

  const handleInstallUpdate = async () => {
    if (!updateInfo?.apkUrl) return;

    setIsDownloading(true);
    setDownloadProgress('Скачивание...');

    try {
      const response = await fetch(updateInfo.apkUrl);
      if (!response.ok) throw new Error('Ошибка скачивания');
      
      const blob = await response.blob();
      const reader = new FileReader();
      reader.readAsDataURL(blob); 
      
      reader.onloadend = async () => {
        const base64data = reader.result.split(',')[1];
        const fileName = `update-${updateInfo.version}.apk`;

        try {
          const result = await Filesystem.writeFile({
            path: fileName,
            data: base64data,
            directory: Directory.Cache,
          });

          setDownloadProgress('Установка...');

          try {
            await FileOpener.open({
              filePath: result.uri,
              contentType: 'application/vnd.android.package-archive'
            });
          } catch (openErr) {
            console.error('FileOpener error:', openErr);
            setDownloadProgress('Разрешите установку из этого источника');
            setTimeout(() => {
              NativeSettings.openAndroid({ option: AndroidSettings.ApplicationDetails }).catch(() => {});
            }, 1000);
          }

          setDownloadProgress('');
          setIsDownloading(false);
        } catch (err) {
          console.error(err);
          setDownloadProgress('Ошибка сохранения');
          setTimeout(() => setDownloadProgress(''), 2000);
          setIsDownloading(false);
        }
      };
    } catch (err) {
      console.error(err);
      setDownloadProgress('Ошибка сети');
      setTimeout(() => setDownloadProgress(''), 2000);
      setIsDownloading(false);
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
              onKeyDown={(e) => { 
                if (e.key === 'Enter') { 
                  const loc = { type: 'city', value: e.target.value };
                  setSavedLocation(loc);
                  fetchWeather(loc); 
                  e.target.value = ''; 
                }
              }}
            />
            <button onClick={handleGeo} title="Моё местоположение">
              <Icon name="geo" size={20} />
            </button>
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
              
              <div className="update-row">
                <span className="last-updated">
                  Обновлено: {lastUpdated ? lastUpdated.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }) : '—'}
                </span>
                <button className="refresh-btn" onClick={() => fetchWeather(savedLocation)} title="Обновить погоду">
                  <Icon name="refresh" size={16} /> Обновить
                </button>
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="bell" size={20} color="#c4b5fd" />
                <span>Показывать уведомления</span>
              </div>
              <label className="switch">
                <input type="checkbox" checked={notificationsEnabled} onChange={handleNotificationToggle} />
                <span className="slider round"></span>
              </label>
            </div>

            <div className="settings-item" style={{ marginTop: '10px' }}>
              <span>Не выгружать при закрытии</span>
              <label className="switch">
                <input type="checkbox" checked={keepNotification} onChange={handleKeepNotificationToggle} disabled={!notificationsEnabled} />
                <span className="slider round"></span>
              </label>
            </div>

            <div className="settings-item" style={{ marginTop: '10px' }}>
              <span>Версия: {CURRENT_VERSION}</span>
            </div>
            
            <div className="settings-item" style={{ marginTop: '10px' }}>
              <span>Обновления</span>
              <button onClick={checkUpdates} disabled={checkingUpdates || isDownloading}>
                {checkingUpdates ? 'Проверка...' : 'Проверить'}
              </button>
            </div>
            
            {updateInfo && (
              <div className={`update-status ${updateInfo.status}`}>
                {updateInfo.status === 'latest' && (
                  <><Icon name="check" size={16} color="#4ade80" /> У вас последняя версия</>
                )}
                {updateInfo.status === 'new' && (
                  <>
                    <div style={{marginBottom: '8px'}}>Доступна новая версия: <b>{updateInfo.version}</b></div>
                    {isDownloading ? (
                      <div style={{ color: '#c4b5fd', fontWeight: 'bold' }}>{downloadProgress}</div>
                    ) : (
                      <button onClick={handleInstallUpdate} className="install-btn">
                        <Icon name="install" size={16} /> Скачать и установить
                      </button>
                    )}
                  </>
                )}
                {updateInfo.status === 'error' && `Ошибка: ${updateInfo.message}`}
              </div>
            )}
          </div>
        </div>
      )}

      <nav className="bottom-nav">
        <div className={`nav-item ${screen === 'weather' ? 'active' : ''}`} onClick={() => setScreen('weather')}>
          <Icon name="weather" size={24} />
          <span>Погода</span>
        </div>
        <div className={`nav-item ${screen === 'settings' ? 'active' : ''}`} onClick={() => setScreen('settings')}>
          <Icon name="settings" size={24} />
          <span>Настройки</span>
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
                <div className="success-check"><Icon name="check" size={32} color="#fff" /></div>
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
