# 部署指南

本指南将帮助你安装和配置自动插画配图生成skill。

## 前置要求

- Node.js 18+ 和 npm
- APIMart API密钥（从 https://apimart.ai 获取）
- Claude Code CLI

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

### 3. 配置API密钥

#### 方式1：环境变量（推荐）

```bash
export APIMART_API_KEY="your-api-key-here"
```

要使此永久生效，添加到你的shell配置文件（`~/.zshrc` 或 `~/.bashrc`）：

```bash
echo 'export APIMART_API_KEY="your-api-key-here"' >> ~/.zshrc
source ~/.zshrc
```

#### 方式2：.env文件

```bash
cd /Users/xingchen/.agents/skills/auto-illustration-skill
cp .env.example .env
# 编辑 .env 文件，填入你的API密钥
```

### 4. 验证API密钥

```bash
echo $APIMART_API_KEY
```

应显示你的API密钥（不是空字符串）。

### 5. 测试skill

创建一个测试文章：

```bash
cd /tmp
cat > test-article.md << 'EOF'
# 测试文章

这是一篇测试文章，用于验证自动插画配图生成skill是否正常工作。

本文包含了一些内容，用于测试文章长度检测和语义分析功能。

希望这个skill能够正常工作！
EOF
```

运行测试：

```bash
node /Users/xingchen/.agents/skills/auto-illustration-skill/scripts/index.mjs /tmp/test-article.md --no-ask
```

如果成功，你应该看到：
1. 分析文章的输出
2. 生成AI提示词的输出
3. 生成图像的进度
4. 生成的图像文件：`test-article-illustration-1.png`

## 验证安装

### 检查1：验证文件结构

```bash
cd /Users/xingchen/.agents/skills/auto-illustration-skill

# 检查必需文件
ls -l SKILL.md
ls -l package.json
ls -l scripts/index.mjs
ls -l references/prompt-templates.md
```

### 检查2：验证依赖

```bash
npm list --depth=0
```

应显示：
```
auto-illustration-skill@1.0.0
├── chokidar@X.X.X
└── openai@X.X.X
```

### 检查3：验证配置

```bash
# 检查API密钥
echo $APIMART_API_KEY | head -c 10
echo

# 或检查.env文件
cat .env | grep APIMART_API_KEY
```

## 使用方式

### 在Claude Code中使用

1. 打开Claude Code
2. 编辑或创建一个Markdown文件
3. 保存文件
4. 等待5秒（稳定窗口）
5. Claude Code会询问是否生成配图
6. 确认后开始生成

### 命令行使用

#### 单文件生成

```bash
node scripts/index.mjs ./my-article.md
```

#### 监控模式

```bash
node scripts/index.mjs --watch ./articles
```

#### 使用AI增强

```bash
node scripts/index.mjs ./my-article.md --ai
```

## 故障排除

### 问题1：skill未被识别

**症状**：保存文章后没有询问是否生成配图

**解决方案**：
1. 验证skill目录路径正确
2. 检查SKILL.md文件存在且格式正确
3. 重启Claude Code

### 问题2：API密钥错误

**症状**：错误信息"API密钥无效"

**解决方案**：
1. 验证APIMART_API_KEY已设置
2. 检查API密钥是否正确
3. 访问 https://apimart.ai 确认账户状态

### 问题3：依赖安装失败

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

### 问题4：图像生成失败

**症状**：提示"图像下载失败"或"API调用失败"

**解决方案**：
1. 检查网络连接
2. 验证API配额是否充足
3. 检查APIMart服务状态
4. 查看错误日志获取详细信息

### 问题5：冷却期问题

**症状**：拒绝后一直不询问

**解决方案**：
```bash
# 查看冷却状态
cat /Users/xingchen/.agents/skills/auto-illustration-skill/.cooldown-state.json

# 清除冷却状态（可选）
rm /Users/xingchen/.agents/skills/auto-illustration-skill/.cooldown-state.json
```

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
# 编辑配置文件，删除 APIMART_API_KEY 行

# 重新加载shell配置
source ~/.zshrc
```

## 支持

如遇到问题，请：

1. 查看本指南的"故障排除"部分
2. 检查 `SKILL.md` 中的文档
3. 查看日志输出获取详细错误信息
4. 访问 https://apimart.ai 查看API文档

## 高级配置

### 自定义图像尺寸

```bash
export IMAGE_SIZE="1024x1792"  # 竖向
# 或
export IMAGE_SIZE="1792x1024"  # 横向
```

### 自定义冷却时间

```bash
export COOLDOWN_MINUTES=5  # 5分钟冷却期
```

### 启用成本跟踪

（待实现）

---

**部署成功后**，你就可以开始使用自动插画配图生成skill了！

祝使用愉快！
