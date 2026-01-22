# 墨墨单词助手

一个Chrome扩展，可以快速将网页中的英文单词添加到墨墨背单词云词本中。

## ✨ 功能特性

- 🔍 **智能归一化** - 使用DeepSeek AI自动将单词变形还原为词典基本形式
- 📚 **云词本管理** - 选择或创建云词本，按日期自动分组管理单词
- ✅ **词库验证** - 自动检查单词是否在墨墨词库中
- 🔄 **去重处理** - 避免重复添加相同单词
- 💡 **右键快捷** - 选中单词右键即可快速添加

## 📦 安装方法

1. 克隆或下载本项目
2. 打开Chrome浏览器，访问 `chrome://extensions/`
3. 开启右上角的"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择项目文件夹

## ⚙️ 配置

### 首次使用

1. 点击扩展图标，点击右上角"⚙️ 设置"按钮
2. 或右键点击扩展图标 → "选项"
3. 填写以下API Key：
   - **墨墨背单词 API Key** - 从[墨墨开放平台](https://open.maimemo.com)获取
   - **DeepSeek API Key** - 从[DeepSeek平台](https://platform.deepseek.com)获取
4. 点击"测试连接"验证配置
5. 点击"保存设置"

### 选择云词本

1. 点击扩展图标进入主界面
2. 在"📚 云词本"标签页：
   - 从列表中选择已有云词本，或
   - 点击"➕ 新建"创建新云词本
3. 选中的云词本会有 ✓ 标记

## 🚀 使用方法

1. 在任意网页上选中英文单词或短语
2. 右键选择"添加到墨墨云词本"
3. 等待处理完成（归一化 → 验证 → 添加）
4. 收到通知提示添加结果

## 📝 查看单词

1. 点击扩展图标
2. 切换到"📝 单词列表"标签页
3. 查看按日期分组的所有单词
4. 点击"🔄 刷新"更新列表

## 📁 项目结构

```
/
├── manifest.json          # 扩展配置文件
├── package.json          # 项目配置
├── README.md            # 说明文档
├── 需求.md              # 需求文档
├── icons/               # 图标资源
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
├── pages/               # HTML页面
│   ├── popup.html       # 主界面
│   ├── options.html     # 设置页面
│   └── create-notepad.html  # 创建云词本页面
└── js/                  # JavaScript代码
    ├── api/            # API封装
    │   ├── maimemo-api.js    # 墨墨API
    │   └── deepseek-api.js   # DeepSeek API
    ├── background.js    # 后台服务
    ├── popup.js        # 主界面逻辑
    ├── options.js      # 设置页逻辑
    └── create-notepad.js  # 创建云词本逻辑
```

## 🔧 技术栈

- Chrome Extension Manifest V3
- Vanilla JavaScript
- [墨墨背单词开放API](https://open.maimemo.com)
- [DeepSeek AI API](https://platform.deepseek.com)

## 📖 API封装

项目对API进行了完整封装，便于维护和扩展：

### MaimemoAPI

```javascript
// 获取所有云词本
const notepads = await MaimemoAPI.getAllNotepads();

// 创建云词本
const notepad = await MaimemoAPI.createNotepad({
  title: '我的云词本',
  brief: '描述',
  tags: ['标签']
});

// 检查单词
const exists = await MaimemoAPI.checkVocabulary('apple');
```

### DeepSeekAPI

```javascript
// 归一化单词
const normalized = await DeepSeekAPI.normalizeWord('running');
// 返回: "run"
```

## ⚠️ 注意事项

1. 需要稳定的网络连接访问API
2. DeepSeek API会产生少量费用
3. 单词会按日期（YYYY-MM-DD）自动分组
4. 不在墨墨词库的单词会提示但不会添加
5. 重复单词会自动去重

## 📄 License

MIT

## 🤝 贡献

欢迎提交Issue和Pull Request！
