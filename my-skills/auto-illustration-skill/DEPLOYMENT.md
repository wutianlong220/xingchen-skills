# 部署指南

本指南将帮助你安装和配置 AI 内容创作和发布流水线。

## 前置要求

- Node.js 18+ 和 npm
- 6个API密钥（详见下方）
- Claude Code CLI（可选）
- 微信公众号（用于发布功能）

## 获取API密钥

### 1. Exa API（英文科技资讯）
- 访问：https://exa.ai
- 注册并获取API密钥
- 免费额度：1000次/月

### 2. Tavily API（中文资讯）
- 访问：https://tavily.com
- 注册并获取API密钥
- 免费额度：1000次/月

### 3. 智谱AI GLM-4（文章生成）
- 访问：https://open.bigmodel.cn
- 注册并获取API密钥
- 获取API基础URL：`https://open.bigmodel.cn/api/paas/v4`
- 免费额度：需查看官方定价

### 4. APIMart（配图生成）
- 访问：https://apimart.ai
- 注册并获取API密钥
- 使用模型：gemini-3-pro-image-preview

### 5. 微信公众号（发布功能）
- 登录微信公众平台：https://mp.weixin.qq.com
- 获取 AppID 和 AppSecret：
  - 设置与开发 → 基本配置
  - 记录 AppID 和 AppSecret
- 配置服务器IP白名单：
  - 设置与开发 → 基本配置 → IP白名单
  - 添加你的服务器IP地址

## 安装步骤

### 1. 验证skill目录

skill应位于：`/Users/xingchen/.agents/skills/auto-illustration-skill/`

```bash
ls -la /Users/xingchen/.agents/skills/auto-illustration-skill/
```

应显示以下文件：
- `SKILL.md`
- `README.md`
- `package.json`
- `scripts/`
- `references/`

### 2. 安装依赖

```bash
cd /Users/xingchen/.agents/skills/auto-illustration-skill
npm install
```

验证安装：

```bash
npm list
```

应显示：
- `openai@latest`
- `chokidar@latest`
- `dotenv@latest`
- `formdata-node@latest`
- `node-fetch@latest`

### 3. 配置环境变量

#### 方式1：.env文件（推荐）

```bash
cd /Users/xingchen/.agents/skills/auto-illustration-skill
cp .env.example .env
# 编辑 .env 文件，填入你的API密钥
```

`.env` 文件内容：

```bash
# 数据采集
EXA_API_KEY=your-exa-api-key
TAVILY_API_KEY=your-tavily-api-key

# 文章生成
GLM_API_KEY=your-glm-api-key
GLM_API_BASE=https://open.bigmodel.cn/api/paas/v4

# 配图生成
APIMART_API_KEY=your-apimart-api-key

# 微信发布
WECHAT_APPID=your-wechat-appid
WECHAT_SECRET=your-wechat-secret

# 可选配置
IMAGE_SIZE=1:1
IMAGE_RESOLUTION=1K
```

#### 方式2：环境变量

添加到你的shell配置文件（`~/.zshrc` 或 `~/.bashrc`）：

```bash
export EXA_API_KEY="your-exa-api-key"
export TAVILY_API_KEY="your-tavily-api-key"
export GLM_API_KEY="your-glm-api-key"
export GLM_API_BASE="https://open.bigmodel.cn/api/paas/v4"
export APIMART_API_KEY="your-apimart-api-key"
export WECHAT_APPID="your-wechat-appid"
export WECHAT_SECRET="your-wechat-secret"
```

然后重新加载：

```bash
source ~/.zshrc
```

### 4. 验证API密钥

```bash
# 检查.env文件
cat .env

# 或检查环境变量
echo $EXA_API_KEY | head -c 10
echo $TAVILY_API_KEY | head -c 10
echo $GLM_API_KEY | head -c 10
echo $APIMART_API_KEY | head -c 10
echo $WECHAT_APPID
```

### 5. 测试skill

#### 测试阶段1：内容生成

```bash
cd /Users/xingchen/.agents/skills/auto-illustration-skill
node scripts/index.mjs "Claude 4.6 发布" --stage1
```

如果成功，你应该看到：
1. 数据采集的输出（Exa + Tavily）
2. 文章生成的输出（GLM-4）
3. 配图生成的进度
4. 生成的文件：`./temp/article.md` 和配图

#### 测试阶段2：微信发布

```bash
node scripts/index.mjs --stage2 ./temp/article.md
```

如果成功，你应该看到：
1. 图片上传到微信素材库
2. Markdown转HTML
3. 发布到草稿箱
4. 返回 media_id

#### 端到端测试

```bash
node scripts/test-e2e.mjs --multi
```

## 验证安装

### 检查1：验证文件结构

```bash
cd /Users/xingchen/.agents/skills/auto-illustration-skill

# 检查必需文件
ls -l SKILL.md
ls -l package.json
ls -l scripts/index.mjs
ls -l scripts/data-collection.mjs
ls -l scripts/article-writer.mjs
ls -l scripts/wechat-integration.mjs
```

### 检查2：验证依赖

```bash
npm list --depth=0
```

应显示：
```
auto-illustration-skill@2.0.0
├── chokidar@X.X.X
├── dotenv@X.X.X
├── form-data@X.X.X
├── formdata-node@X.X.X
├── node-fetch@X.X.X
└── openai@X.X.X
```

### 检查3：验证配置

```bash
# 检查所有API密钥
grep -E "^(EXA|TAVILY|GLM|APIMART|WECHAT)" .env
```

应显示6个密钥（只显示前10个字符用于验证）：

```bash
# 使用此命令只显示前10个字符
grep -E "^(EXA|TAVILY|GLM|APIMART|WECHAT)" .env | cut -c1-30
```

### 检查4：验证微信配置

登录微信公众平台，检查：
- AppID 和 AppSecret 是否正确
- 服务器IP是否在白名单中
- 账号是否有发布草稿的权限

## 使用方式

### 在Claude Code中使用

#### 端到端模式

用户请求："帮我写一篇关于XXX的文章并发布到微信"

```
node scripts/index.mjs "量子计算最新进展"
```

#### 分阶段模式

用户请求："帮我生成一篇关于XXX的文章"

```
node scripts/index.mjs "AI Agent应用" --stage1
```

用户请求："把这篇文章发布到微信"

```
node scripts/index.mjs --stage2 ./temp/article.md
```

### 命令行使用

#### 端到端运行

```bash
# 从关键词到草稿箱
node scripts/index.mjs "GPT-5 发布传闻"
```

#### 分阶段运行

```bash
# 只执行内容生成
node scripts/index.mjs "Claude 4.6" --stage1

# 只执行微信发布
node scripts/index.mjs --stage2 ./temp/article.md
```

#### 测试模式

```bash
# 多关键词测试
node scripts/test-e2e.mjs --multi

# 单关键词测试
node scripts/test-e2e.mjs
```

## 故障排除

### 问题1：数据采集失败

**症状**：错误信息"Exa API调用失败"或"Tavily API调用失败"

**解决方案**：
1. 验证 EXA_API_KEY 和 TAVILY_API_KEY 已设置
2. 检查网络连接
3. 访问官网确认账户状态和配额
4. 查看错误日志获取详细信息

### 问题2：文章生成失败

**症状**：错误信息"GLM-4 API调用失败"

**解决方案**：
1. 验证 GLM_API_KEY 和 GLM_API_BASE 是否正确
2. 检查智谱AI服务状态
3. 确认API配额是否充足
4. 查看错误日志获取详细信息

### 问题3：配图生成失败

**症状**：错误信息"APIMart API调用失败"或"图像下载失败"

**解决方案**：
1. 验证 APIMART_API_KEY 是否正确
2. 检查APIMart服务状态
3. 确认API配额是否充足
4. 查看错误日志获取详细信息

### 问题4：微信认证失败

**症状**：错误信息"获取 access_token 失败"或"invalid ip, not in whitelist"

**解决方案**：
1. 验证 WECHAT_APPID 和 WECHAT_SECRET 是否正确
2. 登录微信公众平台，检查IP白名单配置
3. 确认服务器IP地址在白名单中
4. 查看错误日志获取详细信息

### 问题5：图片上传失败

**症状**：错误信息"上传图片失败"

**解决方案**：
1. 检查图片文件是否存在
2. 确认图片格式为PNG/JPG
3. 确认图片大小不超过2MB
4. 检查微信素材库是否有足够空间

### 问题6：草稿发布失败

**症状**：错误信息"发布到草稿箱失败"或"description size out of limit"

**解决方案**：
1. 检查摘要长度是否超过128字符
2. 确认 thumb_media_id 是否有效
3. 验证HTML内容大小不超过2万字符
4. 查看错误日志获取详细信息

### 问题7：依赖安装失败

**症状**：`npm install` 报错

**解决方案**：
```bash
# 清除npm缓存
npm cache clean --force

# 删除node_modules和package-lock.json
rm -rf node_modules package-lock.json

# 重新安装
npm install
```

### 问题8：skill未被识别

**症状**：Claude Code中没有skill提示

**解决方案**：
1. 验证skill目录路径正确
2. 检查SKILL.md文件存在且格式正确
3. 重启Claude Code
4. 查看Claude Code日志

## 升级

### 更新skill

```bash
cd /Users/xingchen/.agents/skills/auto-illustration-skill

# 拉取最新代码（如果使用git）
git pull origin main

# 或手动替换文件

# 更新依赖
npm update

# 验证安装
npm list
```

## 卸载

```bash
# 删除skill目录
rm -rf /Users/xingchen/.agents/skills/auto-illustration-skill

# 删除环境变量（从~/.zshrc或~/.bashrc）
# 编辑配置文件，删除相关行

# 删除.env文件
rm -f /Users/xingchen/.agents/skills/auto-illustration-skill/.env

# 重新加载shell配置
source ~/.zshrc
```

## 支持

如遇到问题，请：

1. 查看本指南的"故障排除"部分
2. 检查 `SKILL.md` 中的文档
3. 查看日志输出获取详细错误信息
4. 访问各API官网查看文档：
   - Exa: https://exa.ai/docs
   - Tavily: https://tavily.com/docs
   - 智谱AI: https://open.bigmodel.cn/dev/api
   - APIMart: https://apimart.ai/docs
   - 微信: https://developers.weixin.qq.com/doc/offiaccount/Getting_Started/Overview.html

## 高级配置

### 自定义图像尺寸

```bash
# 方形（默认）
export IMAGE_SIZE="1:1"

# 横向
export IMAGE_SIZE="1792:1024"

# 竖向
export IMAGE_SIZE="1024:1792"
```

### 自定义图像分辨率

```bash
export IMAGE_RESOLUTION="1K"   # 默认
export IMAGE_RESOLUTION="2K"   # 更高质量
```

### 查看微信access_token缓存

```bash
cat access_token_cache.json
```

### 清除access_token缓存

```bash
rm access_token_cache.json
```

---

**部署成功后**，你就可以开始使用 AI 内容创作和发布流水线了！

从关键词到微信公众号草稿箱，全流程自动化。

祝使用愉快！
