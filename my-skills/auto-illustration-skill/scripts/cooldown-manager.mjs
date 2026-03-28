/**
 * 冷却状态管理模块
 * 管理用户拒绝的冷却状态，避免重复询问
 */

import { readFile, writeFile } from 'fs/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * 冷却状态文件路径
 */
const COOLDOWN_FILE_PATH = resolve(__dirname, '../.cooldown-state.json');

/**
 * 默认冷却时间（毫秒）
 */
const DEFAULT_COOLDOWN_MS = 10 * 60 * 1000; // 10分钟

/**
 * 冷却状态管理器
 */
export class CooldownManager {
  constructor(cooldownMs = DEFAULT_COOLDOWN_MS) {
    this.cooldownMs = cooldownMs;
    this.state = new Map(); // filePath -> timestamp
  }

  /**
   * 从文件加载状态
   */
  async load() {
    try {
      if (existsSync(COOLDOWN_FILE_PATH)) {
        const data = await readFile(COOLDOWN_FILE_PATH, 'utf-8');
        const parsed = JSON.parse(data);

        // 恢复状态，过滤过期的记录
        const now = Date.now();
        for (const [filePath, timestamp] of Object.entries(parsed)) {
          if (now - timestamp < this.cooldownMs) {
            this.state.set(filePath, timestamp);
          }
        }

        console.log(`已加载 ${this.state.size} 条冷却状态记录`);
      }
    } catch (error) {
      console.error('加载冷却状态失败:', error.message);
      this.state = new Map();
    }
  }

  /**
   * 保存状态到文件
   */
  async save() {
    try {
      const data = Object.fromEntries(this.state);
      await writeFile(COOLDOWN_FILE_PATH, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('保存冷却状态失败:', error.message);
    }
  }

  /**
   * 检查文件是否在冷却期内
   * @param {string} filePath - 文件路径
   * @returns {boolean} 是否在冷却期内
   */
  isInCooldown(filePath) {
    const timestamp = this.state.get(filePath);

    if (!timestamp) {
      return false;
    }

    const now = Date.now();
    const elapsed = now - timestamp;

    // 如果已过冷却期，删除记录
    if (elapsed >= this.cooldownMs) {
      this.state.delete(filePath);
      return false;
    }

    return true;
  }

  /**
   * 获取剩余冷却时间（秒）
   * @param {string} filePath - 文件路径
   * @returns {number} 剩余秒数，0表示不在冷却期
   */
  getRemainingCooldown(filePath) {
    const timestamp = this.state.get(filePath);

    if (!timestamp) {
      return 0;
    }

    const now = Date.now();
    const elapsed = now - timestamp;
    const remaining = Math.max(0, this.cooldownMs - elapsed);

    return Math.ceil(remaining / 1000);
  }

  /**
   * 记录用户拒绝
   * @param {string} filePath - 文件路径
   */
  async recordRejection(filePath) {
    const timestamp = Date.now();
    this.state.set(filePath, timestamp);
    await this.save();

    console.log(`已记录用户拒绝，冷却期: ${this.cooldownMs / 1000}秒`);
  }

  /**
   * 清除指定文件的冷却状态
   * @param {string} filePath - 文件路径
   */
  async clearCooldown(filePath) {
    this.state.delete(filePath);
    await this.save();
  }

  /**
   * 清除所有冷却状态
   */
  async clearAll() {
    this.state.clear();
    await this.save();
  }

  /**
   * 清理过期的冷却记录
   */
  async cleanup() {
    const now = Date.now();
    const toDelete = [];

    for (const [filePath, timestamp] of this.state.entries()) {
      if (now - timestamp >= this.cooldownMs) {
        toDelete.push(filePath);
      }
    }

    for (const filePath of toDelete) {
      this.state.delete(filePath);
    }

    if (toDelete.length > 0) {
      await this.save();
      console.log(`已清理 ${toDelete.length} 条过期冷却记录`);
    }
  }

  /**
   * 获取状态摘要
   * @returns {Object} 状态摘要
   */
  getSummary() {
    return {
      totalRecords: this.state.size,
      cooldownPeriod: `${this.cooldownMs / 1000}秒`,
    };
  }
}

/**
 * 创建默认的冷却管理器实例
 */
export const cooldownManager = new CooldownManager();

/**
 * 初始化冷却管理器
 */
export async function initCooldownManager() {
  await cooldownManager.load();

  // 定期清理过期记录
  setInterval(() => {
    cooldownManager.cleanup();
  }, 60 * 1000); // 每分钟清理一次
}

export default CooldownManager;
