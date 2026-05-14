/**
 * 国际化支持
 */

const I18N = {
  zh: {
    // 通用
    appName: 'MyHomepage',
    
    // 天气
    weather: '天气',
    weatherSource: '天气数据源',
    weatherCity: '天气城市',
    autoLocation: '自动定位',
    
    // 搜索
    searchPlaceholder: '搜索或输入网址...',
    
    // 收藏夹
    shortcuts: '收藏夹',
    addShortcut: '添加',
    shortcutName: '网站名称',
    shortcutUrl: '网址',
    shortcutKey: '快捷键 (可选)',
    
    // Tab 管理
    tabs: '标签页',
    tabsCount: '个标签',
    windowsCount: '个窗口',
    searchTabs: '搜索标签...',
    closeDuplicates: '关闭重复',
    duplicateWarning: '检测到 {count} 个重复标签页',
    
    // 设置
    settings: '设置',
    save: '保存',
    reset: '重置',
    
    // 背景
    bgResolution: '背景分辨率',
    bgCategory: '图片分类',
    bgDarkness: '背景暗度',
    refreshWallpapers: '刷新图片库',
    
    // 分类
    nature: '自然',
    architecture: '建筑',
    tech: '科技',
    abstract: '抽象',
    space: '太空',
    art: '艺术',
    
    // 颜色
    clockColor: '时间日期颜色',
    shortcutColor: '收藏夹文字颜色',
    
    // Tab 背景
    tabsBg: 'Tab 管理器背景',
    bgNone: '无',
    bgLight: '浅色',
    bgDark: '深色',
    bgOpacity: '背景透明度',
    
    // 外观
    theme: '外观',
    themeAuto: '自动',
    themeLight: '浅色',
    themeDark: '深色',
    clockFormat: '时钟格式',
    format24: '24小时制',
    format12: '12小时制',
    showSeconds: '显示秒数',
    
    // 搜索引擎
    searchEngine: '搜索引擎',
    
    // 键盘提示
    keyboardHint: '按 {1}-{9} 快速打开收藏夹 · 按 Alt 显示快捷键提示 · 点击收藏夹编辑快捷键',
    
    // 弹窗
    addShortcutTitle: '添加快捷方式',
    cancel: '取消',
    confirm: '添加',
    
    // 提示
    addedSuccess: '添加成功！',
    shortcutsFull: '收藏夹已满（最多16个）',
    keyExists: '快捷键 "{key}" 已被使用',
  },
  
  en: {
    // General
    appName: 'MyHomepage',
    
    // Weather
    weather: 'Weather',
    weatherSource: 'Weather Source',
    weatherCity: 'Weather City',
    autoLocation: 'Auto Location',
    
    // Search
    searchPlaceholder: 'Search or enter URL...',
    
    // Shortcuts
    shortcuts: 'Shortcuts',
    addShortcut: 'Add',
    shortcutName: 'Website Name',
    shortcutUrl: 'URL',
    shortcutKey: 'Hotkey (Optional)',
    
    // Tab Management
    tabs: 'Tabs',
    tabsCount: 'tabs',
    windowsCount: 'windows',
    searchTabs: 'Search tabs...',
    closeDuplicates: 'Close Duplicates',
    duplicateWarning: 'Found {count} duplicate tabs',
    
    // Settings
    settings: 'Settings',
    save: 'Save',
    reset: 'Reset',
    
    // Background
    bgResolution: 'Background Resolution',
    bgCategory: 'Image Category',
    bgDarkness: 'Background Darkness',
    refreshWallpapers: 'Refresh Wallpapers',
    
    // Categories
    nature: 'Nature',
    architecture: 'Architecture',
    tech: 'Technology',
    abstract: 'Abstract',
    space: 'Space',
    art: 'Art',
    
    // Colors
    clockColor: 'Clock & Date Color',
    shortcutColor: 'Shortcut Text Color',
    
    // Tab Background
    tabsBg: 'Tab Manager Background',
    bgNone: 'None',
    bgLight: 'Light',
    bgDark: 'Dark',
    bgOpacity: 'Background Opacity',
    
    // Appearance
    theme: 'Theme',
    themeAuto: 'Auto',
    themeLight: 'Light',
    themeDark: 'Dark',
    clockFormat: 'Clock Format',
    format24: '24-hour',
    format12: '12-hour',
    showSeconds: 'Show Seconds',
    
    // Search Engine
    searchEngine: 'Search Engine',
    
    // Keyboard Hint
    keyboardHint: 'Press {1}-{9} to open shortcuts · Press Alt to show hotkeys · Click shortcut to edit hotkey',
    
    // Modal
    addShortcutTitle: 'Add Shortcut',
    cancel: 'Cancel',
    confirm: 'Add',
    
    // Messages
    addedSuccess: 'Added successfully!',
    shortcutsFull: 'Shortcuts full (max 16)',
    keyExists: 'Hotkey "{key}" is already used',
  }
};

let currentLang = 'zh';

function initI18n() {
  // 从设置加载语言（由主脚本调用时传入）
  applyI18n();
}

function setLanguage(lang) {
  if (I18N[lang]) {
    currentLang = lang;
    applyI18n();
    // 更新页面文本
    updatePageText();
  }
}

function updatePageText() {
  // 更新底部提示
  const hint = document.querySelector('.footer .hint');
  if (hint) {
    hint.innerHTML = t('keyboardHint').replace('{1}', '<kbd>1</kbd>').replace('{9}', '<kbd>9</kbd>');
  }
  
  // 更新搜索框占位符
  const searchInput = document.getElementById('searchInput');
  if (searchInput) searchInput.placeholder = t('searchPlaceholder');
  
  // 更新标签搜索占位符
  const tabsSearch = document.getElementById('tabsSearch');
  if (tabsSearch) tabsSearch.placeholder = t('searchTabs');
  
  // 更新设置按钮文本
  const settingsBtn = document.getElementById('settingsBtn');
  if (settingsBtn) settingsBtn.textContent = t('settings');
}

function t(key, params = {}) {
  const text = I18N[currentLang]?.[key] || I18N['zh'][key] || key;
  
  // 替换参数
  return text.replace(/\{(\w+)\}/g, (match, param) => {
    return params[param] !== undefined ? params[param] : match;
  });
}

function applyI18n() {
  // 更新所有带有 data-i18n 属性的元素
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    if (key) {
      const text = t(key);
      if (el.tagName === 'INPUT' && el.placeholder) {
        el.placeholder = text;
      } else {
        el.textContent = text;
      }
    }
  });
}

// 导出
window.I18N = I18N;
window.t = t;
window.setLanguage = setLanguage;
window.initI18n = initI18n;
