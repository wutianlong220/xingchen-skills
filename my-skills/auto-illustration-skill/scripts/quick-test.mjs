import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: resolve(__dirname, '../.env') });

const apiKey = process.env.APIMART_API_KEY;

console.log('快速测试APIMart API\n');

// 1. 提交任务
console.log('1. 提交图像生成任务...');
const submitResponse = await fetch('https://api.apimart.ai/v1/images/generations', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'gemini-3-pro-image-preview',
    prompt: '一只可爱的小猫',
    size: '1:1',
    n: 1,
    resolution: '1K',
  }),
});

const submitData = await submitResponse.json();
console.log('提交响应:', JSON.stringify(submitData, null, 2));

if (!submitData.data || !submitData.data[0] || !submitData.data[0].task_id) {
  console.error('❌ 未获取到任务ID');
  process.exit(1);
}

const taskId = submitData.data[0].task_id;
console.log(`\n✓ 任务ID: ${taskId}`);

// 2. 等待几秒
console.log('\n2. 等待10秒...');
await new Promise(resolve => setTimeout(resolve, 10000));

// 3. 查询任务状态
console.log('\n3. 查询任务状态...');
const endpoints = [
  `https://api.apimart.ai/v1/images/generations/${taskId}`,
  `https://api.apimart.ai/v1/tasks/${taskId}`,
  `https://api.apimart.ai/v1/jobs/${taskId}`,
];

for (const endpoint of endpoints) {
  console.log(`\n尝试: ${endpoint.split('/').slice(-2).join('/')}`);

  try {
    const statusResponse = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    console.log(`  状态码: ${statusResponse.status}`);

    const statusData = await statusResponse.json();
    console.log(`  完整响应:`, JSON.stringify(statusData, null, 2));

    if (statusResponse.ok) {
      console.log('\n✅ 找到正确的端点！');
      break;
    }
  } catch (error) {
    console.log(`  错误: ${error.message}`);
  }
}

console.log('\n测试完成');
