// Popup 脚本
let currentTab = null;

// 加载设置
async function loadSettings() {
  try {
    const result = await chrome.storage.sync.get('myHomepageSettings');
    return result.myHomepageSettings || { shortcuts: [] };
  } catch (e) {
    return { shortcuts: [] };
  }
}

// 保存设置
async function saveSettings(settings) {
  try {
    await chrome.storage.sync.set({ myHomepageSettings: settings });
  } catch (e) {
    console.error('保存失败:', e);
  }
}

// 获取当前标签页
async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

// 显示状态
function showStatus(message, isSuccess) {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = 'status ' + (isSuccess ? 'success' : 'error');
  setTimeout(() => {
    status.className = 'status';
  }, 2000);
}

// 初始化
document.addEventListener('DOMContentLoaded', async () => {
  currentTab = await getCurrentTab();
  
  // 添加当前页面按钮
  document.getElementById('addCurrentPage').addEventListener('click', async () => {
    const preview = document.getElementById('shortcutPreview');
    const nameInput = document.getElementById('shortcutName');
    const urlInput = document.getElementById('shortcutUrl');
    
    if (!preview.classList.contains('show')) {
      // 显示预览
      preview.classList.add('show');
      nameInput.value = currentTab.title || '';
      urlInput.value = currentTab.url || '';
      nameInput.focus();
    }
  });
  
  // 确认添加
  document.getElementById('confirmAdd').addEventListener('click', async () => {
    const name = document.getElementById('shortcutName').value.trim();
    const url = document.getElementById('shortcutUrl').value.trim();
    const key = document.getElementById('shortcutKey').value.toLowerCase();
    
    if (!name || !url) {
      showStatus('请填写网站名称', false);
      return;
    }
    
    const settings = await loadSettings();
    
    // 确保有16个位置
    while (settings.shortcuts.length < 16) {
      settings.shortcuts.push({ name: '', url: '', key: '' });
    }
    
    // 找到第一个空位
    const emptyIndex = settings.shortcuts.findIndex(s => !s.url);
    if (emptyIndex === -1) {
      showStatus('收藏夹已满', false);
      return;
    }
    
    // 检查快捷键是否重复
    if (key) {
      const existing = settings.shortcuts.find(s => s.key === key);
      if (existing) {
        showStatus(`快捷键 "${key}" 已被使用`, false);
        return;
      }
    }
    
    // 添加
    settings.shortcuts[emptyIndex] = { name, url, key };
    await saveSettings(settings);
    
    showStatus('添加成功！', true);
    
    // 隐藏预览
    document.getElementById('shortcutPreview').classList.remove('show');
  });
  
  // 快捷键输入
  document.getElementById('shortcutKey').addEventListener('keydown', (e) => {
    e.preventDefault();
    if (e.key.length === 1 && e.key.match(/[a-z]/i)) {
      e.target.value = e.key.toLowerCase();
    }
  });
  
  // 打开设置
  document.getElementById('openSettings').addEventListener('click', () => {
    chrome.tabs.create({ url: 'chrome://newtab' });
  });
});
