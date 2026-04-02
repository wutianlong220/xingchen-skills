import { stage1ContentGeneration, stage2WechatPublish } from './index.mjs';

const TEST_KEYWORDS = [
  'Claude 4.6 发布',
  '量子计算最新进展',
  'AI Agent 应用实践'
];

async function testMultipleKeywords() {
  const results = [];

  for (let i = 0; i < TEST_KEYWORDS.length; i++) {
    const keyword = TEST_KEYWORDS[i];
    console.log(`\n${'='.repeat(60)}`);
    console.log(`测试 ${i + 1}/${TEST_KEYWORDS.length}: ${keyword}`);
    console.log('='.repeat(60));

    try {
      // 阶段1：内容生成
      const stage1Result = await stage1ContentGeneration(keyword);

      // 阶段2：微信发布
      const stage2Result = await stage2WechatPublish(stage1Result.articlePath);

      results.push({
        keyword,
        success: true,
        article: stage1Result.article.title,
        images: `${stage1Result.images.successCount}/${stage1Result.images.successCount + stage1Result.images.failedCount}`,
        media_id: stage2Result.media_id
      });

      console.log(`\n✅ ${keyword} 测试成功`);

    } catch (error) {
      console.error(`\n❌ ${keyword} 测试失败:`, error.message);
      results.push({
        keyword,
        success: false,
        error: error.message
      });
    }
  }

  // 打印总结
  console.log('\n\n' + '='.repeat(60));
  console.log('📊 多关键词测试总结');
  console.log('='.repeat(60));

  const successCount = results.filter(r => r.success).length;
  console.log(`\n成功: ${successCount}/${results.length}`);

  results.forEach((result, index) => {
    console.log(`\n${index + 1}. ${result.keyword}`);
    if (result.success) {
      console.log(`   ✅ 成功`);
      console.log(`   文章: ${result.article}`);
      console.log(`   配图: ${result.images}`);
      console.log(`   media_id: ${result.media_id}`);
    } else {
      console.log(`   ❌ 失败: ${result.error}`);
    }
  });

  console.log('\n\n请到微信公众号后台查看所有生成的草稿。');
}

async function testSingleKeyword() {
  const keyword = 'GPT-5 发布传闻';

  try {
    console.log('\n🚀 开始端到端测试\n');
    console.log(`关键词: ${keyword}`);
    console.log('='.repeat(50));

    // 阶段1：内容生成
    const stage1Result = await stage1ContentGeneration(keyword);

    // 阶段2：微信发布
    const stage2Result = await stage2WechatPublish(stage1Result.articlePath);

    console.log('\n' + '='.repeat(50));
    console.log('\n✅ 端到端测试完成！');

    console.log('\n总结:');
    console.log(`- 文章: ${stage1Result.article.title}`);
    console.log(`- 配图: ${stage1Result.images.successCount}/${stage1Result.images.successCount + stage1Result.images.failedCount}`);
    console.log(`- 草稿箱 media_id: ${stage2Result.media_id}`);

    console.log('\n请到微信公众号后台查看草稿箱中的文章。');

  } catch (error) {
    console.error('\n❌ 端到端测试失败:', error.message);
    console.error(error.stack);
  }
}

// 根据命令行参数选择测试模式
const args = process.argv.slice(2);
if (args.includes('--multi')) {
  testMultipleKeywords();
} else {
  testSingleKeyword();
}
