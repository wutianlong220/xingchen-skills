/**
 * 主编排器（阶段1：内容生成）
 * 流程：关键词 → 搜索 → 文章 → 配图
 */

import { ExaClient, TavilyClient, NewsAggregator } from './data-collection.mjs';
import { GLMClient } from './article-writer.mjs';
import { extractImagePrompts } from './generate-prompt.mjs';
import { generateAndSaveImages } from './apimart-client.mjs';
import { resolve } from 'path';
import { mkdir } from 'fs/promises';

/**
 * 阶段1：内容生成流水线
 * @param {string} keyword - 搜索关键词
 * @returns {Promise<Object>} 生成结果
 */
export async function stage1ContentGeneration(keyword) {
  console.log('\n=== 阶段1：内容生成 ===');
  console.log(`关键词: ${keyword}\n`);

  // 确保temp目录存在
  await mkdir('./temp', { recursive: true });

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

  let imageResult;
  try {
    imageResult = await generateAndSaveImages(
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
  } catch (error) {
    console.log(`\n⚠️  配图生成遇到问题: ${error.message}`);
    console.log('继续执行...\n');
    imageResult = { successCount: 0, failedCount: prompts.length };
  }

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

/**
 * CLI入口
 */
export async function runCLI(argv = process.argv) {
  const args = argv.slice(2);

  if (args.length === 0) {
    console.log(`
AI 内容创作和发布流水线 - 阶段1

用法:
  node scripts/index.mjs <关键词>     # 为指定关键词生成文章和配图

示例:
  node scripts/index.mjs "Claude 4.6 发布"
  node scripts/index.mjs "量子计算最新进展"
`);
    process.exit(0);
  }

  const keyword = args.join(' ');

  try {
    const result = await stage1ContentGeneration(keyword);

    console.log('\n=== 阶段1完成 ===');
    console.log(`文章标题: ${result.article.title}`);
    console.log(`文章字数: ${result.article.wordCount}`);
    console.log(`配图成功: ${result.images.successCount}`);
    console.log(`配图失败: ${result.images.failedCount}`);
    console.log(`文章文件: ${result.articlePath}`);

    console.log('\n✅ 阶段1测试通过！');
  } catch (error) {
    console.error('\n❌ 阶段1失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// 直接运行时执行CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  runCLI();
}

export default stage1ContentGeneration;
