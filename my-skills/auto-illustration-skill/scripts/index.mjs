/**
 * 主编排脚本
 * 整合所有模块，实现完整的配图生成流程
 */

import { resolve, dirname, basename } from 'path';
import { existsSync } from 'fs';
import { createFileWatcher } from './file-watcher.mjs';
import { analyzeArticle } from './analyze-article.mjs';
import { generateAllPrompts } from './generate-prompt.mjs';
import { generateAndSaveImages } from './call-api.mjs';
import { runUserInteractionFlow } from './user-interaction.mjs';
import { initCooldownManager } from './cooldown-manager.mjs';

/**
 * 主流程：为文章生成配图
 * @param {string} filePath - 文章文件路径
 * @param {Object} options - 选项
 * @returns {Promise<Object>} 生成结果
 */
export async function generateIllustrationsForArticle(filePath, options = {}) {
  const {
    askUserQuestion = null,
    aiClient = null,
    useAI = false,
    onProgress = null,
  } = options;

  try {
    console.log('\n=== 开始配图生成流程 ===');
    console.log(`文章: ${filePath}`);

    // 1. 分析文章
    console.log('\n[1/4] 分析文章...');
    const analysisResult = await analyzeArticle(filePath, {
      useAI,
      aiClient,
    });

    if (!analysisResult.success) {
      throw new Error('文章分析失败');
    }

    console.log(`✓ 文章长度: ${analysisResult.length} 字符`);
    console.log(`✓ 生成策略: ${analysisResult.description}`);
    console.log(`✓ 图像数量: ${analysisResult.imageCount}`);
    console.log(`✓ 分析方法: ${analysisResult.method}`);

    // 2. 生成提示词
    console.log('\n[2/4] 生成AI提示词...');
    const promptResult = await generateAllPrompts(analysisResult, {
      useAI,
      aiClient,
    });

    if (!promptResult.success) {
      throw new Error('提示词生成失败');
    }

    console.log(`✓ 生成方法: ${promptResult.method}`);
    console.log(`✓ 提示词数量: ${promptResult.count}`);

    // 3. 用户交互
    console.log('\n[3/4] 等待用户确认...');
    const interactionResult = await runUserInteractionFlow(
      {
        filePath,
        title: basename(filePath),
        imageCount: promptResult.count,
      },
      {
        askUserQuestion,
        onConfirm: async () => {
          // 4. 生成并保存图像
          console.log('\n[4/4] 生成图像...');

          const outputDir = dirname(filePath);
          const baseFileName = basename(filePath, '.md');

          const imageResult = await generateAndSaveImages(
            promptResult.prompts,
            outputDir,
            baseFileName,
            {
              size: '1:1',
              resolution: '1K',
              onProgress: (progress) => {
                if (onProgress) {
                  onProgress(progress);
                }

                if (progress.status === 'generating') {
                  console.log(`  正在生成第 ${progress.current}/${progress.total} 张图像...`);
                } else if (progress.status === 'completed') {
                  console.log(`  ✓ 第 ${progress.current}/${progress.total} 张图像生成完成`);
                }
              },
            }
          );

          return imageResult;
        },
      }
    );

    return interactionResult;
  } catch (error) {
    console.error('\n✗ 配图生成失败:', error.message);

    return {
      success: false,
      error: error.message,
      filePath,
    };
  }
}

/**
 * 启动文件监控
 * @param {Object} options - 选项
 * @returns {Object} 监控器对象
 */
export function startIllustrationWatcher(options = {}) {
  const {
    watchPath = process.cwd(),
    askUserQuestion = null,
    aiClient = null,
    useAI = false,
  } = options;

  // 初始化冷却管理器
  initCooldownManager();

  // 创建文件监控器
  const watcher = createFileWatcher({
    watchPath,
    filter: (path) => path.endsWith('.md'),
    stableWindowMs: 5000,
    onFileReady: async (filePath) => {
      console.log(`\n📄 检测到文章完成: ${filePath}`);

      // 生成配图
      await generateIllustrationsForArticle(filePath, {
        askUserQuestion,
        aiClient,
        useAI,
      });
    },
    onError: (error) => {
      console.error('文件监控错误:', error);
    },
  });

  // 启动监控
  watcher.start();

  console.log(`\n🎨 自动插画配图生成skill已启动`);
  console.log(`📁 监控路径: ${watchPath}`);
  console.log(`⏱️  稳定窗口: 5秒`);
  console.log(`⏰ 冷却时间: 10分钟`);

  return watcher;
}

/**
 * CLI入口
 */
export async function runCLI(argv = process.argv) {
  const args = argv.slice(2);

  if (args.length === 0) {
    console.log(`
用法:
  node index.mjs <article.md>        # 为指定文章生成配图
  node index.mjs --watch [path]      # 启动文件监控模式

选项:
  --ai                              # 使用AI语义分析和提示词生成
  --no-ask                          # 跳过用户确认（仅用于测试）

示例:
  node index.mjs ./my-article.md
  node index.mjs --watch ./articles
  node index.mjs ./my-article.md --ai
`);
    process.exit(0);
  }

  const filePath = args[0];
  const useAI = args.includes('--ai');
  const skipAsk = args.includes('--no-ask');

  // 检查文件是否存在
  if (!existsSync(filePath)) {
    console.error(`文件不存在: ${filePath}`);
    process.exit(1);
  }

  // 检查是否为监控模式
  if (args.includes('--watch') || args[0] === '--watch') {
    const watchPath = args[1] || process.cwd();

    startIllustrationWatcher({
      watchPath,
      askUserQuestion: skipAsk ? null : globalThis.AskUserQuestion,
      useAI,
    });

    // 保持运行
    console.log('\n按 Ctrl+C 停止监控...\n');
    return;
  }

  // 单文件模式
  const result = await generateIllustrationsForArticle(filePath, {
    askUserQuestion: skipAsk ? null : globalThis.AskUserQuestion,
    useAI,
  });

  // 输出结果
  if (result.success) {
    console.log('\n✓ 配图生成完成!');
    console.log(`成功: ${result.successCount} 张`);
    console.log(`失败: ${result.failedCount} 张`);

    if (result.savedFiles && result.savedFiles.length > 0) {
      console.log('\n生成的文件:');
      for (const file of result.savedFiles) {
        console.log(`  - ${file.fileName}`);
      }
    }
  } else {
    console.log('\n✗ 配图生成失败');
    console.log(result.error || '未知错误');
  }
}

// 直接运行时执行CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  runCLI();
}

export default generateIllustrationsForArticle;
