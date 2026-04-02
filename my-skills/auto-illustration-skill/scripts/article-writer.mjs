/**
 * 文章生成模块
 * 使用智谱AI GLM-4 模型生成文章
 */

import { config } from 'dotenv';

// 加载环境变量
const envPath = new URL('../.env', import.meta.url);
config({ path: envPath });

/**
 * GLM API 客户端
 */
export class GLMClient {
  constructor() {
    this.apiKey = process.env.GLM_API_KEY;
    this.baseURL = process.env.GLM_API_BASE || 'https://open.bigmodel.cn/api/paas/v4';
  }

  /**
   * 生成文章
   * @param {Array} newsData - 搜索结果数据
   * @returns {Promise<Object>} 文章对象
   */
  async generateArticle(newsData) {
    const prompt = this.buildPrompt(newsData);

    const url = `${this.baseURL}/chat/completions`;

    const payload = {
      model: 'glm-4',
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7,
      top_p: 0.9,
      max_tokens: 4000
    };

    console.log('[GLM-4] 开始生成文章...');

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`GLM API 错误: ${error.error?.message || response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;

    console.log('[GLM-4] 文章生成完成');

    return this.parseArticle(content);
  }

  /**
   * 构建提示词
   * @param {Array} newsData - 搜索结果
   * @returns {string} 提示词
   */
  buildPrompt(newsData) {
    const newsSummary = newsData
      .slice(0, 10)
      .map((item, index) => `${index + 1}. ${item.title}\n   ${item.summary}`)
      .join('\n\n');

    return `你是一位专业的科技文章作者，为公众号"星辰记事本"撰写文章。

# 任务
基于以下最新的资讯，撰写一篇 1200-1800 字的深度科技分析文章。

# 资讯素材
${newsSummary}

# 写作要求
1. **字数**: 1200-1800 字
2. **语言**: 中文
3. **风格**: 深度且有洞察的科技前沿分析
4. **结构**:
   - 引言：吸引读者注意，提出核心观点
   - 正文：分析资讯内容，提供洞察和观点
   - 结论：总结全文，展望未来

5. **作者**: 星辰记事本

6. **图片标记**: 在引言和结论之间插入图片标记
   - 引言后插入：![配图1](prompt: "基于以上引言内容，创作一个吸引读者注意力的插画场景，手绘漫画风格，温暖友好")
   - 结论前插入：![配图2](prompt: "基于以上结论内容，创作一个总结性的插画场景，手绘漫画风格，温暖友好")

# 输出格式
请直接输出 Markdown 格式的文章，不要包含其他解释文字。
`;
  }

  /**
   * 解析文章内容
   * @param {string} content - GLM 返回的内容
   * @returns {Object} 文章对象
   */
  parseArticle(content) {
    // 提取标题
    const titleMatch = content.match(/^#\s+(.+)$/m);
    const title = titleMatch ? titleMatch[1] : '未命名文章';

    // 提取摘要（前200字）
    const plainText = content
      .replace(/^#\s+.+$/m, '')
      .replace(/!\[.*\]\(.*\)/g, '')
      .replace(/\*\*/g, '')
      .replace(/\n/g, ' ')
      .trim();
    const summary = plainText.slice(0, 200) + '...';

    return {
      title,
      content: content.trim(),
      summary,
      author: '星辰记事本',
      wordCount: content.length
    };
  }
}

export default { GLMClient };
