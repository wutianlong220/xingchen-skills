# 自动插画配图生成 Skill

一个Claude Code skill，可以在文章撰写完成后自动生成插画风格配图。

## 功能特性

- ✨ **自动检测**：文章保存后自动触发配图生成
- 🧠 **智能分析**：AI语义分析文章结构（引言、正文、结论）
- 📏 **自适应策略**：根据文章长度生成1-3张配图
- 🎨 **插画风格**：手绘漫画风格，温暖友好，故事驱动
- 🤝 **用户确认**：生成前询问用户确认，支持10分钟冷却
- 🔄 **自动重试**：API失败时自动重试，提供降级方案

## 快速开始

### 1. 安装依赖

```bash
cd /Users/xingchen/.agents/skills/auto-illustration-skill
npm install
```

### 2. 配置API密钥

```bash
export APIMART_API_KEY="your-api-key-here"
```

或创建 `.env` 文件：

```bash
cp .env.example .env
# 编辑 .env 文件，填入你的API密钥
```

获取API密钥：https://apimart.ai

### 3. 使用方式

#### 方式1：单文件生成

```bash
node scripts/index.mjs ./my-article.md
```

#### 方式2：文件监控模式

```bash
node scripts/index.mjs --watch ./articles
```

监控模式下，任何保存到指定目录的 `.md` 文件都会自动触发配图生成。

#### 方式3：使用AI增强（可选）

```bash
node scripts/index.mjs ./my-article.md --ai
```

使用AI进行语义分析和提示词优化。

### 4. 生成结果

生成的配图会保存在与文章相同的目录，文件名格式为：

- `<文章名>-illustration-1.png`
- `<文章名>-illustration-2.png`
- `<文章名>-illustration-3.png`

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

## 项目结构

```
auto-illustration-skill/
├── SKILL.md                    # Skill元数据和文档
├── README.md                   # 本文件
├── package.json                # NPM依赖
├── .env.example                # 环境变量示例
├── scripts/
│   ├── index.mjs               # 主入口和编排逻辑
│   ├── file-watcher.mjs        # 文件系统监控
│   ├── analyze-article.mjs     # 文章语义分析
│   ├── generate-prompt.mjs     # AI提示词生成
│   ├── call-api.mjs            # APIMart API调用
│   ├── cooldown-manager.mjs    # 冷却状态管理
│   └── user-interaction.mjs    # 用户交互处理
└── references/
    └── prompt-templates.md     # 提示词模板
```

## 配置选项

可以通过环境变量配置以下选项：

| 变量 | 说明 | 默认值 |
|-----|------|-------|
| `APIMART_API_KEY` | APIMart API密钥 | *必须设置* |
| `MAX_RETRIES` | API重试次数 | 1 |
| `RETRY_DELAY` | 重试延迟（毫秒） | 1000 |
| `IMAGE_QUALITY` | 图像质量 | hd |
| `IMAGE_SIZE` | 图像尺寸 | 1024x1024 |
| `COOLDOWN_MINUTES` | 冷却时间（分钟） | 10 |

## 故障排除

### 问题：没有询问是否生成配图

- 检查文件是否为 `.md` 格式
- 确认文件保存后5秒内未修改
- 检查是否在10分钟冷却期内

### 问题：API调用失败

- 验证 `APIMART_API_KEY` 是否正确设置
- 检查网络连接
- 确认API配额是否充足

### 问题：生成的图像不符合预期

- 这是AI生成，结果可能不一致
- 可以手动删除并重新生成
- 检查 `references/prompt-templates.md` 中的提示词模板

## 技术实现

- **文件监控**：使用 [chokidar](https://github.com/paulmillr/chokidar) 监听文件变化
- **语义分析**：Claude API + 启发式降级
- **API集成**：OpenAI SDK + APIMart base URL
- **并发生成**：Promise.all 并发生成多张图像
- **状态管理**：本地JSON文件存储冷却状态

## API使用

- **提供商**：APIMart
- **模型**：gemini-3-pro-image-preview (Nano Banana 2)
- **成本**：每篇文章1-3次API调用

## 开发

### 运行测试

```bash
npm test
```

### 代码格式化

```bash
npm run format
```

## 许可证

ISC

## 贡献

欢迎提交问题和拉取请求！

## 作者

Claude Code

---

**注意**：本skill需要有效的APIMart API密钥才能正常工作。请确保在使用前已正确配置。
