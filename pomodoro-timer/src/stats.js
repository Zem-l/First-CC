// 统计数据模块
import { storage } from './storage.js';
import { ui } from './ui.js';

class StatsManager {
  constructor() {
    this.stats = {
      todayCount: 0,
      todayTotalMinutes: 0
    };
  }

  async init() {
    await this.updateStats();
  }

  async updateStats() {
    const stats = storage.getTodayStats();
    this.stats = stats;
    ui.updateStats(stats);
  }

  getStats() {
    return { ...this.stats };
  }
}

// 创建全局实例
export const statsManager = new StatsManager();