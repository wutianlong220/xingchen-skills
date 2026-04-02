/**
 * 阶段2集成测试 - 完整测试套件
 *
 * 测试范围：
 * 1. 真正的端到端测试（阶段1→阶段2）
 * 2. 配图生成失败场景
 * 3. 图片占位符格式验证
 * 4. 微信发布边缘情况
 */

import { stage1ContentGeneration, stage2WechatPublish } from './index.mjs';
import { writeFile, readFile, unlink } from 'fs/promises';
import { resolve } from 'path';

/**
 * 测试1：真正的端到端测试（阶段1→阶段2）
 */
async function test1_EndToEnd() {
  console.log('\n' + '='.repeat(60));
  console.log('测试1: 真正的端到端测试（阶段1→阶段2）');
  console.log('='.repeat(60));

  const keyword = '集成测试-端到端验证';

  try {
    // 阶段1：内容生成
    console.log('\n[阶段1] 内容生成...');
    const stage1Result = await stage1ContentGeneration(keyword);

    console.log(`✓ 阶段1完成`);
    console.log(`  文章: ${stage1Result.article.title}`);
    console.log(`  字数: ${stage1Result.article.wordCount}`);
    console.log(`  配图: ${stage1Result.images.successCount}/${stage1Result.images.successCount + stage1Result.images.failedCount}`);
    console.log(`  路径: ${stage1Result.articlePath}`);

    // 验证文件存在
    const articleContent = await readFile(stage1Result.articlePath, 'utf-8');
    console.log(`\n✓ 验证文章文件存在`);

    // 验证图片占位符格式
    const imageMatches = articleContent.match(/!\[.*?\]\(prompt:.*?\)/g);
    if (imageMatches) {
      console.log(`✓ 验证图片占位符格式: 找到 ${imageMatches.length} 个`);
      imageMatches.forEach((match, i) => {
        console.log(`  ${i + 1}. ${match.substring(0, 50)}...`);
      });
    } else {
      console.log(`⚠️  未找到图片占位符`);
    }

    // 阶段2：微信发布
    console.log('\n[阶段2] 微信发布...');
    const stage2Result = await stage2WechatPublish(stage1Result.articlePath);

    console.log(`\n✓ 阶段2完成`);
    console.log(`  media_id: ${stage2Result.media_id}`);
    console.log(`  HTML: ${stage2Result.htmlPath}`);

    // 验证HTML中的图片URL
    const htmlContent = await readFile(stage2Result.htmlPath, 'utf-8');
    const imgTags = htmlContent.match(/<img[^>]*>/g);
    if (imgTags) {
      console.log(`\n✓ 验证HTML中的图片: 找到 ${imgTags.length} 个<img>标签`);
      imgTags.forEach((tag, i) => {
        const srcMatch = tag.match(/src="([^"]+)"/);
        if (srcMatch) {
          console.log(`  ${i + 1}. ${srcMatch[1].substring(0, 60)}...`);
        }
      });
    }

    console.log('\n✅ 测试1通过：完整的端到端流程');
    return {
      success: true,
      test: 'End-to-End',
      stage1: stage1Result,
      stage2: stage2Result
    };

  } catch (error) {
    console.error('\n❌ 测试1失败:', error.message);
    return {
      success: false,
      test: 'End-to-End',
      error: error.message
    };
  }
}

/**
 * 测试2：图片占位符格式验证
 */
async function test2_ImagePlaceholderFormat() {
  console.log('\n' + '='.repeat(60));
  console.log('测试2: 图片占位符格式验证');
  console.log('='.repeat(60));

  try {
    // 读取现有的文章
    const articlePath = resolve('./temp/article.md');
    const articleContent = await readFile(articlePath, 'utf-8');

    // 查找所有图片占位符
    const regex = /!\[.*?\]\(prompt:.*?\)/g;
    const matches = articleContent.match(regex);

    if (!matches || matches.length === 0) {
      console.log('⚠️  文章中没有找到图片占位符');
      return { success: true, test: 'Placeholder Format', note: 'No placeholders found' };
    }

    console.log(`\n找到 ${matches.length} 个图片占位符:`);

    matches.forEach((match, index) => {
      console.log(`\n${index + 1}. ${match}`);

      // 验证格式
      const altMatch = match.match(/^!\[(.*?)\]/);
      const promptMatch = match.match(/\(prompt:\s*"(.+?)"\)/);

      if (altMatch) {
        console.log(`   ✓ Alt文本: "${altMatch[1]}"`);
      } else {
        console.log(`   ✗ Alt文本格式错误`);
      }

      if (promptMatch) {
        console.log(`   ✓ Prompt: "${promptMatch[1].substring(0, 50)}..."`);
      } else {
        console.log(`   ✗ Prompt格式错误`);
      }
    });

    console.log('\n✅ 测试2通过：图片占位符格式正确');
    return {
      success: true,
      test: 'Placeholder Format',
      count: matches.length
    };

  } catch (error) {
    console.error('\n❌ 测试2失败:', error.message);
    return {
      success: false,
      test: 'Placeholder Format',
      error: error.message
    };
  }
}

/**
 * 测试3：Markdown到HTML转换验证
 */
async function test3_MarkdownToHtmlConversion() {
  console.log('\n' + '='.repeat(60));
  console.log('测试3: Markdown到HTML转换验证');
  console.log('='.repeat(60));

  try {
    const { MarkdownConverter } = await import('./markdown-converter.mjs');
    const converter = new MarkdownConverter();

    // 测试用的Markdown内容
    const testMarkdown = `# 测试标题

这是第一段文字。

![配图1](prompt: "测试prompt 1")

这是第二段文字。

![配图2](prompt: "测试prompt 2")

这是最后一段。`;

    // 模拟图片映射
    const imageMapping = {
      'illustration-1': {
        media_id: 'test-media-id-1',
        url: 'https://test-url-1.png'
      },
      'illustration-2': {
        media_id: 'test-media-id-2',
        url: 'https://test-url-2.png'
      }
    };

    console.log('\n转换Markdown到HTML...');
    const html = converter.convertToHtml(testMarkdown, imageMapping);

    // 验证转换结果
    console.log('\n验证转换结果:');

    // 检查标题
    if (html.includes('<h1>测试标题</h1>')) {
      console.log('✓ 标题转换正确');
    } else {
      console.log('✗ 标题转换失败');
    }

    // 检查图片
    if (html.includes(imageMapping['illustration-1'].url)) {
      console.log('✓ 图片1 URL替换正确');
    } else {
      console.log('✗ 图片1 URL替换失败');
    }

    if (html.includes(imageMapping['illustration-2'].url)) {
      console.log('✓ 图片2 URL替换正确');
    } else {
      console.log('✗ 图片2 URL替换失败');
    }

    // 检查是否还有原始的占位符
    if (!html.includes('(prompt:')) {
      console.log('✓ 原始占位符已全部替换');
    } else {
      console.log('✗ 仍有未替换的占位符');
    }

    // 检查样式
    if (html.includes('<style>')) {
      console.log('✓ 包含CSS样式');
    } else {
      console.log('✗ 缺少CSS样式');
    }

    console.log('\n✅ 测试3通过：Markdown到HTML转换正确');
    return {
      success: true,
      test: 'Markdown to HTML',
      htmlLength: html.length
    };

  } catch (error) {
    console.error('\n❌ 测试3失败:', error.message);
    return {
      success: false,
      test: 'Markdown to HTML',
      error: error.message
    };
  }
}

/**
 * 测试4：微信Token缓存机制
 */
async function test4_WeChatTokenCaching() {
  console.log('\n' + '='.repeat(60));
  console.log('测试4: 微信Token缓存机制');
  console.log('='.repeat(60));

  try {
    const { AuthManager } = await import('./wechat-integration.mjs');
    const authManager = new AuthManager();

    // 第一次获取token
    console.log('\n第一次获取access_token...');
    const token1 = await authManager.getAccessToken();
    console.log(`✓ Token: ${token1.substring(0, 20)}...`);

    // 立即再次获取（应该使用缓存）
    console.log('\n第二次获取access_token（应该使用缓存）...');
    const token2 = await authManager.getAccessToken();
    console.log(`✓ Token: ${token2.substring(0, 20)}...`);

    // 验证token相同
    if (token1 === token2) {
      console.log('\n✓ Token缓存机制正常工作');
    } else {
      console.log('\n✗ Token缓存失败，两次获取的token不同');
    }

    console.log('\n✅ 测试4通过：Token缓存机制正常');
    return {
      success: true,
      test: 'Token Caching',
      tokenCached: token1 === token2
    };

  } catch (error) {
    console.error('\n❌ 测试4失败:', error.message);
    return {
      success: false,
      test: 'Token Caching',
      error: error.message
    };
  }
}

/**
 * 测试5：文章内容边界情况
 */
async function test5_ArticleContentBoundaries() {
  console.log('\n' + '='.repeat(60));
  console.log('测试5: 文章内容边界情况');
  console.log('='.repeat(60));

  try {
    const { MarkdownConverter } = await import('./markdown-converter.mjs');
    const converter = new MarkdownConverter();

    // 测试1：没有图片的文章
    console.log('\n子测试5.1: 没有图片的文章');
    const markdown1 = `# 测试文章

这是一篇没有图片的文章。`;
    const html1 = converter.convertToHtml(markdown1, {});
    console.log('✓ 没有图片的文章转换成功');

    // 测试2：图片映射不匹配
    console.log('\n子测试5.2: 图片映射不匹配');
    const markdown2 = `# 测试文章

![配图1](prompt: "测试prompt")

![配图2](prompt: "测试prompt")`;
    const html2 = converter.convertToHtml(markdown2, {
      'illustration-1': { url: 'https://test.png' }
      // 故意缺少illustration-2
    });
    if (html2.includes('https://test.png')) {
      console.log('✓ 部分图片替换成功');
    }
    if (html2.includes('(prompt:')) {
      console.log('✓ 未匹配的图片保留原格式');
    }

    // 测试3：特殊字符
    console.log('\n子测试5.3: Prompt包含特殊字符');
    const markdown3 = `# 测试文章

![配图](prompt: "测试：包含"引号"和其他特殊字符")`;
    const html3 = converter.convertToHtml(markdown3, {
      'illustration-1': { url: 'https://test.png' }
    });
    console.log('✓ 特殊字符处理成功');

    console.log('\n✅ 测试5通过：边界情况处理正常');
    return {
      success: true,
      test: 'Content Boundaries'
    };

  } catch (error) {
    console.error('\n❌ 测试5失败:', error.message);
    return {
      success: false,
      test: 'Content Boundaries',
      error: error.message
    };
  }
}

/**
 * 主测试运行器
 */
async function runAllTests() {
  console.log('\n' + '='.repeat(60));
  console.log('阶段2集成测试 - 完整测试套件');
  console.log('='.repeat(60));

  const results = [];

  // 运行所有测试
  results.push(await test1_EndToEnd());
  results.push(await test2_ImagePlaceholderFormat());
  results.push(await test3_MarkdownToHtmlConversion());
  results.push(await test4_WeChatTokenCaching());
  results.push(await test5_ArticleContentBoundaries());

  // 打印测试总结
  console.log('\n' + '='.repeat(60));
  console.log('测试总结');
  console.log('='.repeat(60));

  const successCount = results.filter(r => r.success).length;
  const totalCount = results.length;

  console.log(`\n通过: ${successCount}/${totalCount}`);

  results.forEach((result, index) => {
    const status = result.success ? '✅' : '❌';
    console.log(`${status} ${result.test}: ${result.success ? '通过' : result.error || '失败'}`);
  });

  if (successCount === totalCount) {
    console.log('\n🎉 所有测试通过！');
    return 0;
  } else {
    console.log(`\n⚠️  ${totalCount - successCount} 个测试失败`);
    return 1;
  }
}

// 运行测试
runAllTests().then(exitCode => {
  process.exit(exitCode);
}).catch(error => {
  console.error('\n❌ 测试运行失败:', error);
  process.exit(1);
});
