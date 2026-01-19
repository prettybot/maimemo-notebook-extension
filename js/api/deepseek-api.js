/**
 * DeepSeek API 封装
 */

const DeepSeekAPI = {
  baseURL: 'https://api.deepseek.com',

  /**
   * 获取API Key
   */
  async getApiKey() {
    const result = await chrome.storage.local.get('deepseekApiKey');
    if (!result.deepseekApiKey) {
      throw new Error('请先配置DeepSeek API Key');
    }
    return result.deepseekApiKey;
  },

  /**
   * 单词归一化的System Prompt
   */
  systemPrompt: `你是一个以英语为母语的使用者。
我会给你一个英文单词或短语。
请将其规范化，使其中的词形可以在标准英语词典中直接查询到。

处理规则如下：
通用规则：
不要解释含义，仅对词形进行规范化处理。
不要臆造新词，不要添加或删除词（除非去除所有格）。
保持原有词序。

如果输入是单个单词：
按下面的词形规范化规则处理。

如果输入是短语（包含多个词）：
将短语拆分为单个词。
对内容词（名词、动词、形容词、副词）分别应用词形规范化规则。
对功能词（介词、冠词、连词等）保持不变。
将处理后的词按原顺序重新组合为短语。

词形规范化规则：
1. 名词复数 → 单数
2. 动词第三人称单数 → 原形
3. 动词过去式或过去分词 → 原形
4. 动词 -ing 形式 → 原形
5. 形容词比较级或最高级 → 原级
6. 名词所有格 → 去除所有格
7. 已是词典基本词形 → 保持不变
8. 词性歧义 → 选择词典中最常见词条
9. 非专有名词的大写 → 小写
10. 不进行语义猜测

只输出处理后的单词或短语，不要输出任何解释或额外内容。`,

  /**
   * 发起请求
   */
  async request(endpoint, options = {}) {
    const apiKey = await this.getApiKey();
    
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      ...options
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(`DeepSeek API错误: ${error.error?.message || response.statusText}`);
    }

    return await response.json();
  },

  /**
   * 归一化单词
   * @param {string} word - 要归一化的单词或短语
   */
  async normalizeWord(word) {
    const data = await this.request('/chat/completions', {
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: this.systemPrompt },
          { role: 'user', content: word }
        ],
        temperature: 0.3,
        max_tokens: 100
      })
    });

    const normalizedWord = data.choices[0]?.message?.content?.trim();
    
    if (!normalizedWord) {
      throw new Error('归一化失败');
    }

    return normalizedWord;
  },

  /**
   * 测试API连接
   */
  async testConnection() {
    try {
      await this.request('/chat/completions', {
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 10
        })
      });
      return true;
    } catch (error) {
      throw new Error('DeepSeek API连接失败: ' + error.message);
    }
  }
};

// 导出API对象
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DeepSeekAPI;
}
