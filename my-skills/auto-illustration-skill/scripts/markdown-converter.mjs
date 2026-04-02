/**
 * Markdown 转 HTML 模块
 * 将 Markdown 文章转换为微信公众号支持的 HTML 格式
 */

/**
 * Markdown 转 HTML 转换器
 */
export class MarkdownConverter {
  /**
   * 将 Markdown 转换为公众号 HTML
   * @param {string} markdown - Markdown 内容
   * @param {Object} imageMapping - 图片 URL 映射
   * @returns {string} HTML 内容
   */
  convertToHtml(markdown, imageMapping = {}) {
    console.log('[转换] Markdown 转 HTML...');

    // 先替换图片标记（防止被 Markdown 解析器处理）
    let content = this.replaceImages(markdown, imageMapping);

    // 转换 Markdown 为 HTML
    let html = this.simpleMarkdownToHtml(content);

    // 添加公众号样式
    const styledHtml = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      line-height: 1.8;
      color: #333;
      max-width: 677px;
      margin: 0 auto;
      padding: 20px;
    }
    h1, h2, h3 {
      margin-top: 30px;
      margin-bottom: 15px;
      font-weight: 600;
    }
    h1 {
      font-size: 24px;
      text-align: center;
    }
    h2 {
      font-size: 20px;
    }
    h3 {
      font-size: 18px;
    }
    p {
      margin-bottom: 15px;
      text-align: justify;
    }
    img {
      width: 100%;
      max-width: 600px;
      height: auto;
      display: block;
      margin: 20px auto;
    }
    strong {
      color: #000;
    }
  </style>
</head>
<body>
${html}
</body>
</html>
`;

    console.log('[转换] HTML 生成完成');

    return styledHtml;
  }

  /**
   * 替换图片标记为微信图片 URL
   * @param {string} content - 内容
   * @param {Object} imageMapping - 图片映射
   * @returns {string} 替换后的内容
   */
  replaceImages(content, imageMapping) {
    // 替换图片标记
    let index = 0;
    return content.replace(/!\[.*?\]\(prompt:.*?\)/g, (match) => {
      const key = `illustration-${index + 1}`;
      if (imageMapping[key] && imageMapping[key].url) {
        index++;
        return `<img src="${imageMapping[key].url}" style="width: 100%; max-width: 600px; height: auto; display: block; margin: 20px auto;" />`;
      }
      return match;
    });
  }

  /**
   * 简单的 Markdown 转换（不依赖外部库）
   * @param {string} markdown - Markdown 内容
   * @returns {string} HTML 内容
   */
  simpleMarkdownToHtml(markdown) {
    let html = markdown;

    // 标题转换
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');

    // 粗体
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // 斜体
    html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');

    // 代码
    html = html.replace(/`(.+?)`/g, '<code>$1</code>');

    // 链接
    html = html.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');

    // 段落
    html = html.replace(/\n\n/g, '</p><p>');
    html = '<p>' + html + '</p>';

    // 清理空段落
    html = html.replace(/<p><\/p>/g, '');
    html = html.replace(/<p>\s*<\/p>/g, '');

    // 清理标签内的换行
    html = html.replace(/\n/g, '<br>');

    return html;
  }
}

export default { MarkdownConverter };
