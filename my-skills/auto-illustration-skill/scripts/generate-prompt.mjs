/**
 * AI提示词生成模块
 * 基于文章内容生成符合插画风格的图像生成提示词
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * 基础风格要求
 */
const BASE_STYLE_REQUIREMENTS = `
风格要求：
- 手绘漫画/插画风格
- 温暖、友好的色调
- 故事驱动的场景表现
- 不写实，不赛博朋克
- 横向或方形构图
- 任何文字使用中文
`;

/**
 * 负面提示词
 */
const NEGATIVE_PROMPTS = `
避免：
- 写实照片风格
- 赛博朋克/科幻风格
- 暴力、恐怖内容
- 复杂的文字叠加
- 过度拥挤的构图
`;

/**
 * 根据位置生成场景描述
 * @param {string} position - 位置（引言、正文、结论）
 * @param {string} content - 内容摘要
 * @returns {string} 场景描述
 */
function generateSceneDescription(position, content) {
  const scenes = {
    '引言': `基于以上引言内容，创作一个吸引读者注意力的插画场景。
场景应该：
- 营造友好、inviting的氛围
- 引发读者对主题的好奇心
- 使用简洁的视觉元素
- 体现文章的核心主题`,

    '正文': `基于以上正文内容，创作一个展示故事或概念的插画场景。
场景应该：
- 展示正文描述的关键情节或概念
- 使用角色或符号来传达信息
- 保持与引言配图的风格一致性
- 生动有趣，避免抽象`,

    '结论': `基于以上结论内容，创作一个总结性的插画场景。
场景应该：
- 营造结束和完成的氛围
- 可以使用温暖、积极的视觉元素
- 给读者留下深刻印象
- 与前面的配图形成呼应`,

    '全文': `基于以上文章内容，创作一个概括全文主题的插画场景。
场景应该：
- 体现文章的核心信息或主题
- 使用简洁、清晰的视觉语言
- 适合作为文章的代表性配图`,

    '引言（30%）': `基于以上引言部分内容，创作一个吸引读者注意力的插画场景。
场景应该：
- 营造友好、inviting的氛围
- 引发读者对主题的好奇心
- 使用简洁的视觉元素
- 体现文章的核心主题`,

    '正文（60%）': `基于以上正文部分内容，创作一个展示故事或概念的插画场景。
场景应该：
- 展示正文描述的关键情节或概念
- 使用角色或符号来传达信息
- 保持与引言配图的风格一致性
- 生动有趣，避免抽象`,

    '结论（90%）': `基于以上结论部分内容，创作一个总结性的插画场景。
场景应该：
- 营造结束和完成的氛围
- 可以使用温暖、积极的视觉元素
- 给读者留下深刻印象
- 与前面的配图形成呼应`,
  };

  return scenes[position] || scenes['全文'];
}

/**
 * 根据主题添加增强提示
 * @param {Array<string>} themes - 主题列表
 * @returns {string} 增强提示
 */
function generateThemeEnhancement(themes) {
  // 根据主题判断文章类型并添加相应增强
  const techKeywords = ['技术', '编程', '开发', '软件', '系统', '算法', 'data', 'tech'];
  const lifeKeywords = ['生活', '健康', '旅行', '美食', 'home', 'life'];
  const eduKeywords = ['学习', '教育', '教程', '方法', 'learn', 'education'];
  const storyKeywords = ['故事', '经历', '冒险', 'journey', 'story'];

  const hasTech = themes.some(t => techKeywords.some(k => t.toLowerCase().includes(k)));
  const hasLife = themes.some(t => lifeKeywords.some(k => t.toLowerCase().includes(k)));
  const hasEdu = themes.some(t => eduKeywords.some(k => t.toLowerCase().includes(k)));
  const hasStory = themes.some(t => storyKeywords.some(k => t.toLowerCase().includes(k)));

  if (hasTech) {
    return `
额外提示：
- 使用简化的图标或符号
- 避免过于复杂的界面元素
- 保持友好的学习氛围`;
  } else if (hasLife) {
    return `
额外提示：
- 使用温馨的生活场景
- 强调情感连接
- 色彩柔和温暖`;
  } else if (hasEdu) {
    return `
额外提示：
- 使用清晰的教学场景
- 避免过度抽象的概念
- 保持启发性`;
  } else if (hasStory) {
    return `
额外提示：
- 使用角色驱动场景
- 强调情感和氛围
- 保持叙事连贯性`;
  }

  return '';
}

/**
 * 生成单个提示词
 * @param {Object} chunk - 文章分块
 * @param {Array<string>} themes - 主题列表
 * @returns {string} 生成的提示词
 */
export function generateSinglePrompt(chunk, themes = []) {
  const { position, contentSummary } = chunk;

  // 限制内容摘要长度
  const summary = contentSummary.slice(0, 500);

  // 生成场景描述
  const sceneDescription = generateSceneDescription(position, summary);

  // 生成主题增强
  const themeEnhancement = generateThemeEnhancement(themes);

  // 组合完整提示词
  const prompt = `${summary}

画面内容：
${sceneDescription}
${themeEnhancement}

${BASE_STYLE_REQUIREMENTS}`;

  return prompt;
}

/**
 * 批量生成提示词
 * @param {Array<Object>} chunks - 文章分块数组
 * @param {Array<string>} themes - 主题列表
 * @returns {Array<string>} 提示词数组
 */
export function generatePrompts(chunks, themes = []) {
  return chunks.map(chunk => generateSinglePrompt(chunk, themes));
}

/**
 * 使用AI生成更精细的提示词
 * @param {Object} chunk - 文章分块
 * @param {Array<string>} themes - 主题列表
 * @param {Object} aiClient - AI客户端
 * @returns {Promise<string>} 生成的提示词
 */
export async function aiGeneratePrompt(chunk, themes, aiClient) {
  try {
    const basePrompt = generateSinglePrompt(chunk, themes);

    const prompt = `
请优化以下图像生成提示词，使其更加详细和生动：

基础提示词：
${basePrompt}

要求：
1. 保持原有的风格要求（手绘漫画、温暖友好）
2. 添加更多视觉细节描述
3. 保持中文表达
4. 使画面更加具体和生动
5. 不要过度复杂化

仅返回优化后的提示词，不要包含其他文字。
`;

    const response = await aiClient.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 2000,
      messages: [
        { role: 'user', content: prompt }
      ]
    });

    return response.content[0].text.trim();
  } catch (error) {
    console.error('AI生成提示词失败，使用基础模板:', error.message);
    return generateSinglePrompt(chunk, themes);
  }
}

/**
 * 主函数：生成所有提示词
 * @param {Object} analysisResult - 文章分析结果
 * @param {Object} options - 选项
 * @returns {Promise<Object>} 提示词生成结果
 */
export async function generateAllPrompts(analysisResult, options = {}) {
  const {
    useAI = false,
    aiClient = null,
  } = options;

  const { chunks, keyThemes = [] } = analysisResult;

  let prompts;

  if (useAI && aiClient) {
    // 使用AI生成精细提示词
    const promptPromises = chunks.map(chunk =>
      aiGeneratePrompt(chunk, keyThemes, aiClient)
    );
    prompts = await Promise.all(promptPromises);
  } else {
    // 使用模板生成提示词
    prompts = generatePrompts(chunks, keyThemes);
  }

  return {
    success: true,
    method: useAI ? 'ai' : 'template',
    prompts,
    count: prompts.length,
  };
}

/**
 * 从文章中提取配图提示词
 * @param {Object} article - 文章对象
 * @returns {Array<string>} 提示词数组
 */
export function extractImagePrompts(article) {
  const content = article.content;
  const prompts = [];

  // 查找图片标记
  const regex = /!\[.*?\]\(prompt:\s*"([^"]+)"\)/g;
  let match;

  while ((match = regex.exec(content)) !== null) {
    prompts.push(match[1]);
  }

  // 如果没有找到图片标记，基于文章段落生成
  if (prompts.length === 0) {
    const sections = splitArticleIntoSections(content);
    if (sections.length >= 2) {
      prompts.push(generateSinglePrompt({ position: '引言', contentSummary: sections[0] }, []));
      prompts.push(generateSinglePrompt({ position: '结论', contentSummary: sections[sections.length - 1] }, []));
    }
  }

  return prompts;
}

/**
 * 将文章分割为段落
 * @param {string} content - 文章内容
 * @returns {Array<string>} 段落数组
 */
function splitArticleIntoSections(content) {
  const lines = content.split('\n');
  const sections = [];
  let currentSection = [];

  for (const line of lines) {
    if (line.startsWith('# ')) {
      if (currentSection.length > 0) {
        sections.push(currentSection.join('\n'));
      }
      currentSection = [];
    } else if (line.trim() !== '') {
      currentSection.push(line);
    }
  }

  if (currentSection.length > 0) {
    sections.push(currentSection.join('\n'));
  }

  return sections;
}

export default generateAllPrompts;
