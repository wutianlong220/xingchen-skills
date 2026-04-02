/**
 * 主编排器（阶段1：内容生成，阶段2：微信发布）
 * 流程：关键词 → 搜索 → 文章 → 配图 → 上传 → 发布
 */

import { ExaClient, TavilyClient, NewsAggregator } from './data-collection.mjs';
import { GLMClient } from './article-writer.mjs';
import { extractImagePrompts } from './generate-prompt.mjs';
import { generateAndSaveImages } from './apimart-client.mjs';
import { ArticlePublisher, MediaUploader } from './wechat-integration.mjs';
import { MarkdownConverter } from './markdown-converter.mjs';
import { resolve } from 'path';
import { mkdir } from 'fs/promises';
import { existsSync } from 'fs';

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
 * 阶段2：微信发布流水线
 * @param {string} articlePath - 文章文件路径
 * @returns {Promise<Object>} 发布结果
 */
export async function stage2WechatPublish(articlePath) {
  console.log('\n=== 阶段2：微信发布 ===');

  // 读取文章
  const { readFile, writeFile } = await import('fs/promises');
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

  // 摘要限制在80字符（微信限制128字符，留出余量）
  const summary = plainText.slice(0, 80).trim() + (plainText.length > 80 ? '...' : '');

  // 使用第一张图片作为封面
  const thumbMediaId = Object.keys(imageMapping).length > 0 ? imageMapping['illustration-1'].media_id : '';

  const articleData = {
    title,
    author: '星辰记事本',
    content: htmlContent,
    summary,
    thumbMediaId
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

/**
 * CLI入口
 */
export async function runCLI(argv = process.argv) {
  const args = argv.slice(2);

  if (args.length === 0) {
    console.log(`
AI 内容创作和发布流水线 - 完整流程

用法:
  node scripts/index.mjs <关键词>     # 端到端：关键词 → 文章 → 配图 → 草稿箱

示例:
  node scripts/index.mjs "Claude 4.6 发布"
  node scripts/index.mjs "量子计算最新进展"
`);
    process.exit(0);
  }

  const keyword = args.join(' ');

  try {
    // 阶段1：内容生成
    const stage1Result = await stage1ContentGeneration(keyword);

    // 阶段2：微信发布
    const stage2Result = await stage2WechatPublish(stage1Result.articlePath);

    console.log('\n' + '='.repeat(50));
    console.log('\n✅ 完整流程测试通过！');
    console.log('\n总结:');
    console.log(`- 文章: ${stage1Result.article.title}`);
    console.log(`- 配图: ${stage1Result.images.successCount}/${stage1Result.images.successCount + stage1Result.images.failedCount}`);
    console.log(`- 草稿箱 media_id: ${stage2Result.media_id}`);
    console.log('\n请到微信公众号后台查看草稿箱中的文章。');

  } catch (error) {
    console.error('\n❌ 流程失败:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// 直接运行时执行CLI
if (import.meta.url === `file://${process.argv[1]}`) {
  runCLI();
}

export default stage1ContentGeneration;
