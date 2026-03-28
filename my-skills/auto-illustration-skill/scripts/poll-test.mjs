import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: resolve(__dirname, '../.env') });

const taskId = 'task_01KMTCQY04KH6AQTHT471CG95C';
const apiKey = process.env.APIMART_API_KEY;

console.log(`轮询任务状态: ${taskId}\n`);

for (let i = 1; i <= 30; i++) {
  await new Promise(resolve => setTimeout(resolve, 5000));

  const response = await fetch(`https://api.apimart.ai/v1/tasks/${taskId}`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
    },
  });

  const data = await response.json();

  console.log(`[${i}] 状态: ${data.data.status}, 进度: ${data.data.progress}%`);

  if (data.data.status === 'completed') {
    console.log('\n✅ 任务完成！');
    console.log('完整响应:', JSON.stringify(data, null, 2));

    if (data.data.result) {
      console.log('\n图像URL:', data.data.result.url || data.data.result);
    }

    break;
  }

  if (data.data.status === 'failed') {
    console.log('\n❌ 任务失败');
    console.log('错误:', data.data.error);
    break;
  }
}
