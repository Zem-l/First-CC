// 计时器核心模块
import { audio } from './audio.js';
import { storage } from './storage.js';

const STATES = {
  idle: 'idle',
  running: 'running',
  paused: 'paused',
  finished: 'finished'
};

const MODES = {
  focus: { name: 'focus', displayName: '专注', defaultDuration: 25 },
  'short-break': { name: 'short-break', displayName: '短休息', defaultDuration: 5 },
  'long-break': { name: 'long-break', displayName: '长休息', defaultDuration: 15 }
};

class PomodoroTimer {
  constructor() {
    this.state = STATES.idle;
    this.mode = MODES.focus;
    this.remaining = 25 * 60; // 剩余秒数
    this.total = 25 * 60;     // 总秒数
    this.interval = null;
    this.currentTask = '';
    this.onStart = null;
    this.onPause = null;
    this.onTick = null;
    this.onComplete = null;
    this.onModeChange = null;
    this.startTime = null;
  }

  async init() {
    const settings = storage.getSettings();
    this.mode = MODES.focus;
    this.setDuration(settings.focusDuration * 60);
  }

  setDuration(seconds) {
    this.remaining = seconds;
    this.total = seconds;
  }

  async switchMode(modeName) {
    this.pause();
    const settings = storage.getSettings();

    switch (modeName) {
      case 'focus':
        this.mode = MODES.focus;
        this.setDuration(settings.focusDuration * 60);
        break;
      case 'short-break':
        this.mode = MODES['short-break'];
        this.setDuration(settings.shortBreakDuration * 60);
        break;
      case 'long-break':
        this.mode = MODES['long-break'];
        this.setDuration(settings.longBreakDuration * 60);
        break;
    }

    this.state = STATES.idle;

    if (this.onModeChange) {
      this.onModeChange(this.mode);
    }
  }

  start() {
    if (this.state === STATES.running) return;

    this.state = STATES.running;
    this.startTime = Date.now();

    this.interval = setInterval(() => {
      this.tick();
    }, 1000);

    if (this.onStart) {
      this.onStart();
    }
  }

  pause() {
    if (this.state !== STATES.running) return;

    this.state = STATES.paused;
    clearInterval(this.interval);
    this.interval = null;

    if (this.onPause) {
      this.onPause();
    }
  }

  reset() {
    this.pause();
    const settings = storage.getSettings();

    switch (this.mode.name) {
      case 'focus':
        this.setDuration(settings.focusDuration * 60);
        break;
      case 'short-break':
        this.setDuration(settings.shortBreakDuration * 60);
        break;
      case 'long-break':
        this.setDuration(settings.longBreakDuration * 60);
        break;
    }

    this.state = STATES.idle;
    this.startTime = null;
  }

  tick() {
    this.remaining--;

    if (this.onTick) {
      this.onTick(this.remaining, this.total);
    }

    if (this.remaining <= 0) {
      this.complete();
    }
  }

  async complete() {
    this.pause();
    this.state = STATES.finished;

    const duration = this.total;

    // 播放声音
    if (this.mode.name === 'focus') {
      audio.playFocusComplete();
    } else {
      audio.playBreakComplete();
    }

    // 发送通知
    await this.sendNotification();

    // 保存记录
    if (this.mode.name === 'focus' && this.currentTask) {
      await storage.addSession({
        task: this.currentTask,
        duration,
        mode: 'focus',
        startedAt: this.startTime ? new Date(this.startTime).toISOString() : new Date().toISOString(),
        completedAt: new Date().toISOString()
      });

      await storage.incrementTaskCount(this.currentTask);
    }

    if (this.onComplete) {
      this.onComplete();
    }
  }

  async sendNotification() {
    try {
      if (window.__TAURI__) {
        const { sendNotification } = await import('@tauri-apps/plugin-notification');
        const message = this.mode.name === 'focus'
          ? '🎉 专注完成！休息一下吧'
          : '⏰ 休息结束，准备开始下一个专注';

        sendNotification({
          title: '番茄时钟',
          body: message
        });
      } else if ('Notification' in window && Notification.permission === 'granted') {
        const message = this.mode.name === 'focus'
          ? '🎉 专注完成！休息一下吧'
          : '⏰ 休息结束，准备开始下一个专注';

        new Notification('番茄时钟', {
          body: message,
          icon: '/icon.png'
        });
      }
    } catch (e) {
      console.error('Failed to send notification:', e);
    }
  }

  getState() {
    return this.state;
  }

  getMode() {
    return this.mode;
  }

  getRemaining() {
    return this.remaining;
  }

  getTotal() {
    return this.total;
  }

  getProgress() {
    return (this.total - this.remaining) / this.total;
  }

  getFormattedTime() {
    const minutes = Math.floor(this.remaining / 60);
    const seconds = this.remaining % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }

  setCurrentTask(task) {
    this.currentTask = task;
  }

  getCurrentTask() {
    return this.currentTask;
  }

  toggle() {
    if (this.state === STATES.running) {
      this.pause();
    } else {
      this.start();
    }
  }

  isRunning() {
    return this.state === STATES.running;
  }
}

// 创建全局实例
export const timer = new PomodoroTimer();
export { STATES, MODES };