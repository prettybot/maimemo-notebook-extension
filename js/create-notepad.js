// 取消按钮 - 关闭标签页
document.getElementById('cancelBtn').addEventListener('click', () => {
  window.close();
});

// 创建云词本
document.getElementById('createBtn').addEventListener('click', async () => {
  const title = document.getElementById('notepadTitle').value.trim();
  const brief = document.getElementById('notepadBrief').value.trim();
  const tagsInput = document.getElementById('notepadTags').value.trim();

  if (!title) {
    showMessage('请输入云词本名称', 'error');
    return;
  }

  // 处理标签
  let tags;
  if (tagsInput) {
    tags = tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag);
    // 如果过滤后为空数组，设置为['']
    if (tags.length === 0) {
      tags = [''];
    }
  } else {
    // 默认使用空字符串数组，符合墨墨API要求
    tags = [''];
  }

  const config = await chrome.storage.local.get('maimemoApiKey');
  
  if (!config.maimemoApiKey) {
    showMessage('请先配置墨墨API Key', 'error');
    setTimeout(() => {
      chrome.runtime.openOptionsPage();
    }, 1500);
    return;
  }

  const createBtn = document.getElementById('createBtn');
  createBtn.disabled = true;
  createBtn.textContent = '⏳ 创建中...';

  try {
    // 使用封装的API创建云词本
    // 不需要传content，API会自动使用当前日期
    const notepad = await MaimemoAPI.createNotepad({
      title: title,
      brief: brief || '通过chrome插件创建',
      tags: tags
    });

    // 保存选择的云词本ID
    await chrome.storage.local.set({ 
      selectedNotepadId: notepad.id 
    });

    // 通知background
    chrome.runtime.sendMessage({ 
      action: 'notepadSelected', 
      notepadId: notepad.id 
    });

    showMessage('✅ 云词本创建成功！即将关闭...', 'success');

    // 1.5秒后关闭页面
    setTimeout(() => {
      window.close();
    }, 1500);

  } catch (error) {
    showMessage('❌ 创建失败：' + error.message, 'error');
    createBtn.disabled = false;
    createBtn.textContent = '✨ 创建云词本';
  }
});

// 回车键创建
document.getElementById('notepadTitle').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    document.getElementById('createBtn').click();
  }
});

document.getElementById('notepadBrief').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    document.getElementById('createBtn').click();
  }
});

document.getElementById('notepadTags').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    document.getElementById('createBtn').click();
  }
});

// 显示消息
function showMessage(text, type) {
  const messageDiv = document.getElementById('message');
  messageDiv.textContent = text;
  messageDiv.className = `message ${type} show`;

  if (type === 'error') {
    setTimeout(() => {
      messageDiv.classList.remove('show');
    }, 3000);
  }
}
