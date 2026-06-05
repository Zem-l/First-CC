// 数据持久化管理模块
class StorageManager {
  constructor() {
    this.data = {
      settings: {
        focusDuration: 25,
        shortBreakDuration: 5,
        longBreakDuration: 15,
        theme: 'dark',
        soundEnabled: true
      },
      history: [],
      tasks: []
    };
  }

  async init() {
    await this.load();
  }

  async load() {
    try {
      // 尝试使用 Tauri Store API
      if (window.__TAURI__) {
        const { Store } = await import('@tauri-apps/plugin-store');
        const store = await Store.load('settings.json', { autoSave: true });

        // 加载所有数据
        const settings = await store.get('settings');
        const history = await store.get('history');
        const tasks = await store.get('tasks');

        if (settings) this.data.settings = { ...this.data.settings, ...settings };
        if (history) this.data.history = history;
        if (tasks) this.data.tasks = tasks;
      } else {
        // 降级使用 localStorage
        const stored = localStorage.getItem('pomodoro_data');
        if (stored) {
          const parsed = JSON.parse(stored);
          this.data = { ...this.data, ...parsed };
        }
      }
    } catch (e) {
      console.error('Failed to load data:', e);
      // 降级使用 localStorage
      try {
        const stored = localStorage.getItem('pomodoro_data');
        if (stored) {
          const parsed = JSON.parse(stored);
          this.data = { ...this.data, ...parsed };
        }
      } catch (err) {
        console.error('localStorage also failed:', err);
      }
    }
  }

  async save() {
    try {
      if (window.__TAURI__) {
        const { Store } = await import('@tauri-apps/plugin-store');
        const store = await Store.load('settings.json', { autoSave: true });

        await store.set('settings', this.data.settings);
        await store.set('history', this.data.history);
        await store.set('tasks', this.data.tasks);
      } else {
        localStorage.setItem('pomodoro_data', JSON.stringify(this.data));
      }
    } catch (e) {
      console.error('Failed to save data:', e);
      // 降级使用 localStorage
      localStorage.setItem('pomodoro_data', JSON.stringify(this.data));
    }
  }

  getSettings() {
    return { ...this.data.settings };
  }

  async updateSettings(newSettings) {
    this.data.settings = { ...this.data.settings, ...newSettings };
    await this.save();
  }

  getHistory() {
    return [...this.data.history];
  }

  async addSession(session) {
    const today = new Date().toISOString().split('T')[0];
    let todayRecord = this.data.history.find(h => h.date === today);

    if (!todayRecord) {
      todayRecord = { date: today, sessions: [] };
      this.data.history.push(todayRecord);
    }

    todayRecord.sessions.push(session);
    await this.save();
  }

  getTodayStats() {
    const today = new Date().toISOString().split('T')[0];
    const todayRecord = this.data.history.find(h => h.date === today);

    if (!todayRecord) {
      return { count: 0, totalMinutes: 0 };
    }

    const count = todayRecord.sessions.filter(s => s.mode === 'focus').length;
    const totalSeconds = todayRecord.sessions
      .filter(s => s.mode === 'focus')
      .reduce((sum, s) => sum + s.duration, 0);

    return {
      count,
      totalMinutes: Math.round(totalSeconds / 60)
    };
  }

  getTasks() {
    return [...this.data.tasks];
  }

  async addTask(task) {
    this.data.tasks.push(task);
    await this.save();
  }

  async updateTask(taskId, updates) {
    const index = this.data.tasks.findIndex(t => t.id === taskId);
    if (index !== -1) {
      this.data.tasks[index] = { ...this.data.tasks[index], ...updates };
      await this.save();
    }
  }

  async deleteTask(taskId) {
    this.data.tasks = this.data.tasks.filter(t => t.id !== taskId);
    await this.save();
  }

  async incrementTaskCount(taskTitle) {
    const task = this.data.tasks.find(t => t.title === taskTitle);
    if (task) {
      task.count = (task.count || 0) + 1;
      task.lastUsed = new Date().toISOString();
    } else {
      this.data.tasks.push({
        id: Date.now().toString(),
        title: taskTitle,
        count: 1,
        lastUsed: new Date().toISOString()
      });
    }
    await this.save();
  }
}

// 创建全局实例
export const storage = new StorageManager();

// 初始化
storage.init().catch(console.error);