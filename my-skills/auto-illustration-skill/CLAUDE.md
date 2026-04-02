# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个 Claude Code skill，用于在用户保存 Markdown 文章后自动生成插画风格的配图。通过文件监控、语义分析和 APIMart API 集成，实现智能配图生成。

## 核心开发命令

```bash
# 安装依赖
npm install

# 为单篇文章生成配图
node scripts/index.mjs ./article.md

# 启动文件监控模式
node scripts/index.mjs --watch ./articles

# 使用 AI 语义分析和提示词优化
node scripts/index.mjs ./article.md --ai

# 跳过用户确认（仅用于测试）
node scripts/index.mjs ./article.md --no-ask

# 测试 APIMart API 连接
node scripts/quick-test.mjs

# 测试 API 任务轮询
node scripts/poll-test.mjs <task-id>
```

## 环境变量配置

**必需：**
- `APIMART_API_KEY` - APIMart API 密钥（从 https://apimart.ai 获取）

**可选：**
- `COOLDOWN_MINUTES` - 用户拒绝后的冷却时间（默认 10 分钟）
- `IMAGE_SIZE` - 图像尺寸（默认 1024x1024，支持 1024x1792、1792x1024）
- `IMAGE_QUALITY` - 图像质量（默认 hd，可选 standard）
- `MAX_RETRIES` - API 重试次数（默认 1）
- `RETRY_DELAY` - API 重试延迟毫秒（默认 1000）
- `AUTO_INSERT_IMAGES` - 是否自动插入图像引用到文章（默认 false）

## 高层架构

项目采用模块化设计，通过主编排器协调各模块完成配图生成流程：

### 1. 主编排器 (`scripts/index.mjs`)
- 整合所有模块的主入口
- 实现 4 步流程：分析 → 提示词生成 → 用户确认 → 图像生成
- 提供 CLI 接口和文件监控模式

### 2. 文件监控模块 (`scripts/file-watcher.mjs`)
- 使用 chokidar 监听文件变化
- 实现 5 秒稳定窗口（文件保存后 5 秒未变化才触发）
- 过滤非 .md 文件

### 3. 文章分析模块 (`scripts/analyze-article.mjs`)
- 根据文章长度确定生成策略（<500 字符 → 1 张，500-1500 → 2 张，>1500 → 3 张）
- 支持两种分析方式：
  - AI 语义分析（调用 Claude API，需要 `useAI=true` 和 `aiClient`）
  - 启发式分块（按比例划分文章，作为降级方案）
- 提取关键主题（基于关键词频率）

### 4. 提示词生成模块 (`scripts/generate-prompt.mjs`)
- 基于文章分块和主题生成图像生成提示词
- 遵循插画风格规范（手绘漫画、温暖友好、不写实）
- 支持模板生成和 AI 优化两种方式

### 5. APIMart API 客户端 (`scripts/apimart-client.mjs`)
- 提交图像生成任务到 APIMart API（模型：gemini-3-pro-image-preview）
- 轮询任务状态直到完成（最多 60 次，每 5 秒一次）
- 支持并发生成多张图像（使用 Promise.all）
- 自动重试机制（网络错误和限流错误）
- 下载和保存生成的图像

### 6. 冷却管理模块 (`scripts/cooldown-manager.mjs`)
- 管理用户拒绝后的冷却状态（持久化到 `.cooldown-state.json`）
- 避免在冷却期内重复询问
- 自动清理过期记录

### 7. 用户交互模块 (`scripts/user-interaction.mjs`)
- 询问用户是否生成配图
- 集成冷却期检查
- 处理用户确认/拒绝

## 配图生成策略

| 文章长度 | 生成数量 | 配图位置 |
|---------|---------|----------|
| < 500 字符 | 1 张 | 全文 |
| 500-1500 字符 | 2 张 | 引言（50%）、结论（50%） |
| > 1500 字符 | 3 张 | 引言（30%）、正文（60%）、结论（90%） |

## 图像风格规范

所有生成的图像必须遵循以下风格（定义在 `references/prompt-templates.md`）：
- 手绘漫画/插画风格
- 温暖、友好的色调
- 故事驱动的场景表现
- 不写实，不赛博朋克
- 横向或方形构图
- 任何文字使用中文

## 关键文件说明

- `SKILL.md` - Skill 元数据和文档（Claude Code 识别 skill 的入口）
- `package.json` - NPM 依赖（openai、chokidar、dotenv）
- `.cooldown-state.json` - 冷却状态持久化文件（运行时生成）
- `references/prompt-templates.md` - 提示词模板和风格指南
- `.env.example` - 环境变量配置示例

### 输出文件命名格式

生成的配图保存在与文章相同的目录下，文件名格式：
- `<文章名>-illustration-1.png`
- `<文章名>-illustration-2.png`
- `<文章名>-illustration-3.png`

## 降级策略

系统实现了多层降级：
1. AI 语义分析失败 → 启发式分块
2. AI 提示词生成失败 → 模板生成
3. 单个图像生成失败 → 继续生成其他图像
4. API 调用失败 → 自动重试 1 次

## 开发注意事项

- 所有脚本使用 ES modules（`.mjs` 扩展名）
- APIMart API 使用异步任务模式（提交 → 轮询 → 下载）
- 图像并发生发可以提高效率，但要注意 API 限流
- 冷却期状态在进程间不共享（每个进程独立管理）
