import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: resolve(__dirname, '../.env') });

const taskId = 'task_01KMTBXMXPWJSW92KVKNSYCJ4E'; // 使用之前获取的任务ID
const apiKey = process.env.APIMART_API_KEY;

console.log(`查询任务状态: ${taskId}\n`);

const endpoints = [
  `https://api.apimart.ai/v1/images/generations/${taskId}`,
  `https://api.apimart.ai/v1/tasks/${taskId}`,
  `https://api.apimart.ai/v1/jobs/${taskId}`,
];

for (const endpoint of endpoints) {
  console.log(`尝试端点: ${endpoint.split('/').slice(-2).join('/')}`);

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    console.log(`  状态码: ${response.status}`);

    const data = await response.json();
    console.log(`  响应:`, JSON.stringify(data, null, 2));

    if (response.ok) {
      console.log('\n✅ 找到正确的端点！');
      break;
    }
  } catch (error) {
    console.log(`  错误: ${error.message}`);
  }

  console.log();
}
