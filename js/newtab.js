/**
 * MyHomepage - 新标签页主脚本 v6.0
 * 新增：一键重排 Tab 功能（按域名分组，支持每窗口上限、自动开新窗口）
 */

// ===== 默认配置 =====
const DEFAULT_SETTINGS = {
  searchEngine: 'google',
  theme: 'auto',
  clockFormat: '24',
  showSeconds: false,
  bgUrl: '',
  bgResolution: '2560',
  bgSource: 'unsplash',
  bgDarkness: 25,
  weatherCity: '',
  weatherSource: 'openmeteo',
  autoLocation: true,
  shortcuts: [],
  favoriteWallpapers: [],
  tabsBgStyle: 'light',
  tabsBgOpacity: 15,
  clockColor: 'white',
  shortcutColor: 'white',
  pinnedDomains: [],
  fontSize: 15,
  tabsWidthPct: 80,
  tabsHeightPx: 400,
  shortcutColumns: 8,     // 收藏夹每行个数
  shortcutRows: 2          // 收藏夹行数
};

// 图库来源
const WALLPAPER_SOURCES = {
  unsplash:      { name: 'Unsplash', seed: 'unsplash' },
  pixabay:       { name: 'Pixabay', seed: 'pixabay' },
  pexels:        { name: 'Pexels', seed: 'pexels' },
  wallhaven:     { name: 'Wallhaven', seed: 'wallhaven' },
  interfacelift: { name: 'InterfaceLIFT', seed: 'interfacelift' },
  googleearth:   { name: 'Google Earth', seed: 'googleearth' }
};

// 分辨率配置
const RESOLUTIONS = {
  '1920': { width: 1920, height: 1080, label: '1080P' },
  '2560': { width: 2560, height: 1440, label: '2K' },
  '3840': { width: 3840, height: 2160, label: '4K' }
};

const SEARCH_ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=', icon: 'https://www.google.com/favicon.ico' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=', icon: 'https://www.bing.com/favicon.ico' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=', icon: 'https://duckduckgo.com/favicon.ico' },
  baidu: { name: '百度', url: 'https://www.baidu.com/s?wd=', icon: 'https://www.baidu.com/favicon.ico' }
};

// 全局状态
let settings = { ...DEFAULT_SETTINGS };
let currentSearchEngine = 'google';
let allTabs = [];
let allWindows = [];
let currentWallpapers = [];
let weatherData = null;

// ===== 初始化 =====
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  initClock();
  initSearch();
  initWeather();
  initShortcuts();
  initTabsManager();
  initSettings();
  initKeyboard();
  applySettings();
  loadWallpapers();
});

// ===== 设置管理 =====
async function loadSettings() {
  try {
    const result = await chrome.storage.sync.get('myHomepageSettings');
    if (result.myHomepageSettings) {
      settings = { ...DEFAULT_SETTINGS, ...result.myHomepageSettings };
    }
    currentSearchEngine = settings.searchEngine;
  } catch (e) {
    console.log('使用默认设置');
  }
}

async function saveSettings() {
  try {
    await chrome.storage.sync.set({ myHomepageSettings: settings });
  } catch (e) {
    console.error('保存设置失败:', e);
  }
}

function applySettings() {
  const bgImage = document.getElementById('bgImage');
  if (settings.bgUrl) {
    bgImage.style.backgroundImage = `url(${settings.bgUrl})`;
  } else {
    bgImage.style.background = 'linear-gradient(135deg, #0a0a0a 0%, #1a1a2a 50%, #0a0a0a 100%)';
  }
  document.documentElement.style.setProperty('--overlay-opacity', settings.bgDarkness / 100);
  
  // 应用字体大小
  document.documentElement.style.setProperty('--base-font-size', `${settings.fontSize || 15}px`);
  
  // 应用时钟颜色
  const colorMap = {
    'white': '#ffffff',
    'black': '#000000',
    'red': '#ff3b30',
    'orange': '#ff9500',
    'yellow': '#ffcc00',
    'green': '#34c759',
    'blue': '#007aff',
    'purple': '#af52de'
  };
  const clockColor = settings.clockColor ? colorMap[settings.clockColor] : null;
  if (clockColor) {
    document.documentElement.style.setProperty('--clock-color', clockColor);
  }
  
  // 应用收藏夹文字颜色
  const shortcutColor = settings.shortcutColor ? colorMap[settings.shortcutColor] : null;
  if (shortcutColor) {
    document.documentElement.style.setProperty('--shortcut-color', shortcutColor);
  }
  
  const tabsSection = document.getElementById('tabsSection');
  tabsSection.className = 'tabs-section';
  
  // 清除之前的样式
  tabsSection.style.background = '';
  
  if (settings.tabsBgStyle === 'dark') {
    tabsSection.classList.add('dark-bg');
    tabsSection.style.background = `rgba(0, 0, 0, ${settings.tabsBgOpacity / 100})`;
  } else if (settings.tabsBgStyle === 'none') {
    tabsSection.classList.add('no-bg');
    tabsSection.style.background = 'transparent';
  } else {
    // light
    tabsSection.style.background = `rgba(255, 255, 255, ${settings.tabsBgOpacity / 100})`;
  }
  
  updateSearchEngineIcon();
  applyTheme();
  
  // 应用 Tab 管理器尺寸
  document.documentElement.style.setProperty('--tabs-width-pct', (settings.tabsWidthPct || 80) + '%');
  document.documentElement.style.setProperty('--tabs-height-px', (settings.tabsHeightPx || 400) + 'px');
  
  // 应用收藏夹列数
  document.documentElement.style.setProperty('--shortcut-columns', settings.shortcutColumns || 8);
}

// ===== 图片库加载 =====
function loadWallpapers() {
  const res = RESOLUTIONS[settings.bgResolution] || RESOLUTIONS['2560'];
  const src = settings.bgSource || 'unsplash';
  
  // 缓存检查：同一个来源+分辨率+同一批（5秒内）不重复加载
  const now = Date.now();
  if (currentWallpapers.length > 0 && 
      currentWallpapers[0].source === src &&
      currentWallpapers[0].resolution === settings.bgResolution &&
      currentWallpapers[0].batch && (now - currentWallpapers[0].batch) < 5000) {
    renderWallpapers();
    return;
  }
  
  currentWallpapers = [];
  
  // 每个来源用不同的种子前缀，加上随机值确保每次刷新出不同图片
  const seedBase = {
    unsplash: 'uns',
    pixabay: 'pix',
    pexels: 'pex',
    wallhaven: 'wlh',
    interfacelift: 'ilf',
    googleearth: 'gth'
  };
  const prefix = seedBase[src] || 'def';
  const t = now;
  
  for (let i = 0; i < 8; i++) {
    // picsum.photos 稳定接口，不同来源+不同随机种子保证图不同
    const url = `https://picsum.photos/seed/${prefix}${i}x${t}/${res.width}/${res.height}`;
    currentWallpapers.push({
      url: url,
      source: src,
      resolution: settings.bgResolution,
      batch: now
    });
  }
  
  renderWallpapers();
}

// ===== 时钟功能 =====
function initClock() {
  updateClock();
  setInterval(updateClock, 1000);
}

function updateClock() {
  const now = new Date();
  const timeEl = document.getElementById('clockTime');
  const dateEl = document.getElementById('clockDate');
  const weekEl = document.getElementById('clockWeek');
  const lunarEl = document.getElementById('clockLunar');

  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  if (settings.clockFormat === '12') {
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    timeEl.textContent = settings.showSeconds
      ? `${hours}:${minutes}:${seconds} ${ampm}`
      : `${hours}:${minutes} ${ampm}`;
  } else {
    hours = String(hours).padStart(2, '0');
    timeEl.textContent = settings.showSeconds
      ? `${hours}:${minutes}:${seconds}`
      : `${hours}:${minutes}`;
  }

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  dateEl.textContent = `${year}年${month}月${day}日`;

  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  weekEl.textContent = `星期${weekDays[now.getDay()]}`;

  if (typeof LunarCalendar !== 'undefined') {
    const lunar = LunarCalendar.solarToLunar(now);
    lunarEl.textContent = lunar.fullStr;
  }
}

// ===== 搜索功能 =====
function initSearch() {
  const searchInput = document.getElementById('searchInput');
  const searchBtn = document.getElementById('searchBtn');
  const searchEngineBtn = document.getElementById('searchEngineBtn');
  const dropdown = document.getElementById('searchDropdown');

  searchBtn.addEventListener('click', performSearch);
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch();
  });

  searchEngineBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('show');
  });

  document.addEventListener('click', () => dropdown.classList.remove('show'));

  document.querySelectorAll('.search-option').forEach(option => {
    option.addEventListener('click', () => {
      currentSearchEngine = option.dataset.engine;
      updateSearchEngineIcon();
      dropdown.classList.remove('show');
    });
  });

  searchInput.focus();
}

function updateSearchEngineIcon() {
  const icon = document.getElementById('searchEngineIcon');
  const engine = SEARCH_ENGINES[currentSearchEngine];
  icon.src = engine.icon;
  icon.alt = engine.name;
}

function performSearch() {
  const query = document.getElementById('searchInput').value.trim();
  if (query) {
    const engine = SEARCH_ENGINES[currentSearchEngine];
    window.location.href = engine.url + encodeURIComponent(query);
  }
}

// ===== 天气功能 - 带预报和空气质量 =====
async function initWeather() {
  await updateWeather();
  setInterval(updateWeather, 30 * 60 * 1000);
  initCitySearch();
}

function initCitySearch() {
  const cityInput = document.getElementById('weatherCityInput');
  if (!cityInput) return;
  
  const suggestions = document.createElement('div');
  suggestions.className = 'city-suggestions';
  suggestions.style.cssText = `
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: var(--glass-bg);
    backdrop-filter: blur(20px);
    border: 1px solid var(--glass-border);
    border-radius: 12px;
    margin-top: 8px;
    max-height: 200px;
    overflow-y: auto;
    z-index: 100;
    display: none;
  `;
  cityInput.parentElement.style.position = 'relative';
  cityInput.parentElement.appendChild(suggestions);
  
  let searchTimeout;
  cityInput.addEventListener('input', async (e) => {
    clearTimeout(searchTimeout);
    const query = e.target.value.trim();
    if (query.length < 2) {
      suggestions.style.display = 'none';
      return;
    }
    
    searchTimeout = setTimeout(async () => {
      try {
        const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=zh`);
        const data = await res.json();
        
        if (data.results) {
          suggestions.innerHTML = data.results.map(city => `
            <div class="city-option" data-name="${city.name}" data-lat="${city.latitude}" data-lon="${city.longitude}" style="
              padding: 10px 14px;
              cursor: pointer;
              border-radius: 8px;
              transition: background 0.15s;
            ">${city.name} ${city.admin1 || ''} ${city.country || ''}</div>
          `).join('');
          
          suggestions.querySelectorAll('.city-option').forEach(opt => {
            opt.addEventListener('click', () => {
              cityInput.value = opt.dataset.name;
              settings.weatherCity = opt.dataset.name;
              suggestions.style.display = 'none';
              updateWeather();
            });
            opt.addEventListener('mouseenter', () => opt.style.background = 'rgba(255,255,255,0.1)');
            opt.addEventListener('mouseleave', () => opt.style.background = 'transparent');
          });
          
          suggestions.style.display = 'block';
        }
      } catch (e) {
        suggestions.style.display = 'none';
      }
    }, 300);
  });
  
  document.addEventListener('click', (e) => {
    if (!cityInput.contains(e.target)) suggestions.style.display = 'none';
  });
}

async function updateWeather() {
  try {
    let lat, lon;
    
    if (settings.autoLocation && !settings.weatherCity) {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });
      lat = position.coords.latitude;
      lon = position.coords.longitude;
    } else if (settings.weatherCity) {
      const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(settings.weatherCity)}&count=1`);
      const geoData = await geoRes.json();
      if (geoData.results?.[0]) {
        lat = geoData.results[0].latitude;
        lon = geoData.results[0].longitude;
      }
    }

    if (!lat || !lon) {
      lat = 39.9042;
      lon = 116.4074;
    }

    // 获取当前天气 + 明日预报
    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode&timezone=auto`
    );
    weatherData = await weatherRes.json();

    // 更新天气显示
    const temp = Math.round(weatherData.current_weather.temperature);
    const weatherCode = weatherData.current_weather.weathercode;
    
    // 获取明日温度
    const tomorrowMax = Math.round(weatherData.daily.temperature_2m_max[1]);
    const tomorrowMin = Math.round(weatherData.daily.temperature_2m_min[1]);
    
    // 空气质量
    let aqi = '--';
    let aqiLevel = '';
    try {
      const aqiRes = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi`);
      const aqiData = await aqiRes.json();
      aqi = aqiData.current?.us_aqi || '--';
      // AQI等级
      const aqiVal = parseInt(aqi);
      if (aqiVal <= 50) aqiLevel = '优';
      else if (aqiVal <= 100) aqiLevel = '良';
      else if (aqiVal <= 150) aqiLevel = '轻度污染';
      else if (aqiVal <= 200) aqiLevel = '中度污染';
      else if (aqiVal <= 300) aqiLevel = '重度污染';
      else aqiLevel = '严重污染';
    } catch {}

    document.getElementById('weatherTemp').textContent = `${temp}°`;
    document.getElementById('weatherIcon').textContent = getWeatherEmoji(weatherCode);
    
    // 更新显示
    const weatherWidget = document.getElementById('weatherWidget');
    const weatherCity = document.getElementById('weatherCity');
    if (weatherCity) {
      weatherCity.textContent = settings.weatherCity || '自动定位';
    }
    weatherWidget.title = `当前: ${temp}°C | 明日: ${tomorrowMin}°-${tomorrowMax}°C | 空气质量: ${aqi} ${aqiLevel}\n数据来源: ${settings.weatherSource === 'openmeteo' ? 'Open-Meteo' : '和风天气'}`;
    
  } catch (e) {
    document.getElementById('weatherTemp').textContent = '--°';
  }

  document.getElementById('weatherWidget').addEventListener('click', () => {
    openSettings();
    document.getElementById('weatherCityInput')?.focus();
  });
}

function getWeatherEmoji(code) {
  if (code === 0) return '☀️';
  if (code >= 1 && code <= 3) return '🌤️';
  if (code >= 45 && code <= 48) return '🌫️';
  if (code >= 51 && code <= 65) return '🌧️';
  if (code >= 71 && code <= 77) return '🌨️';
  if (code >= 80 && code <= 82) return '🌦️';
  if (code >= 95) return '⛈️';
  return '🌤️';
}

// ===== 收藏夹 =====
function initShortcuts() {
  renderShortcuts();
}

function renderShortcuts() {
  const container = document.getElementById('shortcutsContainer');
  container.innerHTML = '';

  const totalShortcuts = (settings.shortcutColumns || 8) * (settings.shortcutRows || 2);
  while (settings.shortcuts.length < totalShortcuts) {
    settings.shortcuts.push({ name: '', url: '', key: '' });
  }
  // 如果减少了行数/列数，截断多余
  if (settings.shortcuts.length > totalShortcuts) {
    settings.shortcuts.length = totalShortcuts;
  }

  settings.shortcuts.forEach((shortcut, index) => {
    const item = document.createElement('div');
    item.className = shortcut.url ? 'shortcut-item' : 'shortcut-item empty';
    item.dataset.index = index;
    
    if (shortcut.url) {
      item.title = shortcut.key ? `${shortcut.name} (${shortcut.key})` : shortcut.name;
      const domain = getDomainFromUrl(shortcut.url);
      
      // 检测是否是局域网地址
      const isLocalhost = domain === 'localhost' || domain === '127.0.0.1';
      const isPrivateIP = /^192\.168\./.test(domain) || /^10\./.test(domain) || /^172\.(1[6-9]|2[0-9]|3[01])\./.test(domain);
      const isLocalDomain = domain.endsWith('.local');
      const isLocal = isLocalhost || isPrivateIP || isLocalDomain;
      
      // 处理名称显示 - 支持两行，每行最多10字符
      let displayName = shortcut.name;
      if (shortcut.name.length > 20) {
        displayName = shortcut.name.substring(0, 19) + '…';
      }
      
      // 淡雅底色数组（备用）
      const bgColors = [
        '#8B9DC3', '#A8B5A0', '#B8A9C9', '#C9B8A8',
        '#A0B5B8', '#B8A8A8', '#A8A8B8', '#B5A0A0',
      ];
      const colorIndex = index % bgColors.length;
      const bgColor = bgColors[colorIndex];
      
      // 先尝试加载 favicon，失败则显示首字母
      const faviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
      
      item.innerHTML = `
        <img class="shortcut-icon" src="${faviconUrl}" alt="" style="display:none">
        <div class="shortcut-icon-fallback" style="display:flex;background:${bgColor};color:white;text-shadow:0 1px 2px rgba(0,0,0,0.3);">${shortcut.name.charAt(0).toUpperCase()}</div>
        <span class="shortcut-name" title="${shortcut.name}${shortcut.key ? ' (' + shortcut.key + ')' : ''}">${displayName}</span>
        ${shortcut.key ? `<span class="shortcut-key">${shortcut.key.toUpperCase()}</span>` : ''}
      `;
      
      const img = item.querySelector('.shortcut-icon');
      const fallback = item.querySelector('.shortcut-icon-fallback');
      
      img.addEventListener('load', () => {
        // 图标加载成功，检查尺寸
        if (img.naturalWidth > 16 && img.naturalHeight > 16) {
          img.style.display = 'block';
          fallback.style.display = 'none';
        }
      });
      
      img.addEventListener('error', () => {
        // 图标加载失败，保持显示首字母
        img.style.display = 'none';
        fallback.style.display = 'flex';
      });
      
      // 设置超时，如果长时间未加载也显示首字母
      setTimeout(() => {
        if (!img.complete || img.naturalWidth === 0) {
          img.style.display = 'none';
          fallback.style.display = 'flex';
        }
      }, 3000);
      
      // 点击跳转
      item.addEventListener('click', (e) => {
        if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) {
          e.preventDefault();
          openEditModal(index);
        } else {
          window.location.href = shortcut.url;
        }
      });
      
      // 右键菜单 - 编辑
      item.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        openEditModal(index);
      });
    } else {
      item.innerHTML = `
        <div class="shortcut-icon-fallback">+</div>
        <span class="shortcut-name" style="opacity:0.5">添加</span>
      `;
      item.addEventListener('click', () => openAddModal(index));
    }
    
    container.appendChild(item);
  });
}

function getDomainFromUrl(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

// 尝试加载下一个 favicon 源
function tryNextFavicon(img) {
  const urls = JSON.parse(img.dataset.faviconUrls);
  let index = parseInt(img.dataset.faviconIndex);
  
  index++;
  if (index < urls.length) {
    img.dataset.faviconIndex = index;
    img.src = urls[index];
  } else {
    // 所有源都失败，显示 fallback
    img.style.display = 'none';
    const fallback = img.nextElementSibling;
    if (fallback) fallback.style.display = 'flex';
  }
}

// ===== 判断是否为本扩展的 newtab 页面 =====
function isOurNewTabPage(url) {
  if (!url) return false;
  // Chrome 内置新标签页
  if (url.startsWith('chrome://newtab/')) return true;
  // 本扩展的 newtab 页面（用扩展ID精确匹配，避免误判其他扩展和 web app）
  if (chrome.runtime?.id && url.includes(chrome.runtime.id) && url.includes('newtab.html')) return true;
  return false;
}

// ===== 一键重排 Tab（跨窗口重排，但保留 PWA 独立窗口）=====
async function arrangeTabsByDomain() {
  const tabsPerWindow = settings.tabsPerWindow || 15;
  
  // 获取所有标签和窗口
  const [allTabsList, allWindowsList] = await Promise.all([
    chrome.tabs.query({}),
    chrome.windows.getAll({ windowTypes: ['normal', 'popup', 'app'] })
  ]);
  
  // PWA 窗口（type === 'app'）不参与重排
  const pwaWindowIds = new Set(allWindowsList.filter(w => w.type === 'app').map(w => w.id));
  console.log('[arrange] 所有窗口:', allWindowsList.map(w => ({id:w.id, type:w.type})), 'PWA:', [...pwaWindowIds]);
  
  // 筛选出参与重排的标签（非PWA、非本扩展newtab）
  const arrangeTabs = allTabsList.filter(t => t.url && !isOurNewTabPage(t.url) && !pwaWindowIds.has(t.windowId));
  
  if (arrangeTabs.length < 2) {
    console.log('[arrange] 标签太少，无需重排');
    return;
  }
  
  // 按域名分组
  const domainGroups = new Map();
  arrangeTabs.forEach(tab => {
    try {
      const url = new URL(tab.url);
      const domain = url.hostname.replace(/^www\./, '');
      if (!domainGroups.has(domain)) domainGroups.set(domain, []);
      domainGroups.get(domain).push(tab);
    } catch {}
  });
  
  // 域名排序：标签数多的在前
  const sortedDomains = [...domainGroups.entries()].sort((a, b) => b[1].length - a[1].length);
  
  // 确定主窗口：当前窗口（如果不是PWA），否则找标签最多的非PWA窗口
  const curWin = await chrome.windows.getCurrent();
  let mainWinId = pwaWindowIds.has(curWin.id) ? null : curWin.id;
  if (!mainWinId) {
    let maxCount = 0;
    for (const t of arrangeTabs) {
      if (t.windowId === undefined) continue;
      const count = arrangeTabs.filter(x => x.windowId === t.windowId).length;
      if (count > maxCount) { maxCount = count; mainWinId = t.windowId; }
    }
  }
  if (!mainWinId) { console.warn('[arrange] 找不到主窗口'); return; }
  
  // === 第1步：把所有参与重排的标签集中到主窗口 ===
  for (let i = 0; i < arrangeTabs.length; i++) {
    const tab = arrangeTabs[i];
    if (tab.windowId === mainWinId) continue;
    try { await chrome.tabs.move(tab.id, { windowId: mainWinId, index: -1 }); } catch {}
  }
  
  // === 第2步：在主窗口内按域名排序 ===
  let idx = 1; // 索引0是newtab
  for (const [, tabs] of sortedDomains) {
    for (const tab of tabs) {
      try { await chrome.tabs.move(tab.id, { windowId: mainWinId, index: idx++ }); } catch {}
    }
  }
  
  // === 第3步：超出 tabsPerWindow 的分批开新窗口 ===
  const mainTabs = (await chrome.tabs.query({windowId: mainWinId})).filter(t => !isOurNewTabPage(t.url));
  let overflow = mainTabs.slice(tabsPerWindow);
  while (overflow.length > 0) {
    try {
      const nw = await chrome.windows.create({ tabId: overflow[0].id, type: 'normal', focused: false });
      for (let i = 1; i < overflow.length && i < tabsPerWindow; i++) {
        try { await chrome.tabs.move(overflow[i].id, { windowId: nw.id, index: -1 }); } catch {}
      }
      overflow = overflow.slice(tabsPerWindow);
    } catch { break; }
  }
  
  settings.arranged = true;
  await saveSettings();
  console.log('[arrange] 重排完成');
}

// ===== Tab 管理器 =====
function initTabsManager() {
  loadTabs();
  
  document.getElementById('refreshTabs').addEventListener('click', loadTabs);
  document.getElementById('closeAllTabs').addEventListener('click', async () => {
    if (confirm('关闭所有窗口的所有标签页？（Chrome Web App 不会被关闭）')) {
      const tabs = await chrome.tabs.query({});
      const currentTab = tabs.find(t => t.active && isOurNewTabPage(t.url));
      // 不关闭 web app 标签（包含 PWA 图标的应用）
      // 也不关闭 chrome:// 和 chrome-extension:// 页面
      const tabIds = tabs.filter(t => {
        if (t.id === currentTab?.id) return false;
        if (t.url?.startsWith('chrome://')) return false;
        if (t.url?.startsWith('chrome-extension://') && !isOurNewTabPage(t.url)) return false;
        return true;
      }).map(t => t.id);
      if (tabIds.length > 0) await chrome.tabs.remove(tabIds);
      loadTabs();
    }
  });

  document.getElementById('closeDuplicates')?.addEventListener('click', closeDuplicateTabs);
  
  // 一键重排
  document.getElementById('arrangeTabs')?.addEventListener('click', async () => {
    await arrangeTabsByDomain();
    loadTabs();
  });
  
  // 标签搜索
  const searchInput = document.getElementById('tabsSearch');
  const clearBtn = document.getElementById('clearTabsSearch');
  
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase();
      filterTabs(query);
      // 显示/隐藏清除按钮
      if (clearBtn) {
        clearBtn.style.display = query ? 'flex' : 'none';
      }
    });
    
    // 清除按钮
    if (clearBtn) {
      clearBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        searchInput.value = '';
        filterTabs('');
        clearBtn.style.display = 'none';
        // 让搜索框失去焦点，恢复原始宽度
        searchInput.blur();
      });
    }
    
    // 键盘导航
    searchInput.addEventListener('keydown', (e) => {
      const visibleItems = Array.from(document.querySelectorAll('.tab-item')).filter(item => 
        item.style.display !== 'none'
      );
      const currentIndex = visibleItems.findIndex(item => item.classList.contains('search-highlight'));
      
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (visibleItems.length === 0) return;
        
        visibleItems.forEach(item => item.classList.remove('search-highlight'));
        const nextIndex = currentIndex < visibleItems.length - 1 ? currentIndex + 1 : 0;
        visibleItems[nextIndex].classList.add('search-highlight');
        visibleItems[nextIndex].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (visibleItems.length === 0) return;
        
        visibleItems.forEach(item => item.classList.remove('search-highlight'));
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : visibleItems.length - 1;
        visibleItems[prevIndex].classList.add('search-highlight');
        visibleItems[prevIndex].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const highlighted = document.querySelector('.tab-item.search-highlight');
        if (highlighted) {
          const tabId = parseInt(highlighted.dataset.tabId);
          const tab = allTabs.find(t => t.id === tabId);
          if (tab) {
            chrome.windows.update(tab.windowId, { focused: true });
            chrome.tabs.update(tabId, { active: true });
          }
        } else if (visibleItems.length > 0) {
          // 如果没有高亮的，跳转到第一个
          const tabId = parseInt(visibleItems[0].dataset.tabId);
          const tab = allTabs.find(t => t.id === tabId);
          if (tab) {
            chrome.windows.update(tab.windowId, { focused: true });
            chrome.tabs.update(tabId, { active: true });
          }
        }
      } else if (e.key === 'Escape') {
        // ESC 清除搜索并显示所有标签
        e.preventDefault();
        searchInput.value = '';
        filterTabs('');
        if (clearBtn) clearBtn.style.display = 'none';
        searchInput.blur();
        document.querySelectorAll('.tab-item').forEach(item => {
          item.classList.remove('search-highlight');
        });
      }
    });
  }

  // 防抖，避免频繁触发
  let loadTabsTimeout;
  function debouncedLoadTabs() {
    clearTimeout(loadTabsTimeout);
    loadTabsTimeout = setTimeout(loadTabs, 100);
  }
  
  chrome.tabs.onCreated.addListener(debouncedLoadTabs);
  chrome.tabs.onRemoved.addListener(debouncedLoadTabs);
  chrome.tabs.onUpdated.addListener(debouncedLoadTabs);
}

function filterTabs(query) {
  const tabItems = document.querySelectorAll('.tab-item');
  const tabGroups = document.querySelectorAll('.tab-group');
  
  // 清除之前的高亮
  tabItems.forEach(item => item.classList.remove('search-highlight'));
  
  if (!query) {
    tabItems.forEach(item => item.style.display = '');
    tabGroups.forEach(group => group.style.display = '');
    return;
  }
  
  let firstMatch = null;
  
  tabItems.forEach(item => {
    const title = item.querySelector('.tab-item-title')?.textContent.toLowerCase() || '';
    const tabId = parseInt(item.dataset.tabId);
    const tab = allTabs.find(t => t.id === tabId);
    const url = tab?.url?.toLowerCase() || '';
    const domain = tab ? getDomainFromUrl(tab.url).toLowerCase() : '';
    
    // 搜索 title、URL 或域名
    if (title.includes(query) || url.includes(query) || domain.includes(query)) {
      item.style.display = '';
      if (!firstMatch) firstMatch = item;
    } else {
      item.style.display = 'none';
    }
  });
  
  // 自动高亮第一个匹配项
  if (firstMatch) {
    firstMatch.classList.add('search-highlight');
    firstMatch.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  
  // 隐藏没有匹配标签的组
  tabGroups.forEach(group => {
    const visibleItems = group.querySelectorAll('.tab-item:not([style*="none"])');
    if (visibleItems.length === 0) {
      group.style.display = 'none';
    } else {
      group.style.display = '';
    }
  });
}

async function loadTabs() {
  // 保存滚动位置
  const container = document.getElementById('tabsContainer');
  const scrollTop = container ? container.scrollTop : 0;
  
  try {
    allTabs = await chrome.tabs.query({});
    allWindows = await chrome.windows.getAll({ populate: false });
    
    document.getElementById('tabsCount').textContent = allTabs.length;
    document.getElementById('windowsCount').textContent = `${allWindows.length} 窗口`;
    
    checkDuplicates();
    renderTabGroups();
    
    // 恢复滚动位置（需在渲染完成后）
    requestAnimationFrame(() => {
      const c = document.getElementById('tabsContainer');
      if (c) c.scrollTop = scrollTop;
    });
  } catch (e) {
    renderTabsEmpty();
  }
}

// 检查完全重复的URL（包括查询参数）
function checkDuplicates() {
  const urlMap = new Map();
  const duplicates = [];
  const duplicateInfo = new Map(); // 存储重复信息用于高亮
  const currentNewTab = allTabs.find(t => t.active && isOurNewTabPage(t.url));
  
  // 计数 newtab 页面
  let newtabCount = 0;
  const newtabTabs = [];
  
  allTabs.forEach(tab => {
    if (!tab.url) return;
    
    // 检查是否是我们的 newtab 页面（不是其他扩展或 web app）
    if (isOurNewTabPage(tab.url)) {
      newtabCount++;
      newtabTabs.push(tab);
      return;
    }
    
    // 跳过当前激活的标签页
    if (tab.id === currentNewTab?.id) return;
    
    // 完全URL匹配（包括查询参数）- 对于搜索页面，不同查询参数不算重复
    try {
      const url = new URL(tab.url);
      let key;
      if (url.search && (url.hostname.includes('google') || url.hostname.includes('baidu') || url.hostname.includes('bing'))) {
        key = `${url.hostname}${url.pathname}`;
      } else {
        // 普通页面：比较完整URL
        key = tab.url;
      }
      
      if (urlMap.has(key)) {
        const existing = urlMap.get(key);
        if (tab.id > existing.id) {
          duplicates.push(existing);
          duplicateInfo.set(existing.id, true);
          urlMap.set(key, tab);
        } else {
          duplicates.push(tab);
          duplicateInfo.set(tab.id, true);
        }
      } else {
        urlMap.set(key, tab);
      }
    } catch {}
  });
  
  // 处理 newtab 页面：超过1个就自动关闭之前的，只保留最新激活的那个
  // 安全措施：只用 isOurNewTabPage 确认过的标签，绝不关闭其他页面
  if (newtabCount >= 2) {
    // 按ID降序排列（最新的在前）
    newtabTabs.sort((a, b) => b.id - a.id);
    
    const toKeep = new Set();
    // 优先保留当前激活的 newtab
    const currentActive = newtabTabs.find(t => t.active);
    if (currentActive) {
      toKeep.add(currentActive.id);
    } else {
      // 没有激活的，保留最新的
      toKeep.add(newtabTabs[0].id);
    }
    
    // 只关闭 newtab 页面，再次确认类型安全
    const tabsToClose = newtabTabs
      .filter(t => !toKeep.has(t.id) && isOurNewTabPage(t.url))
      .map(t => t.id);
    
    if (tabsToClose.length > 0) {
      // 异步关闭旧的 newtab（不阻塞 UI）
      chrome.tabs.remove(tabsToClose).catch(() => {});
    }
    
    // 记录已经自动关闭了
    window.autoClosedNewtabs = tabsToClose.length;
  } else {
    window.autoClosedNewtabs = 0;
  }
  
  // 存储重复信息供渲染使用
  window.duplicateTabIds = duplicateInfo;
  
  const warning = document.getElementById('duplicateWarning');
  if (duplicates.length > 0 && window.autoClosedNewtabs === 0) {
    warning.style.display = 'flex';
    warning.querySelector('span').textContent = `⚠️ 检测到 ${duplicates.length} 个重复标签页`;
    warning.dataset.duplicates = JSON.stringify(duplicates.map(t => t.id));
  } else if (duplicates.length > 0 && window.autoClosedNewtabs > 0) {
    // 检查是否有其他非 newtab 的重复
    const otherDuplicates = duplicates.filter((t, i) => {
      return !window.duplicateTabIds?.has(t.id) || false;
    });
    // 自动关闭了 newtab，不显示警告条（已经默默处理了）
    warning.style.display = 'none';
  } else {
    warning.style.display = 'none';
  }
}

async function closeDuplicateTabs() {
  const warning = document.getElementById('duplicateWarning');
  const duplicateIds = JSON.parse(warning.dataset.duplicates || '[]');
  
  if (duplicateIds.length > 0) {
    await chrome.tabs.remove(duplicateIds);
    loadTabs();
  }
}

function renderTabGroups() {
  const container = document.getElementById('tabsContainer');
  container.innerHTML = '';
  
  const groups = groupTabsByDomain(allTabs);
  
  if (groups.size === 0) {
    container.innerHTML = '<div class="tabs-empty">暂无标签页</div>';
    return;
  }
  
  // 创建两列容器
  const leftCol = document.createElement('div');
  const rightCol = document.createElement('div');
  leftCol.style.cssText = 'width: calc(50% - 5px); display: flex; flex-direction: column; gap: 10px;';
  rightCol.style.cssText = 'width: calc(50% - 5px); display: flex; flex-direction: column; gap: 10px;';
  
  container.appendChild(leftCol);
  container.appendChild(rightCol);
  
  // 预先创建所有 group 元素（hidden），计算高度后按瀑布流分配
  const groupElements = [];
  
  groups.forEach((group, domain) => {
    const groupEl = document.createElement('div');
    groupEl.className = 'tab-group';
    
    const hasActive = group.tabs.some(t => t.active);
    
    // 检查该组是否有重复标签
    const hasDuplicates = group.tabs.some(t => window.duplicateTabIds?.has(t.id));
    
    groupEl.innerHTML = `
      <div class="tab-group-header ${hasDuplicates ? 'has-duplicates' : ''} ${group.isPinned ? 'is-pinned' : ''}">
        <img class="tab-group-favicon" src="${group.favicon}" alt="">
        <span class="tab-group-domain">${domain}</span>
        <span class="tab-group-count">${group.tabs.length}</span>
        
        ${hasDuplicates ? `<button class="tab-group-close-dup" title="关闭重复标签">🗑️ 重复</button>` : ''}
        <button class="tab-group-pin" title="${group.isPinned ? '取消置顶' : '置顶域名'}">${group.isPinned ? '★' : '☆'}</button>
        <button class="tab-group-close">✕</button>
      </div>
      <div class="tab-group-list">
        ${group.tabs.map(tab => `
          <div class="tab-item ${tab.active ? 'active' : ''} ${window.duplicateTabIds?.has(tab.id) ? 'is-duplicate' : ''}" data-tab-id="${tab.id}" title="${tab.title}">
            <img class="tab-item-favicon" src="${tab.favIconUrl || group.favicon}" alt="">
            <span class="tab-item-title">${escapeHtml(tab.title || '无标题')}</span>
            ${window.duplicateTabIds?.has(tab.id) ? '<span class="dup-badge">重复</span>' : ''}
            <button class="tab-item-close" data-tab-id="${tab.id}">✕</button>
          </div>
        `).join('')}
      </div>
    `;
    
    // 先把元素放入临时容器，稍后计算高度
    groupEl.style.visibility = 'hidden';
    groupEl.style.position = 'fixed';
    groupEl.style.left = '-9999px';
    groupEl.style.top = '0';
    groupEl.style.width = 'calc(50vw - 60px)'; // 与列宽一致
    document.body.appendChild(groupEl);
    
    groupElements.push({ el: groupEl, group, domain });
    
    // 置顶/取消置顶
    groupEl.querySelector('.tab-group-pin').addEventListener('click', async (e) => {
      e.stopPropagation();
      const pinnedDomains = settings.pinnedDomains || [];
      const domainIndex = pinnedDomains.indexOf(domain);
      
      if (domainIndex > -1) {
        // 取消置顶
        pinnedDomains.splice(domainIndex, 1);
      } else {
        // 置顶
        pinnedDomains.push(domain);
      }
      
      settings.pinnedDomains = pinnedDomains;
      await saveSettings();
      loadTabs(); // 重新加载以应用排序
    });
    
    // 关闭整组（跳过 newtab 页面）
    groupEl.querySelector('.tab-group-close').addEventListener('click', async (e) => {
      e.stopPropagation();
      if (confirm(`关闭 ${domain} 的 ${group.tabs.length} 个标签？`)) {
        const toClose = group.tabs.filter(t => !isOurNewTabPage(t.url)).map(t => t.id);
        if (toClose.length > 0) await chrome.tabs.remove(toClose);
        loadTabs();
      }
    });
    
    // 关闭重复标签
    const closeDupBtn = groupEl.querySelector('.tab-group-close-dup');
    if (closeDupBtn) {
      closeDupBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const dupIds = group.tabs.filter(t => window.duplicateTabIds?.has(t.id)).map(t => t.id);
        if (dupIds.length > 0) {
          await chrome.tabs.remove(dupIds);
          loadTabs();
        }
      });
    }
    
    groupEl.querySelectorAll('.tab-item').forEach(item => {
      item.addEventListener('click', async () => {
        const tabId = parseInt(item.dataset.tabId);
        const tab = allTabs.find(t => t.id === tabId);
        if (tab) {
          await chrome.windows.update(tab.windowId, { focused: true });
          await chrome.tabs.update(tabId, { active: true });
        }
      });
    });
    
    groupEl.querySelectorAll('.tab-item-close').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await chrome.tabs.remove(parseInt(btn.dataset.tabId));
        loadTabs();
      });
    });
  });
  
  // 真正的瀑布流：计算每个 group 实际高度，放到较矮的列
  requestAnimationFrame(() => {
    // 从临时位置取回所有 group 元素
    groupElements.forEach(({ el }) => {
      document.body.removeChild(el);
      el.style.position = '';
      el.style.left = '';
      el.style.top = '';
      el.style.visibility = '';
      el.style.width = '';
    });
    
    // 按置顶 + 标签数量排序
    const pinnedDomains = settings.pinnedDomains || [];
    groupElements.sort((a, b) => {
      const aPinned = pinnedDomains.includes(a.domain);
      const bPinned = pinnedDomains.includes(b.domain);
      if (aPinned && !bPinned) return -1;
      if (!aPinned && bPinned) return 1;
      return b.group.tabs.length - a.group.tabs.length;
    });
    
    // 先清空两列，准备瀑布流分配
    const addToColumn = (el, col) => {
      col.appendChild(el);
    };
    
    // 再次临时显示所有元素以获取真实高度
    // 先添加到各自列，display:none 不可见但可测量
    leftCol.innerHTML = '';
    rightCol.innerHTML = '';
    
    // 预计算高度：先全部加入 leftCol，获取每个高度
    const heights = [];
    groupElements.forEach(({ el }) => {
      leftCol.appendChild(el);
    });
    
    // 记录每个元素高度
    groupElements.forEach(({ el, group, domain }) => {
      heights.push({
        height: el.offsetHeight,
        el,
        group,
        domain
      });
    });
    
    // 清空 leftCol，按瀑布流分配
    leftCol.innerHTML = '';
    rightCol.innerHTML = '';
    
    let leftHeight = 0;
    let rightHeight = 0;
    
    heights.forEach(item => {
      if (leftHeight <= rightHeight) {
        leftCol.appendChild(item.el);
        leftHeight += item.height + 10; // gap
      } else {
        rightCol.appendChild(item.el);
        rightHeight += item.height + 10; // gap
      }
    });
  });
}

function groupTabsByDomain(tabs) {
  const groups = new Map();
  const pinnedDomains = settings.pinnedDomains || [];
  
  tabs.forEach(tab => {
    if (!tab.url) return;
    // 只跳过我们的 newtab 页面，保留其他 chrome:// 和 chrome-extension:// 以支持 web app
    if (isOurNewTabPage(tab.url)) return;
    
    try {
      const url = new URL(tab.url);
      const domain = url.hostname.replace(/^www\./, '');
      
      if (!groups.has(domain)) {
        groups.set(domain, {
          domain: domain,
          favicon: tab.favIconUrl || `https://www.google.com/s2/favicons?domain=${domain}&sz=64`,
          tabs: [],
          isPinned: pinnedDomains.includes(domain)
        });
      }
      
      groups.get(domain).tabs.push(tab);
    } catch {}
  });
  
  // 排序：置顶的在前，然后按标签数量排序
  return new Map([...groups.entries()].sort((a, b) => {
    // 置顶域名优先
    if (a[1].isPinned && !b[1].isPinned) return -1;
    if (!a[1].isPinned && b[1].isPinned) return 1;
    // 然后按标签数量排序
    return b[1].tabs.length - a[1].tabs.length;
  }));
}

function renderTabsEmpty() {
  document.getElementById('tabsContainer').innerHTML = '<div class="tabs-empty">暂无标签页</div>';
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// ===== 设置面板 =====
function initSettings() {
  document.getElementById('settingsBtn').addEventListener('click', openSettings);
  document.getElementById('closeSettings').addEventListener('click', closeSettings);
  document.querySelector('.settings-backdrop').addEventListener('click', closeSettings);
  
  document.getElementById('saveSettings').addEventListener('click', async () => {
    await saveSettingsFromUI();
    closeSettings();
  });
  
  document.getElementById('resetSettings').addEventListener('click', async () => {
    if (confirm('重置所有设置？')) {
      settings = { ...DEFAULT_SETTINGS };
      await saveSettings();
      loadSettingsToUI();
      renderShortcuts();
      applySettings();
      loadWallpapers();
    }
  });
  
  document.getElementById('closeModal').addEventListener('click', closeAddModal);
  document.getElementById('cancelAddShortcut').addEventListener('click', closeAddModal);
  document.querySelector('.modal-backdrop').addEventListener('click', closeAddModal);
  
  document.getElementById('confirmAddShortcut').addEventListener('click', async () => {
    const name = document.getElementById('shortcutName').value.trim();
    let url = document.getElementById('shortcutUrl').value.trim();
    const key = document.getElementById('shortcutKey').value.toLowerCase();
    const index = parseInt(document.getElementById('addShortcutModal').dataset.editIndex);
    
    if (!name || !url) {
      alert('请填写名称和网址');
      return;
    }
    
    if (!url.startsWith('http')) url = 'https://' + url;
    
    settings.shortcuts[index] = { name, url, key };
    await saveSettings();
    renderShortcuts();
    renderShortcutsManage();
    closeAddModal();
  });
  
  document.getElementById('shortcutKey').addEventListener('keydown', (e) => {
    e.preventDefault();
    if (e.key.length === 1 && e.key.match(/[a-z]/i)) {
      e.target.value = e.key.toLowerCase();
    }
  });
  
  // 分辨率选项
  document.querySelectorAll('.res-option').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.res-option').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      settings.bgResolution = btn.dataset.res;
      loadWallpapers();
    });
  });
  
  // 分类选项
  // 图库来源选择
  // 时钟颜色选项
  document.querySelectorAll('#clockColorOptions .color-option').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#clockColorOptions .color-option').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      settings.clockColor = btn.dataset.color;
      applySettings();
    });
  });
  
  // 收藏夹颜色选项
  document.querySelectorAll('#shortcutColorOptions .color-option').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#shortcutColorOptions .color-option').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      settings.shortcutColor = btn.dataset.color;
      applySettings();
    });
  });
  
  // 字体大小选择
  const fontSizeSelect = document.getElementById('fontSizeSelect');
  if (fontSizeSelect) {
    fontSizeSelect.addEventListener('change', (e) => {
      settings.fontSize = parseInt(e.target.value);
      applySettings();
    });
  }
  
  // Tab 每窗口数量选择
  const tabsPerWindowSelect = document.getElementById('tabsPerWindowSelect');
  if (tabsPerWindowSelect) {
    tabsPerWindowSelect.addEventListener('change', (e) => {
      settings.tabsPerWindow = parseInt(e.target.value);
    });
  }
  
  // Tab管理器宽度滑块
  const tabsWidthSlider = document.getElementById('tabsWidthSlider');
  if (tabsWidthSlider) {
    tabsWidthSlider.addEventListener('input', (e) => {
      const val = e.target.value;
      settings.tabsWidthPct = parseInt(val);
      document.documentElement.style.setProperty('--tabs-width-pct', val + '%');
      const label = document.getElementById('tabsWidthLabel');
      if (label) label.textContent = val + '%';
    });
  }
  
  // Tab管理器高度滑块
  const tabsHeightSlider = document.getElementById('tabsHeightSlider');
  if (tabsHeightSlider) {
    tabsHeightSlider.addEventListener('input', (e) => {
      const val = e.target.value;
      settings.tabsHeightPx = parseInt(val);
      document.documentElement.style.setProperty('--tabs-height-px', val + 'px');
      const label = document.getElementById('tabsHeightLabel');
      if (label) label.textContent = val + 'px';
    });
  }
  
  // 刷新壁纸按钮（清除缓存强制刷新）
  document.getElementById('refreshWallpapers').addEventListener('click', () => {
    currentWallpapers = [];
    loadWallpapers();
  });
  
  document.querySelectorAll('.bg-option').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.bg-option').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });
  
  // 收藏夹每行个数滑块
  const scColSlider = document.getElementById('shortcutColumnsSlider');
  if (scColSlider) {
    scColSlider.addEventListener('input', (e) => {
      const val = e.target.value;
      settings.shortcutColumns = parseInt(val);
      document.getElementById('shortcutColumnsLabel').textContent = val;
      document.documentElement.style.setProperty('--shortcut-columns', val);
      renderShortcuts();
    });
  }
  
  // 收藏夹行数滑块
  const scRowSlider = document.getElementById('shortcutRowsSlider');
  if (scRowSlider) {
    scRowSlider.addEventListener('input', (e) => {
      const val = e.target.value;
      settings.shortcutRows = parseInt(val);
      document.getElementById('shortcutRowsLabel').textContent = val;
      renderShortcuts();
    });
  }
}

function openSettings() {
  document.getElementById('settingsPanel').classList.add('show');
  loadSettingsToUI();
}

function closeSettings() {
  document.getElementById('settingsPanel').classList.remove('show');
}

function openAddModal(index) {
  const modal = document.getElementById('addShortcutModal');
  const shortcut = settings.shortcuts[index] || { name: '', url: '', key: '' };
  
  modal.classList.add('show');
  modal.dataset.editIndex = index;
  
  // 填充数据（编辑模式）
  document.getElementById('shortcutName').value = shortcut.name || '';
  document.getElementById('shortcutUrl').value = shortcut.url || '';
  document.getElementById('shortcutKey').value = shortcut.key || '';
  
  // 更新标题
  const title = shortcut.url ? '编辑快捷方式' : '添加快捷方式';
  modal.querySelector('.modal-header h3').textContent = title;
  
  document.getElementById('shortcutName').focus();
}

// 编辑快捷方式（主页点击）
function openEditModal(index) {
  openAddModal(index);
}

function closeAddModal() {
  document.getElementById('addShortcutModal').classList.remove('show');
  document.getElementById('shortcutName').value = '';
  document.getElementById('shortcutUrl').value = '';
  document.getElementById('shortcutKey').value = '';
}

function loadSettingsToUI() {
  document.getElementById('defaultSearchEngine').value = settings.searchEngine;
  document.getElementById('bgDarkness').value = settings.bgDarkness;
  document.getElementById('weatherCityInput').value = settings.weatherCity;
  document.getElementById('autoLocation').checked = settings.autoLocation;
  document.getElementById('themeSelect').value = settings.theme;
  document.getElementById('clockFormat').value = settings.clockFormat;
  document.getElementById('showSeconds').checked = settings.showSeconds;
  document.getElementById('tabsBgOpacity').value = settings.tabsBgOpacity;
  
  // Tab管理器尺寸
  const tw = document.getElementById('tabsWidthSlider');
  if (tw) tw.value = settings.tabsWidthPct || 80;
  const th = document.getElementById('tabsHeightSlider');
  if (th) th.value = settings.tabsHeightPx || 400;
  document.documentElement.style.setProperty('--tabs-width-pct', (settings.tabsWidthPct||80)+'%');
  document.documentElement.style.setProperty('--tabs-height-px', (settings.tabsHeightPx||400)+'px');
  
  // 收藏夹设置
  const scColSlider = document.getElementById('shortcutColumnsSlider');
  if (scColSlider) scColSlider.value = settings.shortcutColumns || 8;
  const scRowSlider = document.getElementById('shortcutRowsSlider');
  if (scRowSlider) scRowSlider.value = settings.shortcutRows || 2;
  const scColLabel = document.getElementById('shortcutColumnsLabel');
  if (scColLabel) scColLabel.textContent = settings.shortcutColumns || 8;
  const scRowLabel = document.getElementById('shortcutRowsLabel');
  if (scRowLabel) scRowLabel.textContent = settings.shortcutRows || 2;
  document.documentElement.style.setProperty('--shortcut-columns', settings.shortcutColumns || 8);
  
  const weatherSource = document.getElementById('weatherSource');
  if (weatherSource) weatherSource.value = settings.weatherSource;
  
  document.querySelectorAll('.res-option').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.res === settings.bgResolution);
  });
  
  document.querySelectorAll('#clockColorOptions .color-option').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.color === settings.clockColor);
  });
  
  document.querySelectorAll('#shortcutColorOptions .color-option').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.color === settings.shortcutColor);
  });
  
  document.querySelectorAll('.bg-option').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.bg === settings.tabsBgStyle);
  });
  
  // 字体大小
  const fontSizeSelect = document.getElementById('fontSizeSelect');
  if (fontSizeSelect) fontSizeSelect.value = settings.fontSize || 15;
  
  // Tab 每窗口数量
  const tabsPerWindowSelect = document.getElementById('tabsPerWindowSelect');
  if (tabsPerWindowSelect) tabsPerWindowSelect.value = settings.tabsPerWindow || 15;
  
  renderWallpapers();
  renderFavorites();
  renderShortcutsManage();
}

async function saveSettingsFromUI() {
  settings.searchEngine = document.getElementById('defaultSearchEngine').value;
  settings.bgDarkness = parseInt(document.getElementById('bgDarkness').value);
  settings.weatherCity = document.getElementById('weatherCityInput').value;
  settings.autoLocation = document.getElementById('autoLocation').checked;
  settings.theme = document.getElementById('themeSelect').value;
  settings.clockFormat = document.getElementById('clockFormat').value;
  settings.showSeconds = document.getElementById('showSeconds').checked;
  settings.tabsBgOpacity = parseInt(document.getElementById('tabsBgOpacity').value);
  
  const weatherSource = document.getElementById('weatherSource');
  if (weatherSource) settings.weatherSource = weatherSource.value;
  
  const activeBg = document.querySelector('.bg-option.active');
  if (activeBg) settings.tabsBgStyle = activeBg.dataset.bg;
  
  const fontSizeSelect = document.getElementById('fontSizeSelect');
  if (fontSizeSelect) settings.fontSize = parseInt(fontSizeSelect.value);
  
  // Tab 每窗口数量
  const tabsPerWindowSelect = document.getElementById('tabsPerWindowSelect');
  if (tabsPerWindowSelect) settings.tabsPerWindow = parseInt(tabsPerWindowSelect.value);
  
  currentSearchEngine = settings.searchEngine;
  await saveSettings();
  applySettings();
  updateWeather();
}

// 渲染壁纸
function renderWallpapers() {
  const container = document.getElementById('wallpaperGrid');
  if (!container) return;
  container.innerHTML = '';
  
  if (currentWallpapers.length === 0) {
    container.innerHTML = '<div style="grid-column:span 4;color:var(--text-tertiary);font-size:0.85rem;padding:40px 0;text-align:center;">暂无可用图片，请点刷新重试</div>';
    return;
  }
  
  currentWallpapers.forEach((wp, index) => {
    const div = document.createElement('div');
    div.className = 'wallpaper-item';
    // 用 background-image 加载，失败时换纯色
    div.dataset.url = wp.url;
    const img = new Image();
    img.onload = () => {
      div.style.backgroundImage = `url(${wp.url})`;
    };
    img.onerror = () => {
      // 加载失败，用纯色占位
      const colors = ['#2c3e50','#34495e','#1a1a2e','#16213e','#0f3460','#533483','#e94560','#3d5a80'];
      div.style.background = colors[index % colors.length];
      div.title = '图片加载失败';
    };
    img.src = wp.url;
    
    if (wp.url === settings.bgUrl) div.classList.add('active');
    
    div.addEventListener('click', () => {
      settings.bgUrl = wp.url;
      document.querySelectorAll('.wallpaper-item').forEach(el => el.classList.remove('active'));
      div.classList.add('active');
      applySettings();
    });
    
    div.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (!settings.favoriteWallpapers.includes(wp.url)) {
        settings.favoriteWallpapers.push(wp.url);
        saveSettings();
        renderFavorites();
      }
    });
    
    container.appendChild(div);
  });
}

function renderFavorites() {
  const container = document.getElementById('favoritesGrid');
  container.innerHTML = '';
  
  if (settings.favoriteWallpapers.length === 0) {
    container.innerHTML = '<div style="grid-column:span 4;color:var(--text-tertiary);font-size:0.8rem;padding:10px;">右键点击图片收藏</div>';
    return;
  }
  
  settings.favoriteWallpapers.forEach((url, index) => {
    const div = document.createElement('div');
    div.className = 'favorite-item';
    const img = new Image();
    img.onload = () => { div.style.backgroundImage = `url(${url})`; };
    img.onerror = () => { div.style.background = '#2c3e50'; div.title = '图片加载失败'; };
    img.src = url;
    if (url === settings.bgUrl) div.classList.add('active');
    
    div.addEventListener('click', () => {
      settings.bgUrl = url;
      applySettings();
    });
    
    div.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      settings.favoriteWallpapers.splice(index, 1);
      saveSettings();
      renderFavorites();
    });
    
    container.appendChild(div);
  });
}

function renderShortcutsManage() {
  const container = document.getElementById('shortcutsManage');
  container.innerHTML = '';
  
  // 获取所有有 URL 的快捷方式及其真实索引
  const shortcutsWithIndex = settings.shortcuts
    .map((s, idx) => ({ ...s, realIndex: idx }))
    .filter(s => s.url);
  
  shortcutsWithIndex.forEach((shortcut, displayIndex) => {
    const domain = getDomainFromUrl(shortcut.url);
    
    // 淡雅底色数组（备用）
    const bgColors = [
      '#8B9DC3', '#A8B5A0', '#B8A9C9', '#C9B8A8',
      '#A0B5B8', '#B8A8A8', '#A8A8B8', '#B5A0A0',
    ];
    const colorIndex = shortcut.realIndex % bgColors.length;
    const bgColor = bgColors[colorIndex];
    
    const item = document.createElement('div');
    item.className = 'manage-item';
    item.dataset.index = shortcut.realIndex;
    item.draggable = true;
    
    // 创建图标容器
    const iconContainer = document.createElement('div');
    iconContainer.style.cssText = 'width:24px;height:24px;border-radius:6px;overflow:hidden;position:relative;';
    
    // 先创建首字母（作为 fallback）
    const fallbackDiv = document.createElement('div');
    fallbackDiv.style.cssText = `position:absolute;inset:0;background:${bgColor};color:white;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:0.9rem;text-shadow:0 1px 2px rgba(0,0,0,0.3);`;
    fallbackDiv.textContent = shortcut.name.charAt(0).toUpperCase();
    
    // 尝试加载 favicon
    const img = document.createElement('img');
    img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:none;';
    img.src = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
    img.alt = '';
    
    img.addEventListener('load', () => {
      if (img.naturalWidth > 16) {
        img.style.display = 'block';
        fallbackDiv.style.display = 'none';
      }
    });
    
    img.addEventListener('error', () => {
      // 保持显示首字母
    });
    
    iconContainer.appendChild(fallbackDiv);
    iconContainer.appendChild(img);
    
    item.innerHTML = `
      <span class="drag-handle">⋮⋮</span>
      <div class="info">
        <div class="name">${shortcut.name}</div>
        <div class="url">${domain}${shortcut.key ? ' · 快捷键: ' + shortcut.key : ''}</div>
      </div>
      <button class="edit-btn" data-index="${shortcut.realIndex}" title="编辑">✏️</button>
      <button class="delete" data-index="${shortcut.realIndex}" title="删除">🗑️</button>
    `;
    item.insertBefore(iconContainer, item.firstChild.nextSibling);
    
    // 编辑按钮
    item.querySelector('.edit-btn').addEventListener('click', () => {
      openEditModal(shortcut.realIndex);
    });
    
    // 删除按钮
    item.querySelector('.delete').addEventListener('click', async () => {
      settings.shortcuts[shortcut.realIndex] = { name: '', url: '', key: '' };
      await saveSettings();
      renderShortcuts();
      renderShortcutsManage();
    });
    
    // 点击整行编辑
    item.addEventListener('click', (e) => {
      if (!e.target.closest('button')) {
        openEditModal(shortcut.realIndex);
      }
    });
    
    // 拖拽排序
    item.addEventListener('dragstart', (e) => {
      item.style.opacity = '0.5';
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', shortcut.realIndex);
    });
    
    item.addEventListener('dragend', () => {
      item.style.opacity = '';
      container.querySelectorAll('.manage-item').forEach(i => {
        i.style.borderTop = '';
        i.style.borderBottom = '';
      });
    });
    
    item.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    });
    
    item.addEventListener('dragenter', (e) => {
      e.preventDefault();
      const rect = item.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (e.clientY < midY) {
        item.style.borderTop = '2px solid var(--accent)';
        item.style.borderBottom = '';
      } else {
        item.style.borderTop = '';
        item.style.borderBottom = '2px solid var(--accent)';
      }
    });
    
    item.addEventListener('dragleave', () => {
      item.style.borderTop = '';
      item.style.borderBottom = '';
    });
    
    item.addEventListener('drop', async (e) => {
      e.preventDefault();
      const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
      const toIndex = shortcut.realIndex;
      
      if (fromIndex !== toIndex) {
        // 移动元素
        const rect = item.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        const insertBefore = e.clientY < midY;
        
        // 重新排序
        const itemToMove = settings.shortcuts[fromIndex];
        settings.shortcuts.splice(fromIndex, 1);
        
        const newIndex = insertBefore && toIndex > fromIndex ? toIndex - 1 : 
                         !insertBefore && toIndex < fromIndex ? toIndex + 1 : toIndex;
        settings.shortcuts.splice(newIndex, 0, itemToMove);
        
        await saveSettings();
        renderShortcuts();
        renderShortcutsManage();
      }
    });
    
    container.appendChild(item);
  });
}

// ===== 键盘快捷键 =====
function initKeyboard() {
  document.addEventListener('keydown', (e) => {
    // Shift+L 聚焦到标签搜索框
    if (e.shiftKey && e.key === 'L') {
      e.preventDefault();
      const searchInput = document.getElementById('tabsSearch');
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
      return;
    }
    
    if (e.target.tagName === 'INPUT') return;
    
    const key = e.key.toLowerCase();
    
    if (key >= '1' && key <= '9') {
      const index = parseInt(key) - 1;
      const shortcut = settings.shortcuts[index];
      if (shortcut?.url) window.location.href = shortcut.url;
      return;
    }
    
    if (key >= 'a' && key <= 'z') {
      const shortcut = settings.shortcuts.find(s => s.key === key);
      if (shortcut) window.location.href = shortcut.url;
    }
  });
  
  let hintTimeout;
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Alt') {
      document.body.classList.add('show-keys');
      clearTimeout(hintTimeout);
      hintTimeout = setTimeout(() => {
        document.body.classList.remove('show-keys');
      }, 2000);
    }
  });
  
  document.addEventListener('keyup', (e) => {
    if (e.key === 'Alt') {
      document.body.classList.remove('show-keys');
    }
  });
}

// ===== 主题 =====
function initTheme() {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
}

function applyTheme() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (settings.theme === 'dark' || (settings.theme === 'auto' && prefersDark)) {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', 'light');
  }
}