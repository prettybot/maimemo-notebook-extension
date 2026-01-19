let currentTab = 'notepad';
let notepads = [];
let selectedNotepadId = null;

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', async () => {
  await checkConfig();
  await loadSelectedNotepad();
  setupEventListeners();
  // 默认加载云词本列表
  loadNotepads();
});

// 监听storage变化，当创建新云词本后自动刷新
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.selectedNotepadId) {
    loadSelectedNotepad().then(() => {
      if (currentTab === 'notepad') {
        loadNotepads();
      }
    });
  }
});

// 检查配置
async function checkConfig() {
  const config = await chrome.storage.local.get(['maimemoApiKey', 'deepseekApiKey']);
  
  if (!config.maimemoApiKey || !config.deepseekApiKey) {
    document.getElementById('config-notice').style.display = 'block';
    return false;
  }
  
  document.getElementById('config-notice').style.display = 'none';
  return true;
}

// 设置所有事件监听器
function setupEventListeners() {
  // 设置按钮
  document.getElementById('settingsBtn').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // 标签页切换
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });

  // 云词本页面
  document.getElementById('refreshBtn').addEventListener('click', loadNotepads);
  document.getElementById('createNotepadBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: 'pages/create-notepad.html' });
  });

  // 单词列表页面
  document.getElementById('refreshWordsBtn').addEventListener('click', loadWords);
}

// 切换标签页
function switchTab(tabName) {
  currentTab = tabName;
  
  // 更新标签样式
  document.querySelectorAll('.tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.tab === tabName);
  });

  // 更新内容显示
  document.querySelectorAll('.tab-content').forEach(content => {
    content.classList.toggle('active', content.id === `${tabName}-tab`);
  });

  // 加载对应内容
  if (tabName === 'notepad') {
    loadNotepads();
  } else if (tabName === 'words') {
    loadWords();
  }
}

// 加载选择的云词本
async function loadSelectedNotepad() {
  const result = await chrome.storage.local.get('selectedNotepadId');
  selectedNotepadId = result.selectedNotepadId || null;
}

// 加载云词本列表
async function loadNotepads() {
  const config = await chrome.storage.local.get('maimemoApiKey');
  
  if (!config.maimemoApiKey) {
    document.getElementById('notepadList').innerHTML = 
      '<div class="empty">请先配置墨墨API Key</div>';
    return;
  }

  document.getElementById('notepadList').innerHTML = 
    '<div class="loading">加载中...</div>';

  try {
    // 使用封装的API获取所有云词本
    notepads = await MaimemoAPI.getAllNotepads();
    renderNotepads();
  } catch (error) {
    showMessage('notepad-message', '加载失败：' + error.message, 'error');
    document.getElementById('notepadList').innerHTML = 
      '<div class="empty">加载失败，请重试</div>';
  }
}

// 渲染云词本列表
function renderNotepads() {
  const container = document.getElementById('notepadList');
  
  if (notepads.length === 0) {
    container.innerHTML = '<div class="empty">暂无云词本，请创建一个</div>';
    return;
  }

  container.innerHTML = notepads.map(notepad => `
    <div class="notepad-item ${notepad.id === selectedNotepadId ? 'selected' : ''}" 
         data-id="${notepad.id}">
      <div class="notepad-title">${escapeHtml(notepad.title)}</div>
      <div class="notepad-brief">${escapeHtml(notepad.brief || '暂无简介')}</div>
      <div class="notepad-meta">
        ${notepad.tags && notepad.tags.length > 0 ? '🏷️ ' + notepad.tags.join(', ') : ''}
        ${notepad.tags && notepad.tags.length > 0 ? ' | ' : ''}
        创建于 ${new Date(notepad.created_time).toLocaleDateString()}
      </div>
    </div>
  `).join('');

  // 添加点击事件
  container.querySelectorAll('.notepad-item').forEach(item => {
    item.addEventListener('click', () => selectNotepad(item.dataset.id));
  });
}

// 选择云词本
async function selectNotepad(notepadId) {
  selectedNotepadId = notepadId;
  
  // 保存到storage
  await chrome.storage.local.set({ selectedNotepadId: notepadId });
  
  // 更新UI
  renderNotepads();
  
  showMessage('notepad-message', '✅ 云词本已选择', 'success');
  
  // 通知background
  chrome.runtime.sendMessage({ action: 'notepadSelected', notepadId });
}


// 加载单词列表
async function loadWords() {
  if (!selectedNotepadId) {
    document.getElementById('wordList').innerHTML = 
      '<div class="empty">请先选择一个云词本</div>';
    return;
  }

  const config = await chrome.storage.local.get('maimemoApiKey');
  
  if (!config.maimemoApiKey) {
    showMessage('words-message', '请先配置墨墨API Key', 'error');
    return;
  }

  document.getElementById('wordList').innerHTML = 
    '<div class="loading">加载中...</div>';

  try {
    // 使用封装的API获取云词本内容
    const notepad = await MaimemoAPI.getNotepad(selectedNotepadId);
    const content = notepad.content || '';
    
    renderWords(content);
  } catch (error) {
    showMessage('words-message', '加载失败：' + error.message, 'error');
    document.getElementById('wordList').innerHTML = 
      '<div class="empty">加载失败，请重试</div>';
  }
}

// 渲染单词列表
function renderWords(content) {
  const container = document.getElementById('wordList');
  
  if (!content.trim()) {
    container.innerHTML = '<div class="empty">该云词本暂无单词</div>';
    document.getElementById('wordCount').style.display = 'none';
    return;
  }

  // 按日期分组
  const groups = parseWordsContent(content);
  
  if (groups.length === 0) {
    container.innerHTML = '<div class="empty">该云词本暂无单词</div>';
    document.getElementById('wordCount').style.display = 'none';
    return;
  }

  // 计算总单词数
  const totalWords = groups.reduce((sum, group) => sum + group.words.length, 0);
  
  // 显示单词数量
  document.getElementById('wordCount').textContent = `共 ${totalWords} 个单词`;
  document.getElementById('wordCount').style.display = 'block';

  // 渲染分组
  container.innerHTML = groups.map(group => `
    <div class="word-group">
      <div class="word-group-date">${group.date} (${group.words.length}个)</div>
      <div class="word-items">
        ${group.words.map(word => `<div class="word-item">${escapeHtml(word)}</div>`).join('')}
      </div>
    </div>
  `).join('');
}

// 解析云词本内容
function parseWordsContent(content) {
  const groups = [];
  const lines = content.split('\n');
  let currentGroup = null;

  for (const line of lines) {
    const trimmed = line.trim();
    
    if (!trimmed) {
      continue;
    }

    // 日期标题行
    if (trimmed.startsWith('#')) {
      const date = trimmed.substring(1).trim();
      currentGroup = { date, words: [] };
      groups.push(currentGroup);
    } else if (currentGroup) {
      // 单词行
      currentGroup.words.push(trimmed);
    }
  }

  return groups;
}

// 显示消息
function showMessage(elementId, text, type) {
  const messageDiv = document.getElementById(elementId);
  messageDiv.textContent = text;
  messageDiv.className = `message ${type} show`;

  setTimeout(() => {
    messageDiv.classList.remove('show');
  }, 3000);
}

// HTML转义
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
