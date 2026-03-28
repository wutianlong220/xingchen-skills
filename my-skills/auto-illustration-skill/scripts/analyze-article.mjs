/**
 * 文章语义分析模块
 * 分析文章结构、提取主题、判断长度策略
 */

import { readFileSync } from 'fs';

/**
 * 文章长度策略
 */
export const ArticleLengthStrategy = {
  SHORT: 'short',     // < 500字符
  MEDIUM: 'medium',   // 500-1500字符
  LONG: 'long',       // > 1500字符
};

/**
 * 分析文章长度
 * @param {string} content - 文章内容
 * @returns {Object} 长度分析结果
 */
export function analyzeArticleLength(content) {
  const length = content.length;

  if (length < 500) {
    return {
      strategy: ArticleLengthStrategy.SHORT,
      imageCount: 1,
      length,
      description: '短文章',
    };
  } else if (length < 1500) {
    return {
      strategy: ArticleLengthStrategy.MEDIUM,
      imageCount: 2,
      length,
      description: '中等文章',
    };
  } else {
    return {
      strategy: ArticleLengthStrategy.LONG,
      imageCount: 3,
      length,
      description: '长文章',
    };
  }
}

/**
 * 启发式分块（降级方案）
 * 按字符数比例划分文章
 * @param {string} content - 文章内容
 * @param {number} imageCount - 图像数量
 * @returns {Array} 分块结果
 */
export function heuristicChunking(content, imageCount) {
  const chunks = [];
  const totalLength = content.length;

  if (imageCount === 1) {
    chunks.push({
      position: '全文',
      content: content,
      startRatio: 0,
      endRatio: 1,
    });
  } else if (imageCount === 2) {
    const midPoint = Math.floor(totalLength * 0.5);

    chunks.push({
      position: '引言',
      content: content.slice(0, midPoint),
      startRatio: 0,
      endRatio: 0.5,
    });

    chunks.push({
      position: '结论',
      content: content.slice(midPoint),
      startRatio: 0.5,
      endRatio: 1,
    });
  } else {
    // imageCount === 3
    const firstPoint = Math.floor(totalLength * 0.3);
    const secondPoint = Math.floor(totalLength * 0.6);

    chunks.push({
      position: '引言（30%）',
      content: content.slice(0, firstPoint),
      startRatio: 0,
      endRatio: 0.3,
    });

    chunks.push({
      position: '正文（60%）',
      content: content.slice(firstPoint, secondPoint),
      startRatio: 0.3,
      endRatio: 0.6,
    });

    chunks.push({
      position: '结论（90%）',
      content: content.slice(secondPoint),
      startRatio: 0.6,
      endRatio: 1,
    });
  }

  return chunks;
}

/**
 * 提取文章关键主题（基于关键词频率）
 * @param {string} content - 文章内容
 * @param {number} count - 提取数量
 * @returns {Array<string>} 主题列表
 */
export function extractKeyThemes(content, count = 5) {
  // 简单的关键词提取逻辑
  // 移除常见的停用词
  const stopWords = new Set([
    '的', '了', '在', '是', '我', '有', '和', '就', '不', '人',
    '都', '一', '一个', '上', '也', '很', '到', '说', '要', '去',
    '你', '会', '着', '没有', '看', '好', '自己', '这', 'the', 'a',
    'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have',
  ]);

  // 分词（按空格和标点符号）
  const words = content
    .toLowerCase()
    .replace(/[^\u4e00-\u9fa5a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 1 && !stopWords.has(word));

  // 统计词频
  const wordFreq = new Map();
  for (const word of words) {
    wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
  }

  // 按频率排序并提取前N个
  const sorted = Array.from(wordFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, count)
    .map(entry => entry[0]);

  return sorted;
}

/**
 * 使用AI进行语义分析
 * @param {string} content - 文章内容
 * @param {Object} aiClient - AI客户端（Claude或其他）
 * @returns {Promise<Object>} 分析结果
 */
export async function aiSemanticAnalysis(content, aiClient) {
  try {
    const prompt = `
请分析以下文章的结构和主题，以JSON格式返回：

文章内容：
${content.slice(0, 2000)}...

返回格式（JSON）：
{
  "structure": {
    "intro": "引言部分的内容摘要",
    "body": "正文部分的内容摘要",
    "conclusion": "结论部分的内容摘要"
  },
  "keyThemes": ["主题1", "主题2", "主题3", "主题4", "主题5"],
  "segmentStrategy": "short" | "medium" | "long",
  "suggestedImagePositions": [
    {
      "position": "引言" | "正文" | "结论",
      "contentSummary": "该部分的内容摘要",
      "startRatio": 0.0,
      "endRatio": 0.3
    }
  ]
}

注意：
- 仅返回JSON，不要包含其他文字
- segmentStrategy基于文章长度：<500字符为short，500-1500为medium，>1500为long
- suggestedImagePositions的数量应基于segmentStrategy：short=1张，medium=2张，long=3张
`;

    const response = await aiClient.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      messages: [
        { role: 'user', content: prompt }
      ]
    });

    // 解析AI响应
    const jsonMatch = response.content[0].text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      return {
        success: true,
        method: 'ai',
        ...result,
      };
    }

    throw new Error('无法解析AI响应');
  } catch (error) {
    console.error('AI语义分析失败:', error.message);
    return {
      success: false,
      method: 'ai',
      error: error.message,
    };
  }
}

/**
 * 主函数：分析文章
 * @param {string} filePath - 文章文件路径
 * @param {Object} options - 选项
 * @returns {Promise<Object>} 分析结果
 */
export async function analyzeArticle(filePath, options = {}) {
  const {
    useAI = false,
    aiClient = null,
  } = options;

  // 读取文章内容
  const content = readFileSync(filePath, 'utf-8');

  // 分析文章长度
  const lengthAnalysis = analyzeArticleLength(content);

  // 尝试AI语义分析
  let semanticResult = null;
  if (useAI && aiClient) {
    semanticResult = await aiSemanticAnalysis(content, aiClient);
  }

  // 如果AI分析失败或未启用，使用启发式分块
  if (!semanticResult || !semanticResult.success) {
    const chunks = heuristicChunking(content, lengthAnalysis.imageCount);
    const themes = extractKeyThemes(content);

    return {
      success: true,
      method: 'heuristic',
      filePath,
      ...lengthAnalysis,
      structure: {
        intro: chunks[0]?.content || '',
        body: chunks[1]?.content || '',
        conclusion: chunks[2]?.content || chunks[1]?.content || '',
      },
      keyThemes: themes,
      chunks: chunks.map((chunk, index) => ({
        position: chunk.position,
        content: chunk.content,
        contentSummary: chunk.content.slice(0, 200) + '...',
        startRatio: chunk.startRatio,
        endRatio: chunk.endRatio,
        index: index + 1,
      })),
    };
  }

  // AI分析成功
  return {
    success: true,
    method: 'ai',
    filePath,
    ...lengthAnalysis,
    ...semanticResult,
  };
}

export default analyzeArticle;
