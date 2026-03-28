/**
 * API测试脚本
 * 验证APIMart API配置是否正确
 */

import { generateImage } from './apimart-client.mjs';
import { writeFile } from 'fs/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 加载.env文件
const envPath = resolve(__dirname, '../.env');
config({ path: envPath });

async function testAPI() {
  console.log('\n=== APIMart API 测试 ===\n');

  // 1. 检查API密钥
  const apiKey = process.env.APIMART_API_KEY;
  if (!apiKey) {
    console.error('❌ APIMART_API_KEY 未设置');
    console.error('请在 .env 文件中设置 APIMART_API_KEY');
    process.exit(1);
  }

  console.log('✓ API密钥已配置');
  console.log(`  密钥预览: ${apiKey.slice(0, 10)}...${apiKey.slice(-4)}`);

  // 2. 测试图像生成
  console.log('\n测试图像生成...');
  console.log('模型: gemini-3-pro-image-preview');
  console.log('尺寸: 1:1');
  console.log('分辨率: 1K');

  const testPrompt = `一个温馨的居家办公场景插画。

画面内容：
- 舒适的居家办公环境
- 角色在电脑前专注但放松地工作
- 温暖的自然光线从窗户射入
- 绿植点缀，营造生机
- 简洁的桌面布置
- 整体色调温暖友好

风格要求：
- 手绘漫画/插画风格
- 温暖、友好的色调
- 故事驱动的场景表现
- 不写实，不赛博朋克
- 横向或方形构图
- 任何文字使用中文`;

  try {
    console.log('\n正在生成测试图像...');
    const imageUrl = await generateImage(testPrompt, {
      size: '1:1',
      resolution: '1K',
    });

    if (!imageUrl) {
      throw new Error('未返回图像URL');
    }

    console.log('\n✓ 图像生成成功！');
    console.log(`  图像URL: ${imageUrl.slice(0, 80)}...`);

    // 3. 下载图像
    console.log('\n下载图像...');
    const response = await fetch(imageUrl);
    const buffer = Buffer.from(await response.arrayBuffer());

    // 4. 保存图像
    const outputPath = resolve(__dirname, '../test-output.png');
    await writeFile(outputPath, buffer);

    console.log('✓ 图像保存成功！');
    console.log(`  保存路径: ${outputPath}`);

    // 5. 显示文件信息
    const { statSync } = await import('fs');
    const stats = statSync(outputPath);
    console.log(`  文件大小: ${(stats.size / 1024).toFixed(2)} KB`);

  } catch (error) {
    console.error('\n❌ 图像生成失败:');
    console.error(`  错误信息: ${error.message}`);
    console.error('\n可能的原因:');
    console.error('  1. API密钥无效或过期');
    console.error('  2. API配额不足');
    console.error('  3. 网络连接问题');
    console.error('  4. APIMart服务暂时不可用');
    console.error('\n建议:');
    console.error('  - 检查 .env 文件中的APIMART_API_KEY是否正确');
    console.error('  - 访问 https://apimart.ai 查看账户状态和配额');
    console.error('  - 检查网络连接');
    console.error('\n调试信息:');
    console.error(`  错误类型: ${error.name}`);
    console.error(`  错误堆栈: ${error.stack}`);
    process.exit(1);
  }

  console.log('\n=== 测试完成 ===');
  console.log('\n✅ 所有测试通过！skill配置正确，可以正常使用。\n');
}

// 运行测试
testAPI().catch(error => {
  console.error('\n❌ 测试过程中发生错误:');
  console.error(error);
  process.exit(1);
});
