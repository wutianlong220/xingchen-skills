/**
 * 数据采集模块
 * 集成 Exa 和 Tavily API，搜索最近24小时的资讯
 */

import { config } from 'dotenv';

// 加载环境变量
const envPath = new URL('../.env', import.meta.url);
config({ path: envPath });

/**
 * Exa API 客户端
 */
export class ExaClient {
  constructor() {
    this.apiKey = process.env.EXA_API_KEY;
    this.baseURL = 'https://api.exa.ai/search';
  }

  /**
   * 搜索英文科技资讯（70%）
   * @param {string} keyword - 搜索关键词
   * @returns {Promise<Array>} 搜索结果
   */
  async search(keyword) {
    const url = `${this.baseURL}`;
    const payload = {
      query: keyword,
      type: 'auto',
      numResults: 10,
      contents: {
        text: {
          maxCharacters: 5000
        }
      },
      useAutoprompt: true,
      category: 'news',
      startPublishedDate: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    };

    console.log(`[Exa] 搜索: ${keyword}`);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'x-api-key': this.apiKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Exa API 错误: ${response.status}`);
    }

    const data = await response.json();

    const results = data.results.map(item => ({
      title: item.title,
      url: item.url,
      publishedDate: item.publishedDate,
      summary: item.text ? item.text.slice(0, 500) : item.snippet,
      source: 'exa'
    }));

    console.log(`[Exa] 找到 ${results.length} 条结果`);

    return results;
  }
}

/**
 * Tavily API 客户端
 */
export class TavilyClient {
  constructor() {
    this.apiKey = process.env.TAVILY_API_KEY;
    this.baseURL = 'https://api.tavily.com/search';
  }

  /**
   * 搜索中文资讯和社交媒体（30%）
   * @param {string} keyword - 搜索关键词
   * @returns {Promise<Array>} 搜索结果
   */
  async search(keyword) {
    const url = `${this.baseURL}`;
    const payload = {
      api_key: this.apiKey,
      query: keyword,
      search_depth: 'basic',
      max_results: 10,
      include_domains: [],
      exclude_domains: [],
      topic: 'news',
      days_from: 1
    };

    console.log(`[Tavily] 搜索: ${keyword}`);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Tavily API 错误: ${response.status}`);
    }

    const data = await response.json();

    const results = (data.results || []).map(item => ({
      title: item.title,
      url: item.url,
      publishedDate: item.publishedDate,
      summary: item.content ? item.content.slice(0, 500) : item.answer,
      source: 'tavily'
    }));

    console.log(`[Tavily] 找到 ${results.length} 条结果`);

    return results;
  }
}

/**
 * 数据聚合器
 */
export class NewsAggregator {
  /**
   * 聚合和去重搜索结果
   * @param {Array} exaResults - Exa 搜索结果
   * @param {Array} tavilyResults - Tavily 搜索结果
   * @returns {Array} 聚合后的结果
   */
  aggregate(exaResults, tavilyResults) {
    // 合并结果
    const allResults = [...exaResults, ...tavilyResults];

    // 去重（基于 URL）
    const seenUrls = new Set();
    const uniqueResults = [];

    for (const result of allResults) {
      const normalizedUrl = result.url.trim();
      if (!seenUrls.has(normalizedUrl)) {
        seenUrls.add(normalizedUrl);
        uniqueResults.push(result);
      }
    }

    console.log(`[聚合] 去重后剩余 ${uniqueResults.length} 条结果`);

    return uniqueResults;
  }
}

export default { ExaClient, TavilyClient, NewsAggregator };
