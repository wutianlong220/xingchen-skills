/**
 * 用户交互模块
 * 处理用户确认询问和响应
 */

import { cooldownManager } from './cooldown-manager.mjs';

/**
 * 用户响应类型
 */
export const UserResponse = {
  CONFIRM: 'confirm',
  DECLINE: 'decline',
  TIMEOUT: 'timeout',
};

/**
 * 询问用户是否生成配图
 * @param {Object} articleInfo - 文章信息
 * @param {Object} askUserQuestion - AskUserQuestion工具
 * @returns {Promise<string>} 用户响应
 */
export async function askUserConfirmation(articleInfo, askUserQuestion) {
  const { filePath, title, imageCount } = articleInfo;

  // 检查冷却状态
  if (cooldownManager.isInCooldown(filePath)) {
    const remaining = cooldownManager.getRemainingCooldown(filePath);
    console.log(`文件在冷却期内，剩余 ${remaining} 秒`);

    return UserResponse.DECLINE;
  }

  try {
    // 使用AskUserQuestion工具询问用户
    const response = await askUserQuestion({
      questions: [
        {
          question: `检测到文章已完成："${title || filePath}"\n\n是否生成插画风格配图？\n预计生成 ${imageCount} 张配图`,
          header: '配图生成',
          options: [
            {
              label: '生成配图',
              description: `为文章生成 ${imageCount} 张插画风格配图`,
            },
            {
              label: '暂不生成',
              description: '跳过生成，10分钟内不再询问此文章',
            },
          ],
          multiSelect: false,
        },
      ],
    });

    // 处理用户响应
    const answer = Object.values(response.answers || {})[0];

    if (answer === '生成配图') {
      return UserResponse.CONFIRM;
    } else {
      // 记录拒绝时间戳
      await cooldownManager.recordRejection(filePath);
      return UserResponse.DECLINE;
    }
  } catch (error) {
    console.error('用户交互失败:', error.message);

    // 默认行为：不生成
    return UserResponse.DECLINE;
  }
}

/**
 * 处理用户确认响应
 * @param {Function} onConfirm - 确认回调
 * @returns {Promise<Object>} 处理结果
 */
export async function handleUserConfirmation(onConfirm) {
  try {
    console.log('用户确认生成配图...');

    // 执行确认回调
    const result = await onConfirm();

    return {
      success: true,
      result,
    };
  } catch (error) {
    console.error('执行生成失败:', error.message);

    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * 处理用户拒绝响应
 * @param {string} filePath - 文件路径
 * @returns {Promise<Object>} 处理结果
 */
export async function handleUserDecline(filePath) {
  const remaining = cooldownManager.getRemainingCooldown(filePath);

  console.log(`用户拒绝生成配图`);
  console.log(`冷却期: ${remaining} 秒`);

  return {
    success: true,
    message: '已跳过生成',
    cooldownRemaining: remaining,
  };
}

/**
 * 主交互流程
 * @param {Object} articleInfo - 文章信息
 * @param {Object} options - 选项
 * @returns {Promise<Object>} 交互结果
 */
export async function runUserInteractionFlow(articleInfo, options = {}) {
  const {
    askUserQuestion = null,
    onConfirm = null,
  } = options;

  // 如果没有AskUserQuestion工具，跳过询问
  if (!askUserQuestion) {
    console.log('未提供AskUserQuestion工具，跳过用户确认');

    if (onConfirm) {
      return await handleUserConfirmation(onConfirm);
    }

    return {
      success: false,
      error: '未提供确认回调',
    };
  }

  // 询问用户
  const response = await askUserConfirmation(articleInfo, askUserQuestion);

  // 处理响应
  switch (response) {
    case UserResponse.CONFIRM:
      if (onConfirm) {
        return await handleUserConfirmation(onConfirm);
      }
      return {
        success: false,
        error: '未提供确认回调',
      };

    case UserResponse.DECLINE:
      return await handleUserDecline(articleInfo.filePath);

    default:
      return {
        success: false,
        error: '未知响应',
      };
  }
}

export default runUserInteractionFlow;
