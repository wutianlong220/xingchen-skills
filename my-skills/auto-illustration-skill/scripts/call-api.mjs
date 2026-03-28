/**
 * APIMart API调用模块（兼容层）
 * 重新导出apimart-client.mjs的功能，保持向后兼容
 */

// 重新导出所有功能
export {
  generateImage,
  downloadImage,
  saveImage,
  generateImagesConcurrently,
  generateAndSaveImages,
  classifyAPIError,
  getErrorMessage,
} from './apimart-client.mjs';
