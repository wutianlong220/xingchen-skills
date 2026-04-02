/**
 * 微信公众号集成模块
 */

import { config } from 'dotenv';
import { readFile, writeFile } from 'fs/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// 加载环境变量
const envPath = new URL('../.env', import.meta.url);
config({ path: envPath });

/**
 * Access Token 缓存文件路径
 */
const TOKEN_CACHE_FILE = resolve(__dirname, '../access_token_cache.json');

/**
 * 微信认证管理器
 */
export class AuthManager {
  constructor() {
    this.appId = process.env.WECHAT_APPID;
    this.appSecret = process.env.WECHAT_SECRET;
  }

  /**
   * 获取 access_token
   * @returns {Promise<string>} access_token
   */
  async getAccessToken() {
    // 先尝试从缓存读取
    let token = await this.readTokenFromCache();

    if (token) {
      return token;
    }

    // 缓存没有或已过期，获取新 token
    const tokenInfo = await this.fetchNewToken();

    // 保存到缓存
    await this.saveTokenToCache(tokenInfo);

    return tokenInfo.access_token;
  }

  /**
   * 从微信服务器获取新的 access_token
   * @returns {Promise<Object>} token 信息
   */
  async fetchNewToken() {
    const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${this.appId}&secret=${this.appSecret}`;

    console.log('[微信] 获取新的 access_token...');

    const response = await fetch(url);
    const data = await response.json();

    if (data.errcode && data.errcode !== 0) {
      throw new Error(`获取 access_token 失败: ${data.errmsg} (${data.errcode})`);
    }

    const tokenInfo = {
      access_token: data.access_token,
      expires_in: data.expires_in,
      fetched_at: Date.now()
    };

    console.log('[微信] access_token 获取成功');

    return tokenInfo;
  }

  /**
   * 从缓存读取 token
   * @returns {Promise<string|null>} token 或 null
   */
  async readTokenFromCache() {
    try {
      const data = await readFile(TOKEN_CACHE_FILE, 'utf-8');
      const tokenInfo = JSON.parse(data);

      if (this.isTokenExpired(tokenInfo)) {
        console.log('[微信] 缓存的 token 已过期');
        return null;
      }

      console.log('[微信] 使用缓存的 access_token');
      return tokenInfo.access_token;
    } catch (error) {
      console.log('[微信] 未找到缓存的 token');
      return null;
    }
  }

  /**
   * 保存 token 到缓存
   * @param {Object} tokenInfo - token 信息
   */
  async saveTokenToCache(tokenInfo) {
    await writeFile(TOKEN_CACHE_FILE, JSON.stringify(tokenInfo, null, 2));
    console.log('[微信] token 已保存到缓存');
  }

  /**
   * 检查 token 是否过期
   * @param {Object} tokenInfo - token 信息
   * @returns {boolean} 是否过期
   */
  isTokenExpired(tokenInfo) {
    if (!tokenInfo || !tokenInfo.fetched_at) {
      return true;
    }

    const now = Date.now();
    const age = now - tokenInfo.fetched_at;
    const expiresAfter = (tokenInfo.expires_in - 300) * 1000; // 提前5分钟过期

    return age > expiresAfter;
  }
}

export default { AuthManager };
