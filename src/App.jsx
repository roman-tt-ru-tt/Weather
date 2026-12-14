import { useState, useEffect, useRef } from 'react';
import './App.css';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Capacitor } from '@capacitor/core';
import { FileOpener } from '@capawesome-team/capacitor-file-opener';
import { NativeSettings, AndroidSettings } from 'capacitor-native-settings';

const API_KEY = 'c52724434fe5be282d2ed7a70bc3eef8';
const GITHUB_REPO = 'roman-tt-ru-tt/Weather';
const CURRENT_VERSION = '1.4.0';

const Icon = ({ name, size = 24, color = 'currentColor', fill = 'none' }) => {
  const icons = {
    search: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>,
    geo: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>, 
    weather: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/>,
    settings: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/>, 
    check: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"/>,
    bell: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>,
    refresh: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>,
    install: <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>,
  };
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} stroke={color} fill={fill} xmlns="http://www.w3.org/2000/svg">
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
  const notificationActive = useRef(false);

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
      if (!currRes.ok) throw new Error('Не удалось загрузить погоду.');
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

  // --- Уведомления ---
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
                  foreground: true // Приложение откроется быстро для обновления
                }
              ]
            }
          ]
        });
      } catch (e) { console.log(e); }
    };
    setupNotifications();

    const listener = LocalNotifications.addListener('localNotificationActionPerformed', (notification) => {
      if (notification.actionId === 'refresh') {
        fetchWeather(savedLocation, true).then(() => {
          updateNotification(); // Пересоздаем после загрузки
        });
      }
    });

    return () => {
      listener.then(l => l.remove());
    };
  }, [savedLocation]);

  useEffect(() => {
    fetchWeather(savedLocation);
  }, [units]);

  const updateNotification = async () => {
    if (!lastWeatherRef.current || !notificationsEnabled) return;
    
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;

    const w = lastWeatherRef.current;
    const temp = Math.round(w.main.temp);
    const desc = w.weather[0].description;
    const timeString = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });

    await LocalNotifications.cancel({ notifications: [{ id: 1 }] });
    
    // Если keepNotification включен, мы используем trick с дублированием, чтобы оно не пропадало
    await LocalNotifications.schedule({
      notifications: [
        {
          title: `Погода в ${w.name}: ${temp}°C`,
          body: `${desc.charAt(0).toUpperCase() + desc.slice(1)}. Ощущается как ${Math.round(w.main.feels_like)}°C\n🕒 Обновлено в ${timeString}`,
          id: 1,
          ongoing: keepNotification,
          autoCancel: false,
          actionTypeId: 'WEATHER_ACTIONS',
          // Эта настройка помогает вернуть уведомление, если его снесли, но требует WorkManager в идеале.
        }
      ]
    });
    notificationActive.current = true;
  };

  useEffect(() => {
    let intervalId;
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
    if (newVal) updateNotification(); // Принудительно обновляем, чтобы применилось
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
          setError('Доступ к геолокации запрещён.');
          NativeSettings.openAndroid({ option: AndroidSettings.ApplicationDetails }).catch(() => {});
          return;
        }
        const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 10000 });
        coords = pos.coords;
      } else {
        coords = await new Promise((res, rej) => 
          navigator.geolocation.getCurrentPosition(res, (err) => {
              rej(new Error(err.code === 2 ? 'GPS выключен' : 'Ошибка геолокации'));
          }, { enableHighAccuracy: true, timeout: 10000 })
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
      if (errorMsg.includes('Location services are not enabled') || errorMsg.includes('GPS выключен')) {
        errorMsg = 'Службы геолокации выключены. Включите GPS.';
        NativeSettings.openAndroid({ option: AndroidSettings.Location }).catch(() => {});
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
      if (!res.ok) throw new Error(res.status === 404 ? 'Релизы не найдены.' : 'Ошибка GitHub.');
      
      const data = await res.json();
      const latestVersion = data.tag_name;
      
      if (isNewerVersion(latestVersion, CURRENT_VERSION)) {
        const apkAsset = data.assets.find(a => a.name.endsWith('.apk'));
        if (!apkAsset) {
          setUpdateInfo({ status: 'error', message: 'В релизе нет APK файла.' });
          return;
        }
        setUpdateInfo({ status: 'new', version: latestVersion, url: data.html_url, apkUrl: apkAsset.browser_download_url });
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
        try {
          const result = await Filesystem.writeFile({
            path: `update-${updateInfo.version}.apk`,
            data: base64data,
            directory: Directory.Cache,
          });
          setDownloadProgress('Установка...');
          try {
            await FileOpener.open({ filePath: result.uri, contentType: 'application/vnd.android.package-archive' });
          } catch (openErr) {
            setDownloadProgress('Разрешите установку');
            setTimeout(() => NativeSettings.openAndroid({ option: AndroidSettings.ApplicationDetails }).catch(() => {}), 1000);
          }
          setDownloadProgress('');
          setIsDownloading(false);
        } catch (err) {
          setDownloadProgress('Ошибка');
          setTimeout(() => setDownloadProgress(''), 2000);
          setIsDownloading(false);
        }
      };
    } catch (err) {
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
          <div className="header-title">
            <h1>Настройки</h1>
          </div>

          <div className="settings-group">
            <div className="settings-card">
              <div className="settings-item">
                <div className="item-left">
                  <div className="icon-box purple"><Icon name="bell" size={20} color="#c4b5fd" /></div>
                  <div className="item-text">
                    <span>Уведомления</span>
                    <small>Показывать погоду в шторке</small>
                  </div>
                </div>
                <label className="switch">
                  <input type="checkbox" checked={notificationsEnabled} onChange={handleNotificationToggle} />
                  <span className="slider round"></span>
                </label>
              </div>

              <div className="divider"></div>

              <div className="settings-item">
                <div className="item-left">
                  <div className="icon-box green"><Icon name="refresh" size={20} color="#4ade80" /></div>
                  <div className="item-text">
                    <span>Не удалять при закрытии</span>
                    <small>Оставлять уведомление в шторке</small>
                  </div>
                </div>
                <label className="switch">
                  <input type="checkbox" checked={keepNotification} onChange={handleKeepNotificationToggle} disabled={!notificationsEnabled} />
                  <span className="slider round"></span>
                </label>
              </div>
            </div>
          </div>

          <div className="settings-group-title">Обновления</div>
          <div className="settings-group">
            <div className="settings-card">
              <div className="settings-item clickable" onClick={checkUpdates}>
                <div className="item-left">
                  <div className="icon-box blue"><Icon name="refresh" size={20} color="#60a5fa" /></div>
                  <div className="item-text">
                    <span>Проверить сейчас</span>
                    <small>Установлена версия {CURRENT_VERSION}</small>
                  </div>
                </div>
                {checkingUpdates ? <span className="spinner-small"></span> : <span className="chevron">›</span>}
              </div>

              {updateInfo && (
                <>
                  <div className="divider"></div>
                  <div className="update-result">
                    {updateInfo.status === 'latest' && (
                      <div className="update-msg success"><Icon name="check" size={16} color="#4ade80" /> У вас последняя версия</div>
                    )}
                    {updateInfo.status === 'new' && (
                      <div className="update-msg new">
                        <span>Доступна новая версия: <b>{updateInfo.version}</b></span>
                        {isDownloading ? (
                          <div className="download-progress">{downloadProgress}</div>
                        ) : (
                          <button onClick={handleInstallUpdate} className="install-btn-small">
                            <Icon name="install" size={16} /> Обновить
                          </button>
                        )}
                      </div>
                    )}
                    {updateInfo.status === 'error' && <div className="update-msg error">{updateInfo.message}</div>}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <nav className="bottom-nav">
        <div className={`nav-item ${screen === 'weather' ? 'active' : ''}`} onClick={() => setScreen('weather')}>
          <Icon name="weather" size={24} />
          <span>Главная</span>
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
