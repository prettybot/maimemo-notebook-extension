// 页面加载时获取保存的配置
document.addEventListener('DOMContentLoaded', async () => {
  const result = await chrome.storage.local.get([
    'maimemoApiKey',
    'deepseekApiKey'
  ]);

  if (result.maimemoApiKey) {
    document.getElementById('maimemoApiKey').value = result.maimemoApiKey;
  }
  if (result.deepseekApiKey) {
    document.getElementById('deepseekApiKey').value = result.deepseekApiKey;
  }
});

// 保存设置
document.getElementById('saveBtn').addEventListener('click', async () => {
  const maimemoApiKey = document.getElementById('maimemoApiKey').value.trim();
  const deepseekApiKey = document.getElementById('deepseekApiKey').value.trim();

  if (!maimemoApiKey || !deepseekApiKey) {
    showMessage('请填写所有必需的API Key', 'error');
    return;
  }

  try {
    await chrome.storage.local.set({
      maimemoApiKey,
      deepseekApiKey
    });

    showMessage('✅ 设置保存成功！', 'success');

    // 通知 background script 重新初始化
    chrome.runtime.sendMessage({ action: 'configUpdated' });
  } catch (error) {
    showMessage('❌ 保存失败：' + error.message, 'error');
  }
});

// 测试连接
document.getElementById('testBtn').addEventListener('click', async () => {
  const maimemoApiKey = document.getElementById('maimemoApiKey').value.trim();
  const deepseekApiKey = document.getElementById('deepseekApiKey').value.trim();

  if (!maimemoApiKey || !deepseekApiKey) {
    showMessage('请先填写所有API Key', 'error');
    return;
  }

  const testBtn = document.getElementById('testBtn');
  testBtn.disabled = true;
  testBtn.textContent = '⏳ 测试中...';

  try {
    // 测试墨墨API
    await MaimemoAPI.testConnection();

    // 测试DeepSeek API
    await DeepSeekAPI.testConnection();

    showMessage('✅ 所有API连接测试成功！', 'success');
  } catch (error) {
    showMessage('❌ 测试失败：' + error.message, 'error');
  } finally {
    testBtn.disabled = false;
    testBtn.textContent = '🔍 测试连接';
  }
});

// 显示消息
function showMessage(text, type) {
  const messageDiv = document.getElementById('message');
  messageDiv.textContent = text;
  messageDiv.className = `message ${type} show`;

  setTimeout(() => {
    messageDiv.classList.remove('show');
  }, 3000);
}
