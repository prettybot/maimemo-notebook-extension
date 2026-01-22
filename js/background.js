// 导入API封装
importScripts('api/maimemo-api.js', 'api/deepseek-api.js');

// 初始化右键菜单
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'addToMaimemo',
    title: '添加到墨墨云词本',
    contexts: ['selection']
  });
});

// 监听右键菜单点击
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'addToMaimemo') {
    const selectedText = info.selectionText?.trim();
    
    if (!selectedText) {
      showNotification('错误', '请先选择一个单词或短语');
      return;
    }

    try {
      // 检查配置
      const config = await chrome.storage.local.get([
        'maimemoApiKey', 
        'deepseekApiKey',
        'selectedNotepadId'
      ]);
      
      if (!config.maimemoApiKey || !config.deepseekApiKey) {
        showNotification('配置错误', '请先在插件设置中配置API Key');
        return;
      }

      if (!config.selectedNotepadId) {
        showNotification('未选择云词本', '请先在插件中选择或创建一个云词本');
        return;
      }

      showNotification('处理中', `正在处理单词: ${selectedText}`);

      // 1. 使用DeepSeek归一化单词
      const normalizedWord = await DeepSeekAPI.normalizeWord(selectedText);
      console.log('归一化后的单词:', normalizedWord);

      // 2. 检查单词是否在墨墨词库
      const vocExists = await MaimemoAPI.checkVocabulary(normalizedWord);
      
      if (!vocExists) {
        showNotification('单词不存在', `"${normalizedWord}" 不在墨墨词库中`);
        return;
      }

      // 3. 添加单词到选择的云词本
      await addWordToNotepad(config.selectedNotepadId, normalizedWord);
      
      showNotification('添加成功', `"${normalizedWord}" 已添加到云词本`);
    } catch (error) {
      console.error('处理失败:', error);
      showNotification('添加失败', error.message);
    }
  }
});

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'configUpdated') {
    console.log('配置已更新');
  } else if (message.action === 'notepadSelected') {
    console.log('云词本已选择:', message.notepadId);
  }
});

/**
 * 添加单词到云词本
 */
async function addWordToNotepad(notepadId, word) {
  // 1. 获取当前云词本内容
  const notepad = await MaimemoAPI.getNotepad(notepadId);
  let content = notepad.content || '';

  // 2. 解析现有内容，检查单词是否已存在
  const words = parseNotepadContent(content);
  
  if (words.includes(word.toLowerCase())) {
    throw new Error('该单词已存在于云词本中');
  }

  // 3. 添加新单词到今天的日期下
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  content = addWordToContent(content, word, today);

  // 4. 更新云词本
  await MaimemoAPI.updateNotepad(notepadId, {
    status: notepad.status,
    content: content,
    title: notepad.title,
    brief: notepad.brief,
    tags: notepad.tags
  });
}

/**
 * 解析云词本内容，提取所有单词
 */
function parseNotepadContent(content) {
  const words = [];
  const lines = content.split('\n');
  
  for (const line of lines) {
    const trimmed = line.trim();
    // 跳过空行和日期标题行
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    words.push(trimmed.toLowerCase());
  }
  
  return words;
}

/**
 * 添加单词到内容中
 */
function addWordToContent(content, word, date) {
  const lines = content.split('\n');
  const dateHeader = `# ${date}`;
  
  // 查找今天的日期标题
  let dateIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === dateHeader) {
      dateIndex = i;
      break;
    }
  }

  if (dateIndex === -1) {
    // 如果今天的日期不存在，在开头添加
    if (content.trim()) {
      return `${dateHeader}\n${word}\n\n${content}`;
    } else {
      return `${dateHeader}\n${word}\n`;
    }
  } else {
    // 在今天的日期下添加单词
    // 找到下一个日期标题或内容结束的位置
    let insertIndex = dateIndex + 1;
    while (insertIndex < lines.length && !lines[insertIndex].trim().startsWith('#')) {
      insertIndex++;
    }
    
    // 在该位置前插入单词
    lines.splice(insertIndex, 0, word);
    return lines.join('\n');
  }
}

/**
 * 显示通知
 */
function showNotification(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title: title,
    message: message,
    priority: 2
  });
}
