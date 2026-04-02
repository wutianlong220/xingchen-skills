# AI 内容创作和发布流水线 - 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**目标:** 构建一个端到端的 AI 内容创作和发布系统，用户只需提供主题关键词，系统自动完成从资讯搜集到草稿箱发布的全流程

**架构:** 渐进式模块化改造 - 基于现有 auto-illustration-skill 代码库，添加新的数据采集、文章生成、微信集成模块，复用现有的配图生成模块

**技术栈:** Exa API, Tavily API, 智谱AI GLM-4, APIMart API, 微信公众号 API, Node.js (ES Modules)

---

## 📋 分阶段概览

### 阶段 1：内容生成（3-4天）
**目标:** 输入关键词 → 输出文章 + 配图

- Task 1: 环境配置和依赖安装
- Task 2: 数据采集模块（Exa + Tavily）
- Task 3: 文章生成模块（GLM-4）
- Task 4: 配图提示词生成模块
- Task 5: 配图生成模块（复用现有代码）
- Task 6: 阶段1集成测试

### 阶段 2：微信发布（3-4天）
**目标:** 文章 + 配图 → 发布到草稿箱

- Task 7: 微信认证模块（access_token 管理）
- Task 8: 图片上传模块
- Task 9: Markdown 转 HTML 模块
- Task 10: 草稿发布模块
- Task 11: 阶段2集成测试

### 阶段 3：端到端测试（1天）
**目标:** 完整流程验证

- Task 12: 端到端测试（多关键词）
- Task 13: 文档更新和清理

---

## 📁 项目文件结构

### 现有文件（保留）
```
scripts/
├── apimart-client.mjs         # ✅ 保留：配图生成核心
├── generate-prompt.mjs        # ✅ 保留：提示词生成（需调整）
```

### 现有文件（删除）
```
scripts/
├── analyze-article.mjs        # ❌ 删除
├── cooldown-manager.mjs       # ❌ 删除
├── user-interaction.mjs       # ❌ 删除
├── file-watcher.mjs          # ❌ 删除
├── call-api.mjs              # ❌ 删除（已集成到 apimart-client）
├── check-task.mjs            # ❌ 删除（测试文件）
├── quick-test.mjs            # ❌ 删除（测试文件）
├── test-api.mjs              # ❌ 删除（测试文件）
└── poll-test.mjs             # ❌ 删除（测试文件）
```

### 新增文件
```
scripts/
├── data-collection.mjs        # 🆕 数据采集（Exa + Tavily）
├── article-writer.mjs         # 🆕 文章生成（GLM-4）
├── wechat-integration.mjs     # 🆕 微信集成
├── markdown-converter.mjs     # 🆕 格式转换

.env.example                  # 🆕 环境变量模板
access_token_cache.json       # 🆕 微信 token 缓存
temp/                         # 🆕 临时文件目录
```

### 修改文件
```
scripts/
├── index.mjs                  # 🔧 完全重写：主编排器

package.json                   # 🔧 更新依赖
SKILL.md                       # 🔧 更新触发条件
```

---

## 阶段 1：内容生成

### Task 1: 环境配置和依赖安装

**目标:** 配置环境变量，安装必要的依赖包

**Files:**
- Create: `.env.example`
- Modify: `package.json`
- Update: `.gitignore`

- [ ] **Step 1: 创建 .env.example 模板文件**

```bash
cat > .env.example << 'EOF'
# Exa API (搜索英文科技资讯)
EXA_API_KEY=your_exa_api_key_here

# Tavily API (搜索中文资讯)
TAVILY_API_KEY=your_tavily_api_key_here

# 智谱AI GLM-4 (文章生成)
GLM_API_KEY=your_glm_api_key_here
GLM_API_BASE=https://open.bigmodel.cn/api/paas/v4

# APIMart API (配图生成)
APIMART_API_KEY=your_apimart_api_key_here

# 微信公众号 (上传素材、发布草稿)
WECHAT_APPID=your_wechat_appid_here
WECHAT_SECRET=your_wechat_secret_here

# 可选配置
IMAGE_SIZE=1:1
IMAGE_QUALITY=hd
MAX_RETRIES=1
EOF
```

- [ ] **Step 2: 创建实际的 .env 文件**

```bash
cp .env.example .env
# 编辑 .env 文件，填入实际的 API 密钥
```

**需要填入的密钥：**
- `EXA_API_KEY`: `ad2865c5-eb68-4995-9ab7-556a42b751c2`
- `TAVILY_API_KEY`: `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`
- `GLM_API_KEY`: `7cb3266bbdef4c67919a216311a3492c.dAd4X7aqEjmYG8xK`
- `GLM_API_BASE`: `https://open.bigmodel.cn/api/paas/v4`
- `APIMART_API_KEY`: (从现有 .env 获取)
- `WECHAT_APPID`: `wxae7dd3f82a7b0976`
- `WECHAT_SECRET`: `c760e4b855cfd767ced4d1362ddb16db`

- [ ] **Step 3: 更新 package.json，添加新依赖**

```json
{
  "name": "auto-illustration-skill",
  "version": "2.0.0",
  "description": "AI 内容创作和发布流水线",
  "main": "index.js",
  "type": "module",
  "scripts": {
    "start": "node scripts/index.mjs",
    "test": "node scripts/index.mjs --test"
  },
  "dependencies": {
    "chokidar": "^5.0.0",
    "dotenv": "^17.3.1",
    "openai": "^6.33.0",
    "formdata-node": "^6.0.3"
  }
}
```

**注意:**
- 将 `"type": "commonjs"` 改为 `"type": "module"`
- 添加 `formdata-node` 依赖（用于微信图片上传）

- [ ] **Step 4: 更新 .gitignore**

```bash
cat > .gitignore << 'EOF'
node_modules/
.env
*.log
.DS_Store
cooldown-state.json
access_token_cache.json
temp/
temp/*
EOF
```

- [ ] **Step 5: 安装依赖**

```bash
npm install
```

预期输出: 成功安装所有依赖包

- [ ] **Step 6: 验证配置**

```bash
node -e "import('dotenv').then(({config}) => { config(); console.log('✅ dotenv loaded'); })"
```

预期输出: `✅ dotenv loaded`

- [ ] **Step 7: 提交配置**

```bash
git add .env.example .gitignore package.json package-lock.json
git commit -m "chore: 配置环境变量和项目依赖"
```

---

### Task 2: 数据采集模块（Exa + Tavily）

**目标:** 实现数据采集功能，使用 Exa 和 Tavily API 搜索最近24小时的资讯

**Files:**
- Create: `scripts/data-collection.mjs`

- [ ] **Step 1: 创建 data-collection.mjs 文件骨架**

```javascript
/**
 * 数据采集模块
 * 集成 Exa 和 Tavily API，搜索最近24小时的资讯
 */

import { config } from 'dotenv';

// 加载环境变量
const envPath = new URL('../.env', import.meta.url);
config({ path: envPath });

/**
 * Exa API 客户端
 */
export class ExaClient {
  constructor() {
    this.apiKey = process.env.EXA_API_KEY;
    this.baseURL = 'https://api.exa.ai/search';
  }

  /**
   * 搜索英文科技资讯（70%）
   * @param {string} keyword - 搜索关键词
   * @returns {Promise<Array>} 搜索结果
   */
  async search(keyword) {
    // 实现待续
  }
}

/**
 * Tavily API 客户端
 */
export class TavilyClient {
  constructor() {
    this.apiKey = process.env.TAVILY_API_KEY;
    this.baseURL = 'https://api.tavily.com/search';
  }

  /**
   * 搜索中文资讯和社交媒体（30%）
   * @param {string} keyword - 搜索关键词
   * @returns {Promise<Array>} 搜索结果
   */
  async search(keyword) {
    // 实现待续
  }
}

/**
 * 数据聚合器
 */
export class NewsAggregator {
  /**
   * 聚合和去重搜索结果
   * @param {Array} exaResults - Exa 搜索结果
   * @param {Array} tavilyResults - Tavily 搜索结果
   * @returns {Array} 聚合后的结果
   */
  aggregate(exaResults, tavilyResults) {
    // 实现待续
  }
}

export default { ExaClient, TavilyClient, NewsAggregator };
```

- [ ] **Step 2: 实现 ExaClient.search 方法**

```javascript
async search(keyword) {
  const url = `${this.baseURL}`;
  const payload = {
    query: keyword,
    type: 'auto',
    numResults: 10,
    contents: {
      text: {
        maxCharacters: 5000
      }
    },
    useAutoprompt: true,
    category: 'news',
    startPublishedDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  };

  console.log(`[Exa] 搜索: ${keyword}`);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'x-api-key': this.apiKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Exa API 错误: ${response.status}`);
  }

  const data = await response.json();

  const results = data.results.map(item => ({
    title: item.title,
    url: item.url,
    publishedDate: item.publishedDate,
    summary: item.text ? item.text.slice(0, 500) : item.snippet,
    source: 'exa'
  }));

  console.log(`[Exa] 找到 ${results.length} 条结果`);

  return results;
}
```

- [ ] **Step 3: 实现 TavilyClient.search 方法**

```javascript
async search(keyword) {
  const url = `${this.baseURL}`;
  const payload = {
    api_key: this.apiKey,
    query: keyword,
    search_depth: 'basic',
    max_results: 10,
    include_domains: [],
    exclude_domains: [],
    topic: 'news',
    days_from: 1
  };

  console.log(`[Tavily] 搜索: ${keyword}`);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    throw new Error(`Tavily API 错误: ${response.status}`);
  }

  const data = await response.json();

  const results = (data.results || []).map(item => ({
    title: item.title,
    url: item.url,
    publishedDate: item.publishedDate,
    summary: item.content ? item.content.slice(0, 500) : item.answer,
    source: 'tavily'
  }));

  console.log(`[Tavily] 找到 ${results.length} 条结果`);

  return results;
}
```

- [ ] **Step 4: 实现 NewsAggregator.aggregate 方法**

```javascript
aggregate(exaResults, tavilyResults) {
  // 合并结果
  const allResults = [...exaResults, ...tavilyResults];

  // 去重（基于 URL）
  const seenUrls = new Set();
  const uniqueResults = [];

  for (const result of allResults) {
    const normalizedUrl = result.url.trim();
    if (!seenUrls.has(normalizedUrl)) {
      seenUrls.add(normalizedUrl);
      uniqueResults.push(result);
    }
  }

  console.log(`[聚合] 去重后剩余 ${uniqueResults.length} 条结果`);

  return uniqueResults;
}
```

- [ ] **Step 5: 创建测试脚本**

```bash
cat > scripts/test-data-collection.mjs << 'EOF'
import { ExaClient, TavilyClient, NewsAggregator } from './data-collection.mjs';

async function test() {
  const exaClient = new ExaClient();
  const tavilyClient = new TavilyClient();
  const aggregator = new NewsAggregator();

  const keyword = 'Claude 4.6 release';

  try {
    const exaResults = await exaClient.search(keyword);
    const tavilyResults = await tavilyClient.search(keyword);
    const aggregated = aggregator.aggregate(exaResults, tavilyResults);

    console.log('\n=== 聚合结果 ===');
    console.log(`总数: ${aggregated.length}`);
    console.log('前3条:');
    aggregated.slice(0, 3).forEach((item, index) => {
      console.log(`\n${index + 1}. ${item.title}`);
      console.log(`   来源: ${item.source}`);
      console.log(`   日期: ${item.publishedDate}`);
      console.log(`   摘要: ${item.summary.slice(0, 100)}...`);
    });
  } catch (error) {
    console.error('测试失败:', error.message);
  }
}

test();
EOF
```

- [ ] **Step 6: 运行测试**

```bash
node scripts/test-data-collection.mjs
```

预期输出:
```
[Exa] 搜索: Claude 4.6 release
[Exa] 找到 X 条结果
[Tavily] 搜索: Claude 4.6 release
[Tavily] 找到 Y 条结果
[聚合] 去重后剩余 Z 条结果

=== 聚合结果 ===
总数: Z
前3条:
...
```

- [ ] **Step 7: 清理测试文件并提交**

```bash
rm scripts/test-data-collection.mjs
git add scripts/data-collection.mjs
git commit -m "feat: 实现数据采集模块（Exa + Tavily）"
```

---

### Task 3: 文章生成模块（GLM-4）

**目标:** 使用智谱AI GLM-4 模型基于搜索结果生成 1200-1800 字的文章

**Files:**
- Create: `scripts/article-writer.mjs`

- [ ] **Step 1: 创建 article-writer.mjs 文件**

```javascript
/**
 * 文章生成模块
 * 使用智谱AI GLM-4 模型生成文章
 */

import { config } from 'dotenv';

// 加载环境变量
const envPath = new URL('../.env', import.meta.url);
config({ path: envPath });

/**
 * GLM API 客户端
 */
export class GLMClient {
  constructor() {
    this.apiKey = process.env.GLM_API_KEY;
    this.baseURL = process.env.GLM_API_BASE || 'https://open.bigmodel.cn/api/paas/v4';
  }

  /**
   * 生成文章
   * @param {Array} newsData - 搜索结果数据
   * @returns {Promise<Object>} 文章对象
   */
  async generateArticle(newsData) {
    // 实现待续
  }

  /**
   * 构建提示词
   * @param {Array} newsData - 搜索结果
   * @returns {string} 提示词
   */
  buildPrompt(newsData) {
    // 实现待续
  }

  /**
   * 解析文章内容
   * @param {string} content - GLM 返回的内容
   * @returns {Object} 文章对象
   */
  parseArticle(content) {
    // 实现待续
  }
}

export default { GLMClient };
```

- [ ] **Step 2: 实现 buildPrompt 方法**

```javascript
buildPrompt(newsData) {
  const newsSummary = newsData
    .slice(0, 10)
    .map((item, index) => `${index + 1}. ${item.title}\n   ${item.summary}`)
    .join('\n\n');

  return `你是一位专业的科技文章作者，为公众号"星辰记事本"撰写文章。

# 任务
基于以下最新的资讯，撰写一篇 1200-1800 字的深度科技分析文章。

# 资讯素材
${newsSummary}

# 写作要求
1. **字数**: 1200-1800 字
2. **语言**: 中文
3. **风格**: 深度且有洞察的科技前沿分析
4. **结构**:
   - 引言：吸引读者注意，提出核心观点
   - 正文：分析资讯内容，提供洞察和观点
   - 结论：总结全文，展望未来

5. **作者**: 星辰记事本

6. **图片标记**: 在引言和结论之间插入图片标记
   - 引言后插入：![配图1](prompt: "基于以上引言内容，创作一个吸引读者注意力的插画场景，手绘漫画风格，温暖友好")
   - 结论前插入：![配图2](prompt: "基于以上结论内容，创作一个总结性的插画场景，手绘漫画风格，温暖友好")

# 输出格式
请直接输出 Markdown 格式的文章，不要包含其他解释文字。
`;
}
```

- [ ] **Step 3: 实现 generateArticle 方法**

```javascript
async generateArticle(newsData) {
  const prompt = this.buildPrompt(newsData);

  const url = `${this.baseURL}/chat/completions`;

  const payload = {
    model: 'glm-4',
    messages: [
      {
        role: 'user',
        content: prompt
      }
    ],
    temperature: 0.7,
    top_p: 0.9,
    max_tokens: 4000
  };

  console.log('[GLM-4] 开始生成文章...');

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`GLM API 错误: ${error.error?.message || response.status}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;

  console.log('[GLM-4] 文章生成完成');

  return this.parseArticle(content);
}
```

- [ ] **Step 4: 实现 parseArticle 方法**

```javascript
parseArticle(content) {
  // 提取标题
  const titleMatch = content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1] : '未命名文章';

  // 提取摘要（前200字）
  const plainText = content
    .replace(/^#\s+.+$/m, '')
    .replace(/!\[.*\]\(.*\)/g, '')
    .replace(/\*\*/g, '')
    .replace(/\n/g, ' ')
    .trim();
  const summary = plainText.slice(0, 200) + '...';

  return {
    title,
    content: content.trim(),
    summary,
    author: '星辰记事本',
    wordCount: content.length
  };
}
```

- [ ] **Step 5: 创建测试脚本**

```bash
cat > scripts/test-article-writer.mjs << 'EOF'
import { GLMClient } from './article-writer.mjs';

async function test() {
  const client = new GLMClient();

  // 模拟搜索结果
  const mockNews = [
    {
      title: 'Claude 4.6 发布',
      summary: 'Anthropic 发布了最新的 Claude 4.6 模型，性能大幅提升...',
      publishedDate: '2026-04-01'
    },
    {
      title: 'AI 行业动态',
      summary: '人工智能领域近期发生重大变化...',
      publishedDate: '2026-04-01'
    }
  ];

  try {
    const article = await client.generateArticle(mockNews);

    console.log('\n=== 生成的文章 ===');
    console.log(`标题: ${article.title}`);
    console.log(`字数: ${article.wordCount}`);
    console.log(`摘要: ${article.summary}`);
    console.log(`\n内容预览:\n${article.content.slice(0, 500)}...`);
  } catch (error) {
    console.error('测试失败:', error.message);
  }
}

test();
EOF
```

- [ ] **Step 6: 运行测试**

```bash
node scripts/test-article-writer.mjs
```

预期输出:
```
[GLM-4] 开始生成文章...
[GLM-4] 文章生成完成

=== 生成的文章 ===
标题: Claude 4.6 发布...
字数: 15XX
摘要: ...
```

- [ ] **Step 7: 清理测试文件并提交**

```bash
rm scripts/test-article-writer.mjs
git add scripts/article-writer.mjs
git commit -m "feat: 实现文章生成模块（GLM-4）"
```

---

### Task 4: 配图提示词生成模块

**目标:** 基于 AI 生成的文章，提取配图提示词

**Files:**
- Modify: `scripts/generate-prompt.mjs`

- [ ] **Step 1: 读取现有的 generate-prompt.mjs**

```bash
head -100 scripts/generate-prompt.mjs
```

- [ ] **Step 2: 添加新的函数到 generate-prompt.mjs**

**在文件末尾添加以下函数：**

```javascript
/**
 * 从文章中提取配图提示词
 * @param {Object} article - 文章对象
 * @returns {Array<string>} 提示词数组
 */
export function extractImagePrompts(article) {
  const content = article.content;
  const prompts = [];

  // 查找图片标记
  const regex = /!\[.*?\]\(prompt:\s*"([^"]+)"\)/g;
  let match;

  while ((match = regex.exec(content)) !== null) {
    prompts.push(match[1]);
  }

  // 如果没有找到图片标记，基于文章段落生成
  if (prompts.length === 0) {
    const sections = splitArticleIntoSections(content);
    if (sections.length >= 2) {
      prompts.push(generateSinglePrompt(sections[0], '引言'));
      prompts.push(generateSinglePrompt(sections[sections.length - 1], '结论'));
    }
  }

  return prompts;
}

/**
 * 将文章分割为段落
 * @param {string} content - 文章内容
 * @returns {Array<string>} 段落数组
 */
function splitArticleIntoSections(content) {
  const lines = content.split('\n');
  const sections = [];
  let currentSection = [];

  for (const line of lines) {
    if (line.startsWith('# ')) {
      if (currentSection.length > 0) {
        sections.push(currentSection.join('\n'));
      }
      currentSection = [];
    } else if (line.trim() !== '') {
      currentSection.push(line);
    }
  }

  if (currentSection.length > 0) {
    sections.push(currentSection.join('\n'));
  }

  return sections;
}
```

- [ ] **Step 3: 更新导出**

**确保文件末尾导出：**

```javascript
export {
  generateSinglePrompt,
  generatePrompts,
  extractImagePrompts,
  splitArticleIntoSections
};
```

- [ ] **Step 4: 创建测试脚本**

```bash
cat > scripts/test-prompt-extraction.mjs << 'EOF'
import { extractImagePrompts } from './generate-prompt.mjs';

const mockArticle = {
  title: '测试文章',
  content: `# 引言

这是一篇测试文章的引言部分。

![配图1](prompt: "手绘风格的程序员在工作")

# 正文

这是正文内容。

# 结论

这是结论部分。`
};

try {
  const prompts = extractImagePrompts(mockArticle);

  console.log('\n=== 提取的提示词 ===');
  prompts.forEach((prompt, index) => {
    console.log(`\n配图 ${index + 1}:`);
    console.log(prompt.slice(0, 200) + '...');
  });
} catch (error) {
  console.error('测试失败:', error.message);
}
EOF
```

- [ ] **Step 5: 运行测试**

```bash
node scripts/test-prompt-extraction.mjs
```

预期输出:
```
=== 提取的提示词 ===

配图 1:
手绘风格的程序员在工作...
```

- [ ] **Step 6: 清理测试文件并提交**

```bash
rm scripts/test-prompt-extraction.mjs
git add scripts/generate-prompt.mjs
git commit -m "refactor: 调整提示词生成模块，适配 AI 生成的文章"
```

---

### Task 5: 配图生成模块（复用现有代码）

**目标:** 使用现有的 APIMart 客户端生成配图

**Files:**
- Verify: `scripts/apimart-client.mjs`
- Create: `scripts/test-image-generation.mjs`

- [ ] **Step 1: 验证现有的 apimart-client.mjs**

```bash
head -50 scripts/apimart-client.mjs
```

**确认导出的函数存在**：
- `generateAndSaveImages`
- `generateImagesConcurrently`

- [ ] **Step 2: 创建集成测试脚本**

```bash
cat > scripts/test-image-generation.mjs << 'EOF'
import { generateAndSaveImages } from './apimart-client.mjs';
import { resolve } from 'path';

async function test() {
  // 模拟提示词
  const prompts = [
    '手绘漫画风格的程序员在电脑前工作，温暖友好的色调',
    '手绘漫画风格的办公室场景，温馨舒适'
  ];

  const outputDir = resolve('./temp');
  const baseFileName = 'test-article';

  try {
    console.log('开始生成配图...');

    const result = await generateAndSaveImages(
      prompts,
      outputDir,
      baseFileName,
      {
        size: '1:1',
        resolution: '1K',
        onProgress: (progress) => {
          console.log(`进度: ${progress.current}/${progress.total} - ${progress.status}`);
        }
      }
    );

    console.log('\n=== 生成结果 ===');
    console.log(`成功: ${result.successCount}`);
    console.log(`失败: ${result.failedCount}`);

    if (result.savedFiles) {
      result.savedFiles.forEach(file => {
        console.log(`✓ ${file.fileName}`);
      });
    }
  } catch (error) {
    console.error('测试失败:', error.message);
  }
}

test();
EOF
```

- [ ] **Step 3: 创建临时目录并运行测试**

```bash
mkdir -p temp
node scripts/test-image-generation.mjs
```

预期输出:
```
开始生成配图...
进度: 1/2 - generating
进度: 1/2 - completed
进度: 2/2 - generating
进度: 2/2 - completed

=== 生成结果 ===
成功: 2
失败: 0
✓ test-article-illustration-1.png
✓ test-article-illustration-2.png
```

- [ ] **Step 4: 验证生成的图片**

```bash
ls -lh temp/
```

预期输出: 应该看到 2 个 PNG 文件

- [ ] **Step 5: 清理测试文件**

```bash
rm scripts/test-image-generation.mjs
rm -rf temp/
```

- [ ] **Step 6: 提交（如果需要修改）**

**如果测试通过且现有代码无需修改，跳过此步骤**

---

### Task 6: 阶段1集成测试

**目标:** 整合数据采集、文章生成、配图生成三个模块，完成端到端测试

**Files:**
- Create: `scripts/index.mjs` (主编排器 - 阶段1版本)
- Create: `scripts/test-stage1.mjs`

- [ ] **Step 1: 创建主编排器（阶段1版本）**

```javascript
/**
 * 主编排器（阶段1：内容生成）
 * 流程：关键词 → 搜索 → 文章 → 配图
 */

import { ExaClient, TavilyClient, NewsAggregator } from './data-collection.mjs';
import { GLMClient } from './article-writer.mjs';
import { extractImagePrompts } from './generate-prompt.mjs';
import { generateAndSaveImages } from './apimart-client.mjs';
import { resolve } from 'path';

/**
 * 阶段1：内容生成流水线
 * @param {string} keyword - 搜索关键词
 * @returns {Promise<Object>} 生成结果
 */
export async function stage1ContentGeneration(keyword) {
  console.log('\n=== 阶段1：内容生成 ===');
  console.log(`关键词: ${keyword}\n`);

  // 步骤1: 数据采集
  console.log('[步骤1/4] 数据采集...');
  const exaClient = new ExaClient();
  const tavilyClient = new TavilyClient();
  const aggregator = new NewsAggregator();

  const exaResults = await exaClient.search(keyword);
  const tavilyResults = await tavilyClient.search(keyword);
  const aggregated = aggregator.aggregate(exaResults, tavilyResults);

  console.log(`✓ 采集到 ${aggregated.length} 条资讯\n`);

  // 步骤2: 文章生成
  console.log('[步骤2/4] 文章生成...');
  const glmClient = new GLMClient();
  const article = await glmClient.generateArticle(aggregated);

  console.log(`✓ 文章生成完成`);
  console.log(`  标题: ${article.title}`);
  console.log(`  字数: ${article.wordCount}\n`);

  // 步骤3: 提取配图提示词
  console.log('[步骤3/4] 提取配图提示词...');
  const prompts = extractImagePrompts(article);

  console.log(`✓ 提取到 ${prompts.length} 个提示词\n`);

  // 步骤4: 生成配图
  console.log('[步骤4/4] 生成配图...');
  const outputDir = resolve('./temp');
  const baseFileName = 'article';

  const imageResult = await generateAndSaveImages(
    prompts,
    outputDir,
    baseFileName,
    {
      size: '1:1',
      resolution: '1K',
      onProgress: (progress) => {
        console.log(`  配图 ${progress.current}/${progress.total}: ${progress.status}`);
      }
    }
  );

  console.log(`\n✓ 配图生成完成`);
  console.log(`  成功: ${imageResult.successCount}`);
  console.log(`  失败: ${imageResult.failedCount}\n`);

  // 保存文章到文件
  const { writeFile } = await import('fs/promises');
  const articlePath = resolve(outputDir, `${baseFileName}.md`);
  await writeFile(articlePath, article.content);

  console.log(`✓ 文章已保存: ${articlePath}\n`);

  return {
    success: true,
    article,
    images: imageResult,
    articlePath
  };
}

export default stage1ContentGeneration;
```

- [ ] **Step 2: 创建测试脚本**

```bash
cat > scripts/test-stage1.mjs << 'EOF'
import { stage1ContentGeneration } from './index.mjs';

async function test() {
  const keyword = 'Claude 4.6 发布';

  try {
    const result = await stage1ContentGeneration(keyword);

    console.log('\n=== 阶段1测试完成 ===');
    console.log(`文章: ${result.article.title}`);
    console.log(`字数: ${result.article.wordCount}`);
    console.log(`配图: ${result.images.successCount}/${result.images.total}`);
    console.log(`文章文件: ${result.articlePath}`);

    console.log('\n✅ 阶段1测试通过！');
  } catch (error) {
    console.error('\n❌ 阶段1测试失败:', error.message);
    console.error(error.stack);
  }
}

test();
EOF
```

- [ ] **Step 3: 运行阶段1测试**

```bash
mkdir -p temp
node scripts/test-stage1.mjs
```

预期输出:
```
=== 阶段1：内容生成 ===
关键词: Claude 4.6 发布

[步骤1/4] 数据采集...
...

[步骤2/4] 文章生成...
...

[步骤3/4] 提取配图提示词...
...

[步骤4/4] 生成配图...
...

✓ 文章已保存: /path/to/temp/article.md

=== 阶段1测试完成 ===
文章: Claude 4.6 发布...
字数: 15XX
配图: 2/2
文章文件: /path/to/temp/article.md

✅ 阶段1测试通过！
```

- [ ] **Step 4: 验证生成的文件**

```bash
ls -lh temp/
cat temp/article.md | head -50
```

**检查项：**
- [ ] 文章字数在 1200-1800 字之间
- [ ] 结构完整（引言、正文、结论）
- [ ] 包含 2 个图片标记（如果没有也没关系，会自动生成）

- [ ] **Step 5: 提交阶段1代码**

```bash
git add scripts/index.mjs
git commit -m "feat: 实现阶段1主编排器（内容生成流水线）"
```

- [ ] **Step 6: 清理测试文件**

```bash
rm scripts/test-stage1.mjs
# 保留 temp/ 目录用于下一阶段
```

---

## 阶段 2：微信发布

### Task 7: 微信认证模块（access_token 管理）

**目标:** 实现微信 access_token 的获取、缓存和刷新

**Files:**
- Create: `scripts/wechat-integration.mjs`
- Create: `access_token_cache.json`

- [ ] **Step 1: 创建 wechat-integration.mjs 文件**

```javascript
/**
 * 微信公众号集成模块
 */

import { config } from 'dotenv';
import { readFile, writeFile } from 'fs/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 加载环境变量
const envPath = new URL('../.env', import.meta.url);
config({ path: envPath });

/**
 * Access Token 缓存文件路径
 */
const TOKEN_CACHE_FILE = resolve(__dirname, '../access_token_cache.json');

/**
 * 微信认证管理器
 */
export class AuthManager {
  constructor() {
    this.appId = process.env.WECHAT_APPID;
    this.appSecret = process.env.WECHAT_SECRET;
  }

  /**
   * 获取 access_token
   * @returns {Promise<string>} access_token
   */
  async getAccessToken() {
    // 先尝试从缓存读取
    let token = await this.readTokenFromCache();

    if (token) {
      return token;
    }

    // 缓存没有或已过期，获取新 token
    const tokenInfo = await this.fetchNewToken();

    // 保存到缓存
    await this.saveTokenToCache(tokenInfo);

    return tokenInfo.access_token;
  }

  /**
   * 从微信服务器获取新的 access_token
   * @returns {Promise<Object>} token 信息
   */
  async fetchNewToken() {
    const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${this.appId}&secret=${this.appSecret}`;

    console.log('[微信] 获取新的 access_token...');

    const response = await fetch(url);
    const data = await response.json();

    if (data.errcode !== 0) {
      throw new Error(`获取 access_token 失败: ${data.errmsg} (${data.errcode})`);
    }

    const tokenInfo = {
      access_token: data.access_token,
      expires_in: data.expires_in,
      fetched_at: Date.now()
    };

    console.log('[微信] access_token 获取成功');

    return tokenInfo;
  }

  /**
   * 从缓存读取 token
   * @returns {Promise<string|null>} token 或 null
   */
  async readTokenFromCache() {
    try {
      const data = await readFile(TOKEN_CACHE_FILE, 'utf-8');
      const tokenInfo = JSON.parse(data);

      if (this.isTokenExpired(tokenInfo)) {
        console.log('[微信] 缓存的 token 已过期');
        return null;
      }

      console.log('[微信] 使用缓存的 access_token');
      return tokenInfo.access_token;
    } catch (error) {
      console.log('[微信] 未找到缓存的 token');
      return null;
    }
  }

  /**
   * 保存 token 到缓存
   * @param {Object} tokenInfo - token 信息
   */
  async saveTokenToCache(tokenInfo) {
    await writeFile(TOKEN_CACHE_FILE, JSON.stringify(tokenInfo, null, 2));
    console.log('[微信] token 已保存到缓存');
  }

  /**
   * 检查 token 是否过期
   * @param {Object} tokenInfo - token 信息
   * @returns {boolean} 是否过期
   */
  isTokenExpired(tokenInfo) {
    if (!tokenInfo || !tokenInfo.fetched_at) {
      return true;
    }

    const now = Date.now();
    const age = now - tokenInfo.fetched_at;
    const expiresAfter = (tokenInfo.expires_in - 300) * 1000; // 提前5分钟过期

    return age > expiresAfter;
  }
}

export default { AuthManager };
```

- [ ] **Step 2: 创建空的 access_token_cache.json**

```bash
echo '{}' > access_token_cache.json
```

- [ ] **Step 3: 创建测试脚本**

```bash
cat > scripts/test-wechat-auth.mjs << 'EOF'
import { AuthManager } from './wechat-integration.mjs';

async function test() {
  const authManager = new AuthManager();

  try {
    // 第一次调用：从微信获取
    console.log('=== 第一次获取 token ===');
    const token1 = await authManager.getAccessToken();
    console.log(`Token: ${token1.slice(0, 20)}...`);

    // 第二次调用：从缓存读取
    console.log('\n=== 第二次获取 token ===');
    const token2 = await authManager.getAccessToken();
    console.log(`Token: ${token2.slice(0, 20)}...`);

    console.log('\n✅ 微信认证模块测试通过！');
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
  }
}

test();
EOF
```

- [ ] **Step 4: 运行测试**

```bash
node scripts/test-wechat-auth.mjs
```

预期输出:
```
=== 第一次获取 token ===
[微信] 未找到缓存的 token
[微信] 获取新的 access_token...
[微信] access_token 获取成功
[微信] token 已保存到缓存
Token: xxx...

=== 第二次获取 token ===
[微信] 使用缓存的 access_token
Token: xxx...

✅ 微信认证模块测试通过！
```

- [ ] **Step 5: 验证缓存文件**

```bash
cat access_token_cache.json
```

预期输出: JSON 格式的 token 信息

- [ ] **Step 6: 清理测试文件并提交**

```bash
rm scripts/test-wechat-auth.mjs
git add scripts/wechat-integration.mjs access_token_cache.json
git commit -m "feat: 实现微信认证模块（access_token 管理）"
```

---

### Task 8: 图片上传模块

**目标:** 将生成的图片上传到微信公众号素材库

**Files:**
- Modify: `scripts/wechat-integration.mjs`

- [ ] **Step 1: 在 wechat-integration.mjs 中添加 MediaUploader 类**

**在文件末尾添加：**

```javascript
/**
 * 素材上传管理器
 */
export class MediaUploader {
  constructor() {
    this.authManager = new AuthManager();
    this.baseURL = 'https://api.weixin.qq.com/cgi-bin';
  }

  /**
   * 上传图片到微信素材库
   * @param {string} imagePath - 图片文件路径
   * @returns {Promise<Object>} 上传结果
   */
  async uploadImage(imagePath) {
    const token = await this.authManager.getAccessToken();

    const url = `${this.baseURL}/material/add_material?access_token=${token}&type=image`;

    console.log(`[微信] 上传图片: ${imagePath}`);

    // 读取图片文件
    const { readFile } = await import('fs/promises');
    const imageBuffer = await readFile(imagePath);

    // 构建 multipart/form-data
    const FormData = (await import('formdata-node')).default;
    const { fileFrom } = await import('formdata-node/esm/file-from-path');

    const form = new FormData();
    form.append('media', fileFrom(imagePath));
    form.append('description', JSON.stringify({
      title: imagePath.split('/').pop(),
      introduction: 'AI 生成的配图'
    }));

    const response = await fetch(url, {
      method: 'POST',
      body: form
    });

    const data = await response.json();

    if (data.errcode !== 0) {
      throw new Error(`上传图片失败: ${data.errmsg} (${data.errcode})`);
    }

    console.log(`[微信] 图片上传成功: ${data.media_id}`);

    return {
      success: true,
      media_id: data.media_id,
      url: data.url
    };
  }

  /**
   * 批量上传图片
   * @param {Array<string>} imagePaths - 图片文件路径数组
   * @returns {Promise<Array>} 上传结果数组
   */
  async uploadImages(imagePaths) {
    const results = [];

    for (const imagePath of imagePaths) {
      try {
        const result = await this.uploadImage(imagePath);
        results.push({
          success: true,
          imagePath,
          ...result
        });
      } catch (error) {
        console.error(`[微信] 图片上传失败: ${imagePath}`, error.message);
        results.push({
          success: false,
          imagePath,
          error: error.message
        });
      }
    }

    return results;
  }
}
```

- [ ] **Step 2: 更新导出**

**在文件末尾更新导出：**

```javascript
export default { AuthManager, MediaUploader };
```

- [ ] **Step 3: 创建测试脚本**

```bash
cat > scripts/test-media-upload.mjs << 'EOF'
import { MediaUploader } from './wechat-integration.mjs';
import { resolve } from 'path';
import { existsSync } from 'fs';

async function test() {
  const uploader = new MediaUploader();

  // 假设 temp/ 目录下有测试图片
  const imagePaths = [
    resolve('./temp/article-illustration-1.png'),
    resolve('./temp/article-illustration-2.png')
  ].filter(file => existsSync(file));

  if (imagePaths.length === 0) {
    console.log('未找到测试图片，跳过测试');
    return;
  }

  try {
    console.log('=== 测试图片上传 ===\n');

    const results = await uploader.uploadImages(imagePaths);

    console.log('\n=== 上传结果 ===');
    results.forEach((result, index) => {
      console.log(`\n图片 ${index + 1}:`);
      if (result.success) {
        console.log(`  ✅ 成功`);
        console.log(`  media_id: ${result.media_id}`);
        console.log(`  url: ${result.url}`);
      } else {
        console.log(`  ❌ 失败: ${result.error}`);
      }
    });

    console.log('\n✅ 图片上传测试完成！');
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
  }
}

test();
EOF
```

- [ ] **Step 4: 运行测试**

```bash
node scripts/test-media-upload.mjs
```

预期输出:
```
=== 测试图片上传 ===

[微信] 上传图片: /path/to/temp/article-illustration-1.png
[微信] 图片上传成功: xxx
...

=== 上传结果 ===

图片 1:
  ✅ 成功
  media_id: xxx
  url: https://mmbiz.qpic.cn/...

✅ 图片上传测试完成！
```

- [ ] **Step 5: 清理测试文件并提交**

```bash
rm scripts/test-media-upload.mjs
git add scripts/wechat-integration.mjs
git commit -m "feat: 实现微信图片上传模块"
```

---

### Task 9: Markdown 转 HTML 模块

**目标:** 将 Markdown 文章转换为微信公众号支持的 HTML 格式

**Files:**
- Create: `scripts/markdown-converter.mjs`

- [ ] **Step 1: 创建 markdown-converter.mjs 文件**

```javascript
/**
 * Markdown 转 HTML 模块
 * 将 Markdown 文章转换为微信公众号支持的 HTML 格式
 */

/**
 * Markdown 转 HTML 转换器
 */
export class MarkdownConverter {
  /**
   * 将 Markdown 转换为公众号 HTML
   * @param {string} markdown - Markdown 内容
   * @param {Object} imageMapping - 图片 URL 映射
   * @returns {string} HTML 内容
   */
  convertToHtml(markdown, imageMapping = {}) {
    console.log('[转换] Markdown 转 HTML...');

    // 先替换图片标记（防止被 Markdown 解析器处理）
    let content = this.replaceImages(markdown, imageMapping);

    // 转换 Markdown 为 HTML
    let html = this.simpleMarkdownToHtml(content);

    // 添加公众号样式
    const styledHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.8;
      color: #333;
      max-width: 677px;
      margin: 0 auto;
      padding: 20px;
    }
    h1, h2, h3 {
      margin-top: 30px;
      margin-bottom: 15px;
      font-weight: 600;
    }
    h1 {
      font-size: 24px;
      text-align: center;
    }
    h2 {
      font-size: 20px;
    }
    h3 {
      font-size: 18px;
    }
    p {
      margin-bottom: 15px;
      text-align: justify;
    }
    img {
      width: 100%;
      max-width: 600px;
      height: auto;
      display: block;
      margin: 20px auto;
    }
    strong {
      color: #000;
    }
  </style>
</head>
<body>
${html}
</body>
</html>
`;

  console.log('[转换] HTML 生成完成');

  return styledHtml;
  }

  /**
   * 替换图片标记为微信图片 URL
   * @param {string} content - 内容
   * @param {Object} imageMapping - 图片映射
   * @returns {string} 替换后的内容
   */
  replaceImages(content, imageMapping) {
    // 替换图片标记
    let index = 0;
    return content.replace(/!\[.*?\]\(prompt:.*?\)/g, (match) => {
      const key = `illustration-${index + 1}`;
      if (imageMapping[key] && imageMapping[key].url) {
        index++;
        return `<img src="${imageMapping[key].url}" style="width: 100%; max-width: 600px; height: auto; display: block; margin: 20px auto;" />`;
      }
      return match;
    });
  }

  /**
   * 简单的 Markdown 转换（不依赖外部库）
   * @param {string} markdown - Markdown 内容
   * @returns {string} HTML 内容
   */
  simpleMarkdownToHtml(markdown) {
    let html = markdown;

    // 标题转换
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');

    // 粗体
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // 斜体
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

    // 代码
    html = html.replace(/`(.+?)`/g, '<code>$1</code>');

    // 链接
    html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');

    // 段落
    html = html.replace(/\n\n/g, '</p><p>');
    html = '<p>' + html + '</p>';

    // 清理空段落
    html = html.replace(/<p><\/p>/g, '');
    html = html.replace(/<p>\s*<\/p>/g, '');

    // 清理标签内的换行
    html = html.replace(/\n/g, '<br>');

    return html;
  }
}

export default { MarkdownConverter };
```

- [ ] **Step 2: 创建测试脚本**

```bash
cat > scripts/test-markdown-converter.mjs << 'EOF'
import { MarkdownConverter } from './markdown-converter.mjs';

const converter = new MarkdownConverter();

const markdown = `# 测试标题

这是一段测试文字。

![配图1](prompt: "测试图片1")

这是另一段文字。

![配图2](prompt: "测试图片2")

### 结论

这是结论部分。`;

const imageMapping = {
  'illustration-1': {
    url: 'https://example.com/image1.jpg'
  },
  'illustration-2': {
    url: 'https://example.com/image2.jpg'
  }
};

try {
  const html = converter.convertToHtml(markdown, imageMapping);

  console.log('\n=== 生成的 HTML ===');
  console.log(html.slice(0, 500) + '...\n');

  console.log('✅ Markdown 转换测试通过！');
} catch (error) {
  console.error('\n❌ 测试失败:', error.message);
}
EOF
```

- [ ] **Step 3: 运行测试**

```bash
node scripts/test-markdown-converter.mjs
```

预期输出:
```
[转换] Markdown 转 HTML...
[转换] HTML 生成完成

=== 生成的 HTML ===
<!DOCTYPE html>
...

✅ Markdown 转换测试通过！
```

- [ ] **Step 4: 清理测试文件并提交**

```bash
rm scripts/test-markdown-converter.mjs
git add scripts/markdown-converter.mjs
git commit -m "feat: 实现 Markdown 转 HTML 模块"
```

---

### Task 10: 草稿发布模块

**目标:** 将文章发布到微信公众号草稿箱

**Files:**
- Modify: `scripts/wechat-integration.mjs`

- [ ] **Step 1: 在 wechat-integration.mjs 中添加 ArticlePublisher 类**

**在文件末尾添加：**

```javascript
/**
 * 文章发布管理器
 */
export class ArticlePublisher {
  constructor() {
    this.authManager = new AuthManager();
    this.baseURL = 'https://api.weixin.qq.com/cgi-bin';
  }

  /**
   * 发布文章到草稿箱
   * @param {Object} articleData - 文章数据
   * @returns {Promise<Object>} 发布结果
   */
  async publishToDraft(articleData) {
    const token = await this.authManager.getAccessToken();

    // 构建图文消息素材
    const material = this.buildArticleMaterial(articleData);

    console.log('[微信] 发布文章到草稿箱...');
    console.log(`  标题: ${articleData.title}`);

    // 使用新增永久素材接口
    const url = `${this.baseURL}/material/add_news?access_token=${token}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(material)
    });

    const data = await response.json();

    if (data.errcode !== 0) {
      throw new Error(`发布到草稿箱失败: ${data.errmsg} (${data.errcode})`);
    }

    const media_id = data.media_id;

    console.log(`[微信] 文章已发布到草稿箱`);
    console.log(`  media_id: ${media_id}`);

    return {
      success: true,
      media_id,
      created_at: Date.now()
    };
  }

  /**
   * 构建图文消息素材
   * @param {Object} articleData - 文章数据
   * @returns {Object} 图文消息对象
   */
  buildArticleMaterial(articleData) {
    const { title, author, content, summary, digest } = articleData;

    return {
      articles: [
        {
          title,
          author,
          digest: digest || summary,
          content,
          content_source_url: '',
          thumb_media_id: '', // 封面图（用户手动选择）
          show_cover_pic: 0,
          need_open_comment: 1,
          only_fans_can_comment: 0
        }
      ]
    };
  }
}
```

- [ ] **Step 2: 更新导出**

**在文件末尾更新导出：**

```javascript
export default { AuthManager, MediaUploader, ArticlePublisher };
```

- [ ] **Step 3: 创建测试脚本**

```bash
cat > scripts/test-article-publisher.mjs << 'EOF'
import { ArticlePublisher } from './wechat-integration.mjs';
import { MarkdownConverter } from './markdown-converter.mjs';

async function test() {
  const publisher = new ArticlePublisher();
  const converter = new MarkdownConverter();

  // 模拟文章数据
  const articleData = {
    title: '测试文章标题',
    author: '星辰记事本',
    content: converter.convertToHtml('# 引言\n\n这是测试文章的引言部分。'),
    summary: '这是一篇测试文章的摘要...'
  };

  try {
    console.log('=== 测试草稿发布 ===\n');

    const result = await publisher.publishToDraft(articleData);

    console.log('\n=== 发布结果 ===');
    console.log(`成功: ${result.success}`);
    console.log(`media_id: ${result.media_id}`);
    console.log(`创建时间: ${new Date(result.created_at).toLocaleString()}`);

    console.log('\n✅ 草稿发布测试完成！');
    console.log('\n请到微信公众号后台查看草稿箱中的文章。');
  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
  }
}

test();
EOF
```

- [ ] **Step 4: 运行测试**

```bash
node scripts/test-article-publisher.mjs
```

预期输出:
```
=== 测试草稿发布 ===

[微信] 发布文章到草稿箱...
  标题: 测试文章标题
[微信] 文章已发布到草稿箱
  media_id: xxx

=== 发布结果 ===
成功: true
media_id: xxx
创建时间: 2026-04-02 XX:XX:XX

✅ 草稿发布测试完成！

请到微信公众号后台查看草稿箱中的文章。
```

- [ ] **Step 5: 验证草稿箱中的文章**

**手动操作：**
1. 登录微信公众号后台：https://mp.weixin.qq.com
2. 进入"草稿箱"
3. 查看是否有新创建的草稿
4. 点击查看文章内容是否正确

- [ ] **Step 6: 清理测试文件并提交**

```bash
rm scripts/test-article-publisher.mjs
git add scripts/wechat-integration.mjs
git commit -m "feat: 实现草稿发布模块"
```

---

### Task 11: 阶段2集成测试

**目标:** 整合微信集成相关模块，完成端到端测试

**Files:**
- Modify: `scripts/index.mjs` (添加阶段2功能)
- Create: `scripts/test-stage2.mjs`

- [ ] **Step 1: 更新 index.mjs，添加阶段2功能**

**在现有的 stage1ContentGeneration 函数后添加：**

```javascript
import { AuthManager, MediaUploader, ArticlePublisher } from './wechat-integration.mjs';
import { MarkdownConverter } from './markdown-converter.mjs';
import { existsSync } from 'fs';

/**
 * 阶段2：微信发布流水线
 * @param {string} articlePath - 文章文件路径
 * @returns {Promise<Object>} 发布结果
 */
export async function stage2WechatPublish(articlePath) {
  console.log('\n=== 阶段2：微信发布 ===');

  // 读取文章
  const { readFile } = await import('fs/promises');
  const articleContent = await readFile(articlePath, 'utf-8');

  // 查找图片文件
  const articleDir = resolve(articlePath, '..');
  const imageFiles = [
    resolve(articleDir, 'article-illustration-1.png'),
    resolve(articleDir, 'article-illustration-2.png')
  ].filter(file => existsSync(file));

  console.log(`[步骤1/4] 找到 ${imageFiles.length} 张配图\n`);

  // 上传图片到微信
  console.log('[步骤2/4] 上传图片到微信...');
  const uploader = new MediaUploader();
  const uploadResults = await uploader.uploadImages(imageFiles);

  const imageMapping = {};
  uploadResults.forEach((result, index) => {
    if (result.success) {
      imageMapping[`illustration-${index + 1}`] = {
        media_id: result.media_id,
        url: result.url
      };
    }
  });

  console.log(`✓ 图片上传完成: ${Object.keys(imageMapping).length} 张\n`);

  // 转换 Markdown 为 HTML
  console.log('[步骤3/4] 转换文章格式...');
  const converter = new MarkdownConverter();
  const htmlContent = converter.convertToHtml(articleContent, imageMapping);

  const htmlPath = resolve(articleDir, 'article.html');
  await writeFile(htmlPath, htmlContent);

  console.log(`✓ HTML 已保存: ${htmlPath}\n`);

  // 发布到草稿箱
  console.log('[步骤4/4] 发布到草稿箱...');
  const publisher = new ArticlePublisher();

  // 提取标题和摘要
  const titleMatch = articleContent.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1] : '未命名文章';

  const plainText = articleContent
    .replace(/!\[.*\]\(.*\)/g, '')
    .replace(/[#*`]/g, '')
    .trim();
  const summary = plainText.slice(0, 200) + '...';

  const articleData = {
    title,
    author: '星辰记事本',
    content: htmlContent,
    summary
  };

  const publishResult = await publisher.publishToDraft(articleData);

  console.log('\n=== 阶段2完成 ===');
  console.log(`media_id: ${publishResult.media_id}`);
  console.log(`\n请到微信公众号后台查看草稿箱。`);

  return {
    success: true,
    ...publishResult,
    htmlPath
  };
}
```

- [ ] **Step 2: 创建完整的端到端测试脚本**

```bash
cat > scripts/test-e2e.mjs << 'EOF'
import { stage1ContentGeneration } from './index.mjs';
import { stage2WechatPublish } from './index.mjs';

async function test() {
  const keyword = 'Claude 4.6 发布';

  try {
    console.log('\n🚀 开始端到端测试\n');
    console.log(`关键词: ${keyword}`);
    console.log('='.repeat(50));

    // 阶段1：内容生成
    const stage1Result = await stage1ContentGeneration(keyword);

    // 阶段2：微信发布
    const stage2Result = await stage2WechatPublish(stage1Result.articlePath);

    console.log('\n' + '='.repeat(50));
    console.log('\n✅ 端到端测试完成！');
    console.log('\n总结:');
    console.log(`- 文章: ${stage1Result.article.title}`);
    console.log(`- 配图: ${stage1Result.images.successCount}/${stage1Result.images.total}`);
    console.log(`- 草稿箱 media_id: ${stage2Result.media_id}`);
    console.log('\n请到微信公众号后台查看草稿箱中的文章。');

  } catch (error) {
    console.error('\n❌ 端到端测试失败:', error.message);
    console.error(error.stack);
  }
}

test();
EOF
```

- [ ] **Step 3: 运行端到端测试**

```bash
node scripts/test-e2e.mjs
```

预期输出:
```
🚀 开始端到端测试

关键词: Claude 4.6 发布
==================================================

=== 阶段1：内容生成 ===
...

=== 阶段2：微信发布 ===
...

==================================================

✅ 端到端测试完成！

总结:
- 文章: Claude 4.6 发布...
- 配图: 2/2
- 草稿箱 media_id: xxx

请到微信公众号后台查看草稿箱中的文章。
```

- [ ] **Step 4: 验证草稿箱中的文章**

**手动操作：**
1. 登录微信公众号后台
2. 进入"草稿箱"
3. 查看新创建的草稿
4. 检查：
   - [ ] 标题正确
   - [ ] 内容完整
   - [ ] 图片显示正常
   - [ ] 格式美观

- [ ] **Step 5: 提交阶段2代码**

```bash
git add scripts/index.mjs
git commit -m "feat: 实现阶段2微信发布流水线"
```

- [ ] **Step 6: 清理测试文件**

```bash
rm scripts/test-e2e.mjs
# 保留 temp/ 目录用于验证
```

---

## 阶段 3：端到端测试

### Task 12: 端到端测试（多关键词）

**目标:** 使用多个不同的关键词测试完整流程

**Files:**
- Create: `scripts/final-test.mjs`

- [ ] **Step 1: 创建最终测试脚本**

```bash
cat > scripts/final-test.mjs << 'EOF'
import { stage1ContentGeneration, stage2WechatPublish } from './index.mjs';

async function runTest(keyword, testName) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`测试: ${testName}`);
  console.log(`关键词: ${keyword}`);
  console.log('='.repeat(60));

  try {
    // 阶段1
    const stage1Result = await stage1ContentGeneration(keyword);

    // 阶段2
    const stage2Result = await stage2WechatPublish(stage1Result.articlePath);

    return {
      success: true,
      testName,
      keyword,
      articleTitle: stage1Result.article.title,
      imageCount: stage1Result.images.successCount,
      mediaId: stage2Result.media_id
    };
  } catch (error) {
    return {
      success: false,
      testName,
      keyword,
      error: error.message
    };
  }
}

async function main() {
  const tests = [
    { keyword: 'GPT-5 发布传闻', name: '测试1：AI 模型发布' },
    { keyword: '量子计算最新进展', name: '测试2：前沿科技' },
    { keyword: 'SpaceX 星舰发射', name: '测试3：航天科技' }
  ];

  console.log('\n🚀 开始最终端到端测试');
  console.log(`总共 ${tests.length} 个测试\n`);

  const results = [];

  for (const test of tests) {
    const result = await runTest(test.keyword, test.name);
    results.push(result);

    // 等待一段时间再进行下一个测试
    await new Promise(resolve => setTimeout(resolve, 5000));
  }

  // 输出测试报告
  console.log('\n' + '='.repeat(60));
  console.log('📊 测试报告');
  console.log('='.repeat(60));

  const successCount = results.filter(r => r.success).length;

  results.forEach((result, index) => {
    console.log(`\n${index + 1}. ${result.testName}`);
    if (result.success) {
      console.log(`   ✅ 成功`);
      console.log(`   文章: ${result.articleTitle}`);
      console.log(`   配图: ${result.imageCount} 张`);
      console.log(`   media_id: ${result.mediaId}`);
    } else {
      console.log(`   ❌ 失败`);
      console.log(`   错误: ${result.error}`);
    }
  });

  console.log('\n' + '='.repeat(60));
  console.log(`总计: ${successCount}/${tests.length} 成功`);

  if (successCount === tests.length) {
    console.log('\n🎉 所有测试通过！系统已就绪。');
  } else {
    console.log(`\n⚠️  ${tests.length - successCount} 个测试失败，请检查日志。`);
  }
}

main();
EOF
```

- [ ] **Step 2: 运行最终测试**

```bash
node scripts/final-test.mjs
```

预期输出:
```
🚀 开始最终端到端测试
总共 3 个测试

============================================================
测试: 测试1：AI 模型发布
关键词: GPT-5 发布传闻
============================================================

...

============================================================
测试: 测试2：前沿科技
关键词: 量子计算最新进展
...

============================================================
测试: 测试3：航天科技
关键词: SpaceX 星舰发射
...

============================================================
📊 测试报告
============================================================

1. 测试1：AI 模型发布
   ✅ 成功
   文章: GPT-5 发布传闻...
   配图: 2 张
   media_id: xxx

2. 测试2：前沿科技
   ✅ 成功
   文章: 量子计算最新进展...
   配图: 2 张
   media_id: yyy

3. 测试3：航天科技
   ✅ 成功
   文章: SpaceX 星舰发射...
   配图: 2 张
   media_id: zzz

============================================================
总计: 3/3 成功

🎉 所有测试通过！系统已就绪。
```

- [ ] **Step 3: 验证所有草稿箱文章**

**手动操作：**
1. 登录微信公众号后台
2. 进入"草稿箱"
3. 应该看到 3 篇新文章
4. 每篇检查标题、内容、图片、格式

- [ ] **Step 4: 清理测试文件并提交**

```bash
rm scripts/final-test.mjs
rm -rf temp/
git add scripts/
git commit -m "test: 完成端到端测试，系统验证通过"
```

---

### Task 13: 文档更新和清理

**目标:** 更新项目文档，删除不需要的文件

**Files:**
- Delete: 多个不需要的文件
- Update: `SKILL.md`
- Update: `README.md` (如果需要)

- [ ] **Step 1: 删除不需要的文件**

```bash
# 删除旧模块
rm scripts/analyze-article.mjs
rm scripts/cooldown-manager.mjs
rm scripts/user-interaction.mjs
rm scripts/file-watcher.mjs

# 删除测试文件
rm scripts/call-api.mjs
rm scripts/check-task.mjs
rm scripts/quick-test.mjs
rm scripts/test-api.mjs
rm scripts/poll-test.mjs

# 删除旧的 CLAUDE.md（如果存在）
rm CLAUDE.md 2>/dev/null || true
```

- [ ] **Step 2: 更新 SKILL.md**

```bash
cat > SKILL.md << 'EOF'
---
name: auto-illustration-skill
description: AI 内容创作和发布流水线。输入主题关键词，自动完成从资讯搜集、文章生成、配图生成到微信草稿箱发布的全流程。
metadata:
  version: 2.0.0
  author: 星辰记事本
  tags: [content-creation, article-generation, wechat, automation, pipeline]
  requires:
    - EXA_API_KEY
    - TAVILY_API_KEY
    - GLM_API_KEY
    - APIMART_API_KEY
    - WECHAT_APPID
    - WECHAT_SECRET
  dependencies:
    - formdata-node
    - dotenv
---

# AI 内容创作和发布流水线

一个端到端的 AI 内容创作和发布系统，为微信公众号生成高质量文章并自动发布到草稿箱。

## 功能特性

- ✨ **全自动流水线**：输入关键词，自动完成 6 个步骤
- 🌐 **智能资讯搜集**：Exa (70%) + Tavily (30%) 搜索 24 小时内热点
- 📝 **AI 文章生成**：GLM-4 模型生成 1200-1800 字深度分析
- 🎨 **插画风格配图**：手绘漫画风格，温暖友好
- 📤 **自动上传发布**：上传图片到微信素材库，发布到草稿箱
- 🔄 **错误重试**：API 调用失败自动重试

## 快速开始

### 使用方式

```bash
# 单次生成
node scripts/index.mjs "Claude 4.6 发布"

# 或者在 Claude Code 中直接说
"帮我写一篇关于 GPT-5 的公众号文章"
```

## 工作流程

\`\`\`
关键词
  ↓
1. 搜集资讯（Exa + Tavily）
  ↓
2. 生成文章（GLM-4）
  ↓
3. 生成配图（APIMart）
  ↓
4. 上传图片（微信素材库）
  ↓
5. 转换格式（Markdown → HTML）
  ↓
6. 发布草稿箱（微信 API）
  ↓
完成！
\`\`\`

## 项目结构

\`\`\`
auto-illustration-skill/
├── SKILL.md                   # 本文件
├── package.json
├── .env                        # 环境变量（需配置）
├── scripts/
│   ├── index.mjs               # 主编排器
│   ├── data-collection.mjs     # 数据采集
│   ├── article-writer.mjs      # 文章生成
│   ├── generate-prompt.mjs     # 提示词生成
│   ├── apimart-client.mjs      # 配图生成
│   ├── wechat-integration.mjs # 微信集成
│   └── markdown-converter.mjs  # 格式转换
└── docs/
    └── superpowers/
        ├── plans/
        │   └── 2026-04-02-ai-content-pipeline.md
        └── specs/
            └── prd/
                └── 2026-04-01-ai-content-pipeline-prd.md
\`\`\`

## 配置

复制 \`.env.example\` 为 \`.env\` 并填入 API 密钥。

需要配置：
- Exa API Key
- Tavily API Key
- 智谱AI GLM-4 API Key
- APIMart API Key
- 微信公众号 AppID 和 AppSecret

## 作者

星辰记事本

## 版本

2.0.0 - AI 内容创作和发布流水线
EOF
```

- [ ] **Step 3: 更新 README.md（如果需要）**

**如果 README.md 存在且需要更新，编辑它**

- [ ] **Step 4: 提交所有更改**

```bash
git add .
git commit -m "docs: 更新项目文档，完成 v2.0.0"
git tag v2.0.0
```

- [ ] **Step 5: 推送到远程仓库（可选）**

```bash
git push origin main
git push origin v2.0.0
```

---

## 🎉 实施计划完成！

### 系统功能

✅ **阶段1：内容生成**
- 数据采集（Exa + Tavily）
- 文章生成（GLM-4）
- 配图生成（APIMart）

✅ **阶段2：微信发布**
- 微信认证（access_token 管理）
- 图片上传
- 格式转换（Markdown → HTML）
- 草稿发布

✅ **阶段3：端到端测试**
- 多关键词验证
- 完整流程测试

### 下一步

实施计划已经完成！

现在你可以：
1. **审阅计划**：查看每个任务的详细步骤
2. **开始实施**：按照计划逐步编写代码
3. **分阶段执行**：先完成阶段1，再进行阶段2
4. **灵活调整**：根据实际情况调整计划

### 使用方法

**如果选择 subagent-driven 方式：**
- 使用 `superpowers:subagent-driven-development` skill
- 每个 task 会由独立的 subagent 执行
- 你可以在每个 task 后审查结果

**如果选择 inline execution 方式：**
- 使用 `superpowers:executing-plans` skill
- 在当前会话中批量执行任务
- 设置检查点进行审查

---

**计划文档位置：** `docs/superpowers/plans/2026-04-02-ai-content-pipeline.md`
