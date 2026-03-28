/**
 * 文件系统监控模块
 * 监控.md文件变化，实现5秒稳定窗口验证
 */

import chokidar from 'chokidar';
import { resolve } from 'path';

/**
 * 文件稳定状态管理器
 * 跟踪文件变化，实现5秒稳定窗口验证
 */
class FileStabilityManager {
  constructor(stableWindowMs = 5000) {
    this.stableWindowMs = stableWindowMs;
    this.pendingFiles = new Map(); // filePath -> timeoutId
  }

  /**
   * 标记文件为不稳定状态
   * @param {string} filePath - 文件路径
   * @param {Function} onStable - 文件稳定后的回调
   */
  markPending(filePath, onStable) {
    // 清除之前的定时器
    if (this.pendingFiles.has(filePath)) {
      clearTimeout(this.pendingFiles.get(filePath));
    }

    // 设置新的稳定窗口定时器
    const timeoutId = setTimeout(() => {
      this.pendingFiles.delete(filePath);
      onStable(filePath);
    }, this.stableWindowMs);

    this.pendingFiles.set(filePath, timeoutId);
  }

  /**
   * 取消文件稳定检查
   * @param {string} filePath - 文件路径
   */
  cancel(filePath) {
    if (this.pendingFiles.has(filePath)) {
      clearTimeout(this.pendingFiles.get(filePath));
      this.pendingFiles.delete(filePath);
    }
  }

  /**
   * 清除所有待处理的文件
   */
  clear() {
    for (const timeoutId of this.pendingFiles.values()) {
      clearTimeout(timeoutId);
    }
    this.pendingFiles.clear();
  }
}

/**
 * 创建文件监控器
 * @param {Object} options - 配置选项
 * @returns {Object} 监控器对象
 */
export function createFileWatcher(options = {}) {
  const {
    watchPath = process.cwd(),
    filter = (path) => path.endsWith('.md'),
    stableWindowMs = 5000,
    onFileReady = null,
    onError = null,
  } = options;

  const stabilityManager = new FileStabilityManager(stableWindowMs);
  let watcher = null;

  /**
   * 启动文件监控
   */
  function start() {
    watcher = chokidar.watch(watchPath, {
      ignored: /(^|[\/\\])\../, // 忽略隐藏文件
      persistent: true,
      ignoreInitial: true, // 忽略初始扫描
      awaitWriteFinish: {
        stabilityThreshold: 2000,
        pollInterval: 100,
      },
    });

    // 监听文件变化
    watcher.on('change', (filePath) => {
      handleFileChange(filePath);
    });

    // 监听文件添加
    watcher.on('add', (filePath) => {
      handleFileChange(filePath);
    });

    // 监听错误
    watcher.on('error', (error) => {
      console.error('File watcher error:', error);
      if (onError) {
        onError(error);
      }
    });

    return watcher;
  }

  /**
   * 处理文件变化
   * @param {string} filePath - 文件路径
   */
  function handleFileChange(filePath) {
    // 应用文件过滤器
    if (!filter(filePath)) {
      return;
    }

    console.log(`File changed: ${filePath}`);

    // 标记为待稳定状态
    stabilityManager.markPending(filePath, (stablePath) => {
      console.log(`File is stable: ${stablePath}`);
      if (onFileReady) {
        onFileReady(stablePath);
      }
    });
  }

  /**
   * 停止文件监控
   */
  function stop() {
    if (watcher) {
      watcher.close();
      watcher = null;
    }
    stabilityManager.clear();
  }

  return {
    start,
    stop,
    get isWatching() {
      return watcher !== null;
    },
  };
}

/**
 * 监控单个文件的变化
 * @param {string} filePath - 文件路径
 * @param {Object} options - 配置选项
 * @returns {Object} 监控器对象
 */
export function watchSingleFile(filePath, options = {}) {
  const dir = resolve(filePath, '..');
  const fileName = resolve(filePath).split('/').pop();

  return createFileWatcher({
    ...options,
    watchPath: dir,
    filter: (path) => resolve(path).split('/').pop() === fileName,
    ...options,
  });
}

export default createFileWatcher;
