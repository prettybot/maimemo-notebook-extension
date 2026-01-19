/**
 * 墨墨背单词 API 封装
 */

const MaimemoAPI = {
  baseURL: 'https://open.maimemo.com/open/api/v1',

  /**
   * 获取API Key
   */
  async getApiKey() {
    const result = await chrome.storage.local.get('maimemoApiKey');
    if (!result.maimemoApiKey) {
      throw new Error('请先配置墨墨API Key');
    }
    return result.maimemoApiKey;
  },

  /**
   * 发起请求的通用方法
   */
  async request(endpoint, options = {}) {
    const apiKey = await this.getApiKey();
    
    const defaultOptions = {
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    };

    const mergedOptions = {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers
      }
    };

    const response = await fetch(`${this.baseURL}${endpoint}`, mergedOptions);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const errorMsg = errorData.errors?.[0]?.msg || errorData.message || '请求失败';
      throw new Error(errorMsg);
    }

    const data = await response.json();

    // 检查API返回是否成功
    if (data.success === false) {
      const errorMsg = data.errors?.[0]?.msg || '请求失败';
      throw new Error(errorMsg);
    }

    return data;
  },

  /**
   * 获取云词本列表
   * @param {number} limit - 每页数量
   * @param {number} offset - 偏移量
   */
  async getNotepads(limit = 10, offset = 0) {
    const data = await this.request(`/notepads?limit=${limit}&offset=${offset}`);
    return data.data.notepads || [];
  },

  /**
   * 获取所有云词本（自动分页）
   */
  async getAllNotepads() {
    const allNotepads = [];
    let offset = 0;
    const limit = 10;
    let hasMore = true;

    while (hasMore) {
      const notepads = await this.getNotepads(limit, offset);
      
      if (notepads.length > 0) {
        allNotepads.push(...notepads);
        offset += limit;
        hasMore = notepads.length === limit;
      } else {
        hasMore = false;
      }
    }

    return allNotepads;
  },

  /**
   * 获取云词本详情
   * @param {string} notepadId - 云词本ID
   */
  async getNotepad(notepadId) {
    const data = await this.request(`/notepads/${notepadId}`);
    return data.data.notepad;
  },

  /**
   * 创建云词本
   * @param {Object} notepad - 云词本信息
   * @param {string} notepad.title - 标题
   * @param {string} notepad.brief - 简介
   * @param {string} notepad.content - 内容（可选，默认使用当前日期）
   * @param {Array<string>} notepad.tags - 标签
   * @param {string} notepad.status - 状态 (PUBLISHED/DRAFT)
   */
  async createNotepad({ title, brief = '', content, tags = [''], status = 'PUBLISHED' }) {
    // 如果没有提供content，使用当前日期作为默认内容
    // content不能为空字符串，必须至少包含一个日期标题
    if (!content || content === '') {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      content = `# ${today}\n`;
    }
    
    // 如果tags为空数组，设置为['']
    const finalTags = tags.length === 0 ? [''] : tags;
    
    const data = await this.request('/notepads', {
      method: 'POST',
      body: JSON.stringify({
        notepad: {
          status,
          content,
          title,
          brief,
          tags: finalTags
        }
      })
    });
    return data.data.notepad;
  },

  /**
   * 更新云词本
   * @param {string} notepadId - 云词本ID
   * @param {Object} notepad - 云词本信息
   */
  async updateNotepad(notepadId, notepad) {
    const data = await this.request(`/notepads/${notepadId}`, {
      method: 'POST',
      body: JSON.stringify({
        notepad: {
          status: notepad.status,
          content: notepad.content,
          title: notepad.title,
          brief: notepad.brief,
          tags: notepad.tags
        }
      })
    });
    return data.data.notepad;
  },

  /**
   * 查询单词是否在词库中
   * @param {string} word - 单词
   */
  async checkVocabulary(word) {
    try {
      const data = await this.request(`/vocabulary?spelling=${encodeURIComponent(word)}`);
      // API返回格式：{ data: { voc: { id, spelling } } }
      return !!data.data?.voc?.id;
    } catch (error) {
      // 404表示单词不存在
      if (error.message.includes('404') || error.message.includes('not found')) {
        return false;
      }
      throw error;
    }
  },

  /**
   * 测试API连接
   */
  async testConnection() {
    try {
      await this.request('/vocabulary?spelling=test');
      return true;
    } catch (error) {
      throw new Error('墨墨API连接失败: ' + error.message);
    }
  }
};

// 导出API对象
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MaimemoAPI;
}
