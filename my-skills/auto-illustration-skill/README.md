# AI 内容创作和发布流水线

一个端到端的自动化系统，从关键词到微信公众号草稿箱，全流程自动化：资讯采集 → AI文章生成 → 配图生成 → 微信发布。

## 功能特性

### 阶段1：内容生成
- 🔍 **智能采集**：Exa（英文科技）+ Tavily（中文资讯）双数据源
- ✍️ **AI写作**：智谱AI GLM-4 模型生成高质量文章
- 🎨 **配图生成**：APIMart API 生成插画风格配图
- 📏 **自适应策略**：根据文章长度生成1-3张配图

### 阶段2：微信发布
- 📤 **素材上传**：自动上传图片到微信公众号素材库
- 🔄 **格式转换**：Markdown 自动转为微信公众号 HTML
- 📝 **草稿发布**：一键发布到草稿箱，支持预览编辑
- 🔑 **Token管理**：智能缓存access_token，自动刷新

### 核心优势
- 🚀 **端到端自动化**：一键从关键词到草稿箱
- 🛡️ **容错机制**：多层降级策略，确保流程完整性
- 🔄 **自动重试**：API失败时自动重试
- 📊 **可观测性**：详细的进度日志和错误提示

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置API密钥

复制 `.env.example` 到 `.env` 并填入API密钥：

```bash
cp .env.example .env
```

**必需的API密钥：**
- `EXA_API_KEY` - 从 https://exa.ai 获取
- `TAVILY_API_KEY` - 从 https://tavily.com 获取
- `GLM_API_KEY` - 从 https://open.bigmodel.cn 获取
- `GLM_API_BASE` - GLM API 基础URL
- `APIMART_API_KEY` - 从 https://apimart.ai 获取
- `WECHAT_APPID` - 微信公众号 AppID
- `WECHAT_SECRET` - 微信公众号 AppSecret

### 3. 使用方式

#### 端到端运行（推荐）

```bash
# 从关键词到草稿箱，全流程自动化
node scripts/index.mjs "Claude 4.6 发布"
```

#### 分阶段运行

```bash
# 只执行阶段1：内容生成
node scripts/index.mjs "量子计算最新进展" --stage1

# 只执行阶段2：微信发布（需要已有文章）
node scripts/index.mjs --stage2 ./temp/article.md
```

#### 测试模式

```bash
# 多关键词端到端测试
node scripts/test-e2e.mjs --multi

# 单关键词测试
node scripts/test-e2e.mjs
```

## 工作流程

### 阶段1：内容生成（4步）

```
关键词 → 数据采集 → 文章生成 → 配图生成 → 保存文章
   ↓         ↓          ↓          ↓          ↓
  用户    Exa+Tavily  GLM-4    APIMart     .md文件
```

1. **数据采集**：从Exa和Tavily采集最新资讯，自动去重
2. **文章生成**：GLM-4 根据资讯生成3000字左右的高质量文章
3. **配图生成**：提取配图提示词，生成1-3张插画风格配图
4. **保存结果**：文章保存为Markdown，配图保存为PNG

### 阶段2：微信发布（4步）

```
文章+配图 → 上传图片 → 格式转换 → 发布草稿 → 完成
   ↓          ↓          ↓          ↓        ↓
 .md+.png   微信素材库   HTML      草稿箱   media_id
```

1. **上传图片**：将配图上传到微信公众号永久素材库
2. **格式转换**：Markdown转微信公众号HTML（带样式）
3. **发布草稿**：调用新增草稿接口，发布到草稿箱
4. **完成**：返回 media_id，可到微信后台预览编辑

## 配图生成策略

| 文章长度 | 生成数量 | 配图位置 |
|---------|---------|----------|
| < 500字符 | 1张 | 全文 |
| 500-1500字符 | 2张 | 引言（50%）、结论（50%） |
| > 1500字符 | 3张 | 引言（30%）、正文（60%）、结论（90%） |

## 图像风格规范

- **风格**：手绘漫画/插画风格
- **色调**：温暖、友好
- **特点**：故事驱动，不写实，不赛博朋克
- **构图**：横向或方形（1:1）
- **文字**：使用中文
- **模型**：gemini-3-pro-image-preview

## 项目结构

```
auto-illustration-skill/
├── SKILL.md                    # Skill元数据和文档
├── README.md                   # 本文件
├── CLAUDE.md                   # Claude Code工作指南
├── package.json                # NPM依赖
├── .env.example                # 环境变量示例
├── scripts/
│   ├── index.mjs               # 主编排器（阶段1+2）
│   ├── data-collection.mjs     # Exa + Tavily数据采集
│   ├── article-writer.mjs      # GLM-4文章生成
│   ├── generate-prompt.mjs     # 配图提示词提取
│   ├── apimart-client.mjs      # APIMart图像生成
│   ├── wechat-integration.mjs  # 微信API集成
│   ├── markdown-converter.mjs  # Markdown转HTML
│   └── test-e2e.mjs            # 端到端测试
├── temp/                       # 临时输出目录
│   ├── article.md              # 生成的文章
│   ├── article.html            # 转换后的HTML
│   └── article-illustration-*.png  # 生成的配图
└── references/
    └── prompt-templates.md     # 提示词模板
```

## 环境变量配置

| 变量 | 说明 | 必需 | 默认值 |
|-----|------|-----|-------|
| `EXA_API_KEY` | Exa API密钥 | ✅ | - |
| `TAVILY_API_KEY` | Tavily API密钥 | ✅ | - |
| `GLM_API_KEY` | 智谱AI API密钥 | ✅ | - |
| `GLM_API_BASE` | GLM API基础URL | ✅ | - |
| `APIMART_API_KEY` | APIMart API密钥 | ✅ | - |
| `WECHAT_APPID` | 微信AppID | ✅ | - |
| `WECHAT_SECRET` | 微信AppSecret | ✅ | - |
| `IMAGE_SIZE` | 图像尺寸 | ❌ | 1:1 |
| `IMAGE_RESOLUTION` | 图像分辨率 | ❌ | 1K |

## 故障排除

### 阶段1问题

**数据采集失败**
- 验证 EXA_API_KEY 和 TAVILY_API_KEY 是否正确
- 检查网络连接
- 确认API配额是否充足

**文章生成失败**
- 验证 GLM_API_KEY 和 GLM_API_BASE 是否正确
- 检查GLM-4 API是否正常服务

**配图生成失败**
- 验证 APIMART_API_KEY 是否正确
- 检查APIMart API服务状态
- 系统会自动重试1次

### 阶段2问题

**微信认证失败**
- 验证 WECHAT_APPID 和 WECHAT_SECRET 是否正确
- 检查服务器IP是否在微信白名单中

**图片上传失败**
- 检查图片文件是否存在
- 确认图片格式为PNG/JPG
- 图片大小不超过2MB

**草稿发布失败**
- 检查摘要长度是否超过128字符
- 确认thumb_media_id是否有效
- 验证HTML内容大小不超过2万字符

## 技术栈

- **运行时**：Node.js (ES Modules)
- **数据采集**：Exa API, Tavily API
- **AI写作**：智谱AI GLM-4
- **图像生成**：APIMart (gemini-3-pro-image-preview)
- **微信集成**：微信公众号API
- **依赖管理**：npm
- **环境变量**：dotenv

## 开发

### 运行测试

```bash
# 多关键词测试
npm run test:multi

# 单关键词测试
npm run test
```

### 代码调试

```bash
# 启用详细日志
DEBUG=* node scripts/index.mjs "测试关键词"
```

## 许可证

ISC

## 作者

星辰记事本

---

**注意**：本系统需要6个不同的API密钥才能正常工作。请确保在使用前已正确配置所有环境变量。
