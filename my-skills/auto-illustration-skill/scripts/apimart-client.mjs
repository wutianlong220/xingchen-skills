/**
 * APIMart API客户端
 * 直接使用fetch调用APIMart API
 */

import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 加载.env文件
const envPath = resolve(__dirname, '../.env');
config({ path: envPath });

/**
 * APIMart API配置
 */
const APIMART_CONFIG = {
  baseURL: 'https://api.apimart.ai/v1',
  model: 'gemini-3-pro-image-preview',
};

/**
 * 提交图像生成任务
 * @param {string} prompt - 提示词
 * @param {Object} options - 选项
 * @returns {Promise<string>} 任务ID
 */
export async function submitImageGeneration(prompt, options = {}) {
  const {
    size = '1:1',
    resolution = '1K',
    n = 1,
    model = APIMART_CONFIG.model,
    apiKey = process.env.APIMART_API_KEY,
  } = options;

  if (!apiKey) {
    throw new Error('APIMART_API_KEY 未设置');
  }

  const url = `${APIMART_CONFIG.baseURL}/images/generations`;

  const payload = {
    model,
    prompt,
    size,
    n,
    resolution,
  };

  console.log(`  提交任务到 ${model}...`);
  console.log(`  参数: ${size}, ${resolution}`);

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || `API错误: ${response.status}`);
  }

  if (data.code === 200 && data.data && data.data[0] && data.data[0].task_id) {
    return data.data[0].task_id;
  }

  throw new Error('未知的响应格式');
}

/**
 * 轮询任务直到完成
 * @param {string} taskId - 任务ID
 * @param {Object} options - 选项
 * @returns {Promise<string>} 图像URL
 */
export async function pollTaskUntilComplete(taskId, options = {}) {
  const {
    maxAttempts = 60,  // 最多轮询60次
    interval = 5000,    // 每5秒轮询一次
  } = options;

  console.log(`  任务ID: ${taskId}`);
  console.log(`  等待图像生成...`);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(`${APIMART_CONFIG.baseURL}/tasks/${taskId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${process.env.APIMART_API_KEY}`,
        },
      });

      const data = await response.json();

      if (!response.ok || data.code !== 200) {
        throw new Error(`任务查询失败: ${response.status}`);
      }

      const taskData = data.data;

      // 任务完成
      if (taskData.status === 'completed') {
        console.log(`  ✓ 任务完成 (第${attempt}次检查, 用时${taskData.actual_time}秒)`);

        // 提取图像URL
        if (taskData.result?.images?.[0]?.url?.[0]) {
          return taskData.result.images[0].url[0];
        }

        throw new Error('任务完成但未找到图像URL');
      }

      // 任务失败
      if (taskData.status === 'failed') {
        throw new Error(taskData.error || '任务失败');
      }

      // 任务仍在处理中（pending或processing）
      if (attempt % 6 === 0) {  // 每30秒输出一次
        console.log(`  正在处理... 进度: ${taskData.progress}% (${attempt}/${maxAttempts})`);
      }

      // 等待后再次轮询
      await new Promise(resolve => setTimeout(resolve, interval));

    } catch (error) {
      if (attempt === maxAttempts) {
        throw error;
      }
      // 网络错误，继续轮询
      console.log(`  轮询错误，重试中... (${attempt}/${maxAttempts})`);
      await new Promise(resolve => setTimeout(resolve, interval));
    }
  }

  throw new Error('任务超时');
}

/**
 * 生成图像（完整流程）
 * @param {string} prompt - 提示词
 * @param {Object} options - 选项
 * @returns {Promise<string>} 图像URL
 */
export async function generateImage(prompt, options = {}) {
  const {
    retryCount = 0,
    maxRetries = 1,
    retryDelay = 1000,
    ...generationOptions
  } = options;

  try {
    // 1. 提交任务
    const taskId = await submitImageGeneration(prompt, generationOptions);

    // 2. 轮询任务状态
    const imageUrl = await pollTaskUntilComplete(taskId, {
      maxAttempts: 60,
      interval: 5000,
    });

    return imageUrl;
  } catch (error) {
    const errorType = classifyAPIError(error);

    // 如果是可重试的错误且未达到最大重试次数
    if (
      retryCount < maxRetries &&
      (errorType === 'network' || errorType === 'rate_limit')
    ) {
      console.log(`API调用失败，${retryDelay}ms后重试 (${retryCount + 1}/${maxRetries})...`);

      await new Promise(resolve => setTimeout(resolve, retryDelay));

      return generateImage(prompt, {
        ...options,
        retryCount: retryCount + 1,
      });
    }

    throw error;
  }
}

/**
 * 分类API错误
 * @param {Error} error - 错误对象
 * @returns {string} 错误类型
 */
export function classifyAPIError(error) {
  const message = error.message?.toLowerCase() || '';

  if (message.includes('network') || message.includes('timeout') || message.includes('fetch')) {
    return 'network';
  }

  if (message.includes('rate limit') || message.includes('too many requests')) {
    return 'rate_limit';
  }

  if (message.includes('authentication') || message.includes('unauthorized')) {
    return 'auth';
  }

  if (message.includes('payment') || message.includes('余额')) {
    return 'quota';
  }

  return 'unknown';
}

export default generateImage;

/**
 * 获取用户友好的错误消息
 * @param {string} errorType - 错误类型
 * @returns {Object} 错误信息（包含消息和建议）
 */
export function getErrorMessage(errorType) {
  const messages = {
    'network': {
      message: '网络连接失败',
      suggestion: '请检查网络连接后重试',
    },
    'auth': {
      message: 'API密钥无效',
      suggestion: '请检查APIMART_API_KEY环境变量是否正确设置',
    },
    'quota': {
      message: 'API配额已用尽',
      suggestion: '请检查APIMart账户余额或升级套餐',
    },
    'rate_limit': {
      message: 'API调用过于频繁',
      suggestion: '请稍等片刻后再试',
    },
    'unknown': {
      message: '未知错误',
      suggestion: '请稍后重试或联系支持',
    },
  };

  return messages[errorType] || messages['unknown'];
}

/**
 * 下载图像
 * @param {string} url - 图像URL
 * @returns {Promise<Buffer>} 图像数据
 */
export async function downloadImage(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`图像下载失败：${response.status} ${response.statusText}`);
  }

  return Buffer.from(await response.arrayBuffer());
}

/**
 * 保存图像到本地
 * @param {Buffer} imageData - 图像数据
 * @param {string} filePath - 保存路径
 * @returns {Promise<string>} 保存的文件路径
 */
export async function saveImage(imageData, filePath) {
  const { writeFile } = await import('fs/promises');
  await writeFile(filePath, imageData);
  return filePath;
}

/**
 * 并发生成多个图像
 * @param {Array<string>} prompts - 提示词数组
 * @param {Object} options - 选项
 * @returns {Promise<Array<Object>>} 生成结果数组
 */
export async function generateImagesConcurrently(prompts, options = {}) {
  const {
    onProgress = null,
    ...generateOptions
  } = options;

  const results = [];

  // 使用Promise.all并发生成
  const promises = prompts.map(async (prompt, index) => {
    try {
      // 报告进度
      if (onProgress) {
        onProgress({
          current: index + 1,
          total: prompts.length,
          status: 'generating',
          prompt: prompt.slice(0, 100) + '...',
        });
      }

      // 生成图像
      const imageUrl = await generateImage(prompt, generateOptions);

      // 报告进度
      if (onProgress) {
        onProgress({
          current: index + 1,
          total: prompts.length,
          status: 'completed',
          imageUrl,
        });
      }

      // 下载图像
      const imageData = await downloadImage(imageUrl);

      return {
        success: true,
        index: index + 1,
        prompt,
        imageUrl,
        imageData,
      };
    } catch (error) {
      // 单个图像生成失败不影响其他图像
      console.error(`图像 ${index + 1} 生成失败：`, error.message);

      return {
        success: false,
        index: index + 1,
        prompt,
        error: error.message,
      };
    }
  });

  const generatedResults = await Promise.all(promises);

  // 分类成功和失败的结果
  const successResults = [];
  const failedResults = [];

  for (const result of generatedResults) {
    if (result.success) {
      successResults.push(result);
    } else {
      failedResults.push(result);
    }
  }

  return {
    total: prompts.length,
    successCount: successResults.length,
    failedCount: failedResults.length,
    results: generatedResults,
    successResults,
    failedResults,
  };
}

/**
 * 主函数：生成图像并保存
 * @param {Array<string>} prompts - 提示词数组
 * @param {string} outputDir - 输出目录
 * @param {string} baseFileName - 基础文件名
 * @param {Object} options - 选项
 * @returns {Promise<Object>} 生成结果
 */
export async function generateAndSaveImages(prompts, outputDir, baseFileName, options = {}) {
  const {
    onProgress = null,
    filePrefix = 'illustration',
    ...generateOptions
  } = options;

  // 并发生成图像
  const generationResult = await generateImagesConcurrently(prompts, {
    onProgress,
    ...generateOptions,
  });

  // 保存成功的图像
  const savedFiles = [];
  const { resolve } = await import('path');

  for (const result of generationResult.successResults) {
    try {
      // 生成文件名
      const fileName = `${baseFileName}-${filePrefix}-${result.index}.png`;
      const filePath = resolve(outputDir, fileName);

      // 保存图像
      await saveImage(result.imageData, filePath);

      savedFiles.push({
        index: result.index,
        filePath,
        fileName,
      });

      console.log(`✓ 图像 ${result.index} 已保存：${filePath}`);
    } catch (error) {
      console.error(`图像 ${result.index} 保存失败：`, error.message);

      // 更新结果为保存失败
      result.saveError = error.message;
      result.success = false;
    }
  }

  return {
    ...generationResult,
    savedFiles,
    successCount: savedFiles.length,
    failedCount: generationResult.total - savedFiles.length,
  };
}
