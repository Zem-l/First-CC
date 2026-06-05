// 主程序入口
import { timer, MODES } from './timer.js';
import { ui } from './ui.js';
import { storage } from './storage.js';
import { taskManager } from './task.js';
import { statsManager } from './stats.js';
import { settingsManager } from './settings.js';
import { audio } from './audio.js';

class App {
  constructor() {
    this.initialized = false;
  }

  async init() {
    if (this.initialized) return;

    try {
      // 初始化各个模块
      await storage.init();
      await timer.init();
      await settingsManager.init();
      await statsManager.init();

      // 初始化 UI
      ui.init();
      taskManager.init();

      // 设置初始显示
      ui.updateTimeDisplay(timer.getRemaining());
      ui.updateMode(timer.getMode());

      // 请求通知权限
      await this.requestNotificationPermission();

      // 注册事件监听器
      this.registerEventListeners();

      // 恢复上次任务
      this.restoreLastTask();

      this.initialized = true;
      console.log('Pomodoro Timer initialized successfully');
    } catch (error) {
      console.error('Failed to initialize app:', error);
    }
  }

  async requestNotificationPermission() {
    try {
      if (!window.__TAURI__ && 'Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    } catch (e) {
      console.error('Failed to request notification permission:', e);
    }
  }

  restoreLastTask() {
    try {
      const taskInput = document.getElementById('current-task');
      if (taskInput) {
        const lastTask = localStorage.getItem('last_task');
        if (lastTask) {
          taskInput.value = lastTask;
          taskManager.setCurrentTask(lastTask);
          ui.updateTaskLabel(lastTask);
        }
      }
    } catch (e) {
      console.error('Failed to restore last task:', e);
    }
  }

  registerEventListeners() {
    // 计时器事件
    timer.onStart = () => {
      ui.setRunningState(true);
      const task = taskManager.getCurrentTask();
      if (task) {
        timer.setCurrentTask(task);
        localStorage.setItem('last_task', task);
      }
    };

    timer.onPause = () => {
      ui.setRunningState(false);
    };

    timer.onTick = (remaining, total) => {
      ui.updateTimeDisplay(remaining);
      ui.updateProgress((total - remaining) / total);
    };

    timer.onComplete = async () => {
      ui.setRunningState(false);
      await statsManager.updateStats();
    };

    timer.onModeChange = (mode) => {
      ui.updateMode(mode);
      ui.updateTimeDisplay(timer.getRemaining());
      ui.updateProgress(0);
    };

    // 全局自定义事件
    window.addEventListener('timer-start', () => {
      timer.start();
    });

    window.addEventListener('timer-pause', () => {
      timer.pause();
    });

    window.addEventListener('timer-reset', () => {
      timer.reset();
      ui.updateTimeDisplay(timer.getRemaining());
      ui.updateProgress(0);
      ui.setRunningState(false);
    });

    window.addEventListener('mode-change', (e) => {
      timer.switchMode(e.detail.mode);
    });

    // 快捷键监听
    document.addEventListener('keydown', (e) => {
      // Ctrl+Shift+P 或 Cmd+Shift+P 切换计时器
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'P') {
        e.preventDefault();
        timer.toggle();
      }

      // 空格键开始/暂停
      if (e.key === ' ' && document.activeElement.tagName !== 'INPUT') {
        e.preventDefault();
        timer.toggle();
      }

      // Escape 重置
      if (e.key === 'Escape' && document.activeElement.tagName !== 'INPUT') {
        timer.reset();
        ui.updateTimeDisplay(timer.getRemaining());
        ui.updateProgress(0);
      }
    });

    // 声音开关事件
    window.addEventListener('sound-toggled', (e) => {
      audio.enabled = e.detail.enabled;
    });

    // Tauri 全局快捷键监听
    if (window.__TAURI__) {
      window.__TAURI__.event.listen('global-shortcut-toggle', () => {
        timer.toggle();
      });
    }

    // 请求通知权限（首次点击时）
    document.addEventListener('click', async () => {
      await this.requestNotificationPermission();
    }, { once: true });
  }
}

// 创建并启动应用
const app = new App();

// DOM 加载完成后初始化
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    app.init();
  });
} else {
  app.init();
}

// 暴露到全局用于调试
window.app = app;
window.timer = timer;
window.storage = storage;