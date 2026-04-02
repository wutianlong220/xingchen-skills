/**
 * 微信公众号集成模块
 */

import { config } from 'dotenv';
import { readFile, writeFile } from 'fs/promises';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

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

/**
 * 素材上传管理器
 */
export class MediaUploader {
  constructor() {
    this.authManager = new AuthManager();
    this.baseURL = 'https://api.weixin.qq.com/cgi-bin';
  }

  /**
   * 上传图片到微信素材库
   * @param {string} imagePath - 图片文件路径
   * @returns {Promise<Object>} 上传结果
   */
  async uploadImage(imagePath) {
    const token = await this.authManager.getAccessToken();

    console.log(`[微信] 上传图片: ${imagePath}`);

    try {
      // 使用 curl 命令上传（与官方文档示例一致）
      const url = `https://api.weixin.qq.com/cgi-bin/material/add_material?access_token=${token}&type=image`;
      const curlCommand = `curl "${url}" -F "media=@${imagePath}"`;

      console.log(`[微信] 执行命令: curl -F "media=@${imagePath}"`);

      const result = execSync(curlCommand, {
        encoding: 'utf-8',
        maxBuffer: 10 * 1024 * 1024 // 10MB buffer
      });

      const data = JSON.parse(result);

      if (data.errcode && data.errcode !== 0) {
        throw new Error(`上传图片失败: ${data.errmsg} (${data.errcode})`);
      }

      console.log(`[微信] 图片上传成功: ${data.media_id}`);

      return {
        success: true,
        media_id: data.media_id,
        url: data.url
      };
    } catch (error) {
      console.error(`[微信] 上传出错:`, error.message);
      throw error;
    }
  }

  /**
   * 批量上传图片
   * @param {Array<string>} imagePaths - 图片文件路径数组
   * @returns {Promise<Array>} 上传结果数组
   */
  async uploadImages(imagePaths) {
    const results = [];

    for (const imagePath of imagePaths) {
      try {
        const result = await this.uploadImage(imagePath);
        results.push({
          success: true,
          imagePath,
          ...result
        });
      } catch (error) {
        console.error(`[微信] 图片上传失败: ${imagePath}`, error.message);
        results.push({
          success: false,
          imagePath,
          error: error.message
        });
      }
    }

    return results;
  }
}

/**
 * 文章发布管理器
 */
export class ArticlePublisher {
  constructor() {
    this.authManager = new AuthManager();
    this.baseURL = 'https://api.weixin.qq.com/cgi-bin';
  }

  /**
   * 发布文章到草稿箱
   * @param {Object} articleData - 文章数据
   * @returns {Promise<Object>} 发布结果
   */
  async publishToDraft(articleData) {
    const token = await this.authManager.getAccessToken();

    // 构建图文消息素材
    const material = this.buildArticleMaterial(articleData);

    console.log('[微信] 发布文章到草稿箱...');
    console.log(`  标题: ${articleData.title}`);

    // 使用新增草稿接口
    const url = `${this.baseURL}/draft/add?access_token=${token}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(material)
      });

      const data = await response.json();

      if (data.errcode && data.errcode !== 0) {
        throw new Error(`发布到草稿箱失败: ${data.errmsg} (${data.errcode})`);
      }

      const media_id = data.media_id;

      console.log(`[微信] 文章已发布到草稿箱`);
      console.log(`  media_id: ${media_id}`);

      return {
        success: true,
        media_id,
        created_at: Date.now()
      };
    } catch (error) {
      console.error(`[微信] 发布失败:`, error.message);
      throw error;
    }
  }

  /**
   * 构建图文消息素材
   * @param {Object} articleData - 文章数据
   * @returns {Object} 图文消息对象
   */
  buildArticleMaterial(articleData) {
    const { title, author, content, summary, thumbMediaId } = articleData;

    return {
      articles: [
        {
          article_type: 'news',
          title,
          author,
          digest: summary,
          content, // 注意：大小不可超过2kb，必须少于2万字符，小于1M
          content_source_url: '',
          thumb_media_id: thumbMediaId || '', // 封面图media_id（必需）
          need_open_comment: 1,
          only_fans_can_comment: 0
        }
      ]
    };
  }
}

export default { AuthManager, MediaUploader, ArticlePublisher };
