---
name: auto-illustration-skill
description: 自动为文章生成插画风格配图。当用户保存Markdown文章后，智能分析文章内容和结构，生成1-3张手绘漫画风格的配图，提升内容吸引力。支持文章长度自适应（短文1张，中文2张，长文3张），用户确认机制，以及API失败重试。
metadata:
  version: 1.0.0
  author: Claude Code
  tags: [illustration, image-generation, article, automation, seo]
  requires:
    - APIMART_API_KEY
  dependencies:
    - openai
    - chokidar
---

# 自动插画配图生成 Skill

当用户保存Markdown文章后，自动生成插画风格配图。

## 功能概述

这个skill会在文章写入完成后：
1. 检测文章长度，确定生成策略（1-3张配图）
2. 分析文章语义结构（引言、正文、结论）
3. 为关键段落生成AI提示词
4. 调用APIMart API生成插画风格图像
5. 保存配图到文章同级目录

## 触发条件

- 用户保存或创建 `.md` 文件
- 文件在5秒内未发生变化（确保编辑完成）
- 用户未在10分钟内拒绝过生成

## 生成策略

| 文章长度 | 生成数量 | 配图位置 |
|---------|---------|----------|
| < 500字符 | 1张 | 全文 |
| 500-1500字符 | 2张 | 引言、结论 |
| > 1500字符 | 3张 | 30%、60%、90% |

## 图像风格

- **风格**：手绘漫画/插画风格
- **色调**：温暖、友好
- **特点**：故事驱动，不写实，不赛博朋克
- **构图**：横向或方形
- **文字**：使用中文

## 配置要求

在使用前，需要设置环境变量：

```bash
export APIMART_API_KEY="your-api-key-here"
```

或创建 `.env` 文件：

```
APIMART_API_KEY=your-api-key-here
```

获取API密钥：https://apimart.ai

## 用户交互

1. 文章保存后，skill会询问："是否为文章生成插画风格配图？"
2. 显示预计生成的图片数量
3. 用户确认后开始生成
4. 如拒绝，10分钟内不再询问

## 输出文件

生成的图像保存在文章同级目录，文件名格式：
- `<文章名>-illustration-1.png`
- `<文章名>-illustration-2.png`
- `<文章名>-illustration-3.png`

## API使用

- **提供商**：APIMart
- **模型**：gemini-3-pro-image-preview (Nano Banana 2)
- **成本**：每篇文章1-3次API调用

## 错误处理

- API失败时自动重试1次
- 语义分析失败时降级到启发式分块
- 所有错误都会记录清晰的提示信息
- 失败的提示词会保存供手动使用

## 故障排除

**问题：没有询问是否生成配图**
- 检查文件是否为.md格式
- 确认文件保存后5秒内未修改
- 检查是否在10分钟冷却期内

**问题：API调用失败**
- 验证APIMART_API_KEY是否正确设置
- 检查网络连接
- 确认API配额是否充足

**问题：生成的图像不符合预期**
- 这是AI生成，结果可能不一致
- 可以手动删除并重新生成
- 检查提示词模板文件

## 技术实现

- **文件监控**：使用chokidar监听文件变化
- **语义分析**：Claude API + 启发式降级
- **API集成**：OpenAI SDK + APIMart base URL
- **并发生成**：Promise.all并发生成多张图像
- **状态管理**：本地JSON文件存储冷却状态

## 相关文件

- `scripts/index.mjs` - 主入口和编排逻辑
- `scripts/file-watcher.mjs` - 文件系统监控
- `scripts/analyze-article.mjs` - 文章语义分析
- `scripts/generate-prompt.mjs` - AI提示词生成
- `scripts/call-api.mjs` - APIMart API调用
- `references/prompt-templates.md` - 提示词模板
