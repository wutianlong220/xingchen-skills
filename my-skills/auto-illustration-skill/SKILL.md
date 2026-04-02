---
name: auto-illustration-skill
description: AI内容创作和发布流水线。从关键词到微信公众号草稿箱的全流程自动化：资讯采集（Exa+Tavily）→ AI文章生成（GLM-4）→ 配图生成（APIMart）→ 微信发布。支持端到端和分阶段运行，具备完善的容错机制和自动重试。
metadata:
  version: 2.0.0
  author: 星辰记事本
  tags: [content-creation, article-generation, wechat, automation, ai]
  requires:
    - EXA_API_KEY
    - TAVILY_API_KEY
    - GLM_API_KEY
    - GLM_API_BASE
    - APIMART_API_KEY
    - WECHAT_APPID
    - WECHAT_SECRET
  dependencies:
    - openai
    - chokidar
    - dotenv
    - formdata-node
    - node-fetch
---

# AI 内容创作和发布流水线

一个端到端的自动化系统，从关键词开始，自动完成资讯采集、文章生成、配图制作，最终发布到微信公众号草稿箱。

## 使用场景

当用户提供一个关键词时，这个skill会：
1. 采集相关资讯（Exa英文科技 + Tavily中文资讯）
2. 使用AI生成高质量文章（智谱GLM-4）
3. 为文章生成插画风格配图（APIMart）
4. 自动上传素材到微信公众号
5. 转换格式并发布到草稿箱

## 触发方式

### 端到端模式（推荐）

用户请求："帮我写一篇关于XXX的文章并发布到微信"

```bash
node scripts/index.mjs "Claude 4.6 发布"
```

### 分阶段模式

**阶段1：内容生成**

用户请求："帮我生成一篇关于XXX的文章"

```bash
node scripts/index.mjs "量子计算" --stage1
```

**阶段2：微信发布**

用户请求："把这篇文章发布到微信"

```bash
node scripts/index.mjs --stage2 ./temp/article.md
```

## 工作流程

### 阶段1：内容生成

```
关键词 → 数据采集 → 文章生成 → 配图生成 → 保存
   ↓         ↓          ↓          ↓        ↓
  用户    Exa+Tavily  GLM-4    APIMart   .md+.png
```

**步骤1：数据采集**
- Exa API：搜索英文科技资讯（最近24小时）
- Tavily API：搜索中文资讯
- 自动去重，返回最多20条资讯

**步骤2：文章生成**
- 使用GLM-4模型
- 根据采集的资讯生成3000字左右文章
- Markdown格式，包含标题和配图占位符

**步骤3：配图生成**
- 从文章中提取配图提示词
- 根据文章长度生成1-3张配图
- 调用APIMart API（gemini-3-pro-image-preview）

**步骤4：保存结果**
- 文章：`./temp/article.md`
- 配图：`./temp/article-illustration-{1,2,3}.png`

### 阶段2：微信发布

```
文章+配图 → 上传素材 → 格式转换 → 发布草稿
   ↓          ↓          ↓          ↓
 .md+.png   微信素材库   HTML      草稿箱
```

**步骤1：上传图片**
- 使用curl命令上传到微信素材库
- 获取永久素材的media_id和URL

**步骤2：格式转换**
- Markdown转微信公众号HTML
- 替换图片占位符为微信URL
- 添加公众号样式

**步骤3：发布草稿**
- 提取标题、摘要（<128字符）
- 使用第一张图片作为封面
- 调用新增草稿接口
- 返回media_id

## 配图生成策略

| 文章长度 | 生成数量 | 配图位置 |
|---------|---------|----------|
| < 500字符 | 1张 | 全文 |
| 500-1500字符 | 2张 | 引言（50%）、结论（50%） |
| > 1500字符 | 3张 | 引言（30%）、正文（60%）、结论（90%） |

## 图像风格

- **风格**：手绘漫画/插画风格
- **色调**：温暖、友好
- **特点**：故事驱动，不写实，不赛博朋克
- **构图**：横向或方形（1:1）
- **文字**：使用中文
- **模型**：gemini-3-pro-image-preview

## 配置要求

在使用前，需要设置以下环境变量：

```bash
# 数据采集
export EXA_API_KEY="your-exa-key"
export TAVILY_API_KEY="your-tavily-key"

# 文章生成
export GLM_API_KEY="your-glm-key"
export GLM_API_BASE="https://open.bigmodel.cn/api/paas/v4"

# 配图生成
export APIMART_API_KEY="your-apimart-key"

# 微信发布
export WECHAT_APPID="your-wechat-appid"
export WECHAT_SECRET="your-wechat-secret"
```

或创建 `.env` 文件：

```bash
cp .env.example .env
# 编辑 .env 文件
```

## 容错机制

系统实现了多层降级策略：

1. **数据采集降级**
   - Exa失败 → 仅使用Tavily
   - Tavily失败 → 仅使用Exa
   - 都失败 → 报错终止

2. **配图生成降级**
   - 单张失败 → 继续生成其他图片
   - 全部失败 → 继续执行（不影响文章发布）
   - 使用缓存的图片（如果存在）

3. **微信发布降级**
   - 图片上传失败 → 跳过该图片
   - Token过期 → 自动刷新重试
   - 草稿发布失败 → 返回详细错误信息

## 输出文件

**阶段1输出：**
- `./temp/article.md` - 生成的文章（Markdown）
- `./temp/article-illustration-1.png` - 配图1
- `./temp/article-illustration-2.png` - 配图2（可选）
- `./temp/article-illustration-3.png` - 配图3（可选）

**阶段2输出：**
- `./temp/article.html` - 转换后的HTML
- 微信草稿箱中的文章（返回media_id）

## API使用

**数据采集：**
- Exa API：每篇文章最多10次调用
- Tavily API：每篇文章最多10次调用

**文章生成：**
- 智谱AI GLM-4：每篇文章1次调用

**配图生成：**
- APIMart：每篇文章1-3次调用（取决于图片数量）
- 模型：gemini-3-pro-image-preview

**微信发布：**
- 认证接口：每2小时1次（token缓存）
- 素材上传：每张图片1次
- 草稿发布：每篇文章1次

## 错误处理

所有错误都会：
1. 记录详细的错误日志
2. 提供清晰的错误提示
3. 尝试自动恢复（重试、降级）
4. 在无法恢复时优雅终止

## 相关文件

- `scripts/index.mjs` - 主编排器
- `scripts/data-collection.mjs` - 数据采集模块
- `scripts/article-writer.mjs` - 文章生成模块
- `scripts/generate-prompt.mjs` - 配图提示词提取
- `scripts/apimart-client.mjs` - APIMart API客户端
- `scripts/wechat-integration.mjs` - 微信API集成
- `scripts/markdown-converter.mjs` - Markdown转HTML
- `scripts/test-e2e.mjs` - 端到端测试
- `references/prompt-templates.md` - 提示词模板
