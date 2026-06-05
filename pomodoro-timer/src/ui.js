// UI 管理模块
class UIManager {
  constructor() {
    this.elements = {
      timeDisplay: document.getElementById('time-display'),
      taskLabel: document.getElementById('task-label'),
      progressCircle: document.querySelector('.progress-ring__circle'),
      startBtn: document.getElementById('start-btn'),
      pauseBtn: document.getElementById('pause-btn'),
      resetBtn: document.getElementById('reset-btn'),
      modeButtons: document.querySelectorAll('.mode-btn'),
      todayCount: document.getElementById('today-count'),
      totalTime: document.getElementById('total-time'),
      timerContainer: document.querySelector('.timer-container')
    };

    // 圆形进度条周长
    this.circleCircumference = 2 * Math.PI * 90;
    this.elements.progressCircle.style.strokeDasharray = `${this.circleCircumference} ${this.circleCircumference}`;
    this.elements.progressCircle.style.strokeDashoffset = this.circleCircumference;
  }

  init() {
    // 模式切换按钮
    this.elements.modeButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mode');
        window.dispatchEvent(new CustomEvent('mode-change', { detail: { mode } }));
      });
    });

    // 控制按钮
    this.elements.startBtn?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('timer-start'));
    });

    this.elements.pauseBtn?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('timer-pause'));
    });

    this.elements.resetBtn?.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('timer-reset'));
    });
  }

  updateTimeDisplay(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    const formatted = `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;

    if (this.elements.timeDisplay) {
      this.elements.timeDisplay.textContent = formatted;
    }

    // 更新页面标题
    document.title = `${formatted} - 番茄时钟`;
  }

  updateProgress(progress) {
    const offset = this.circleCircumference * (1 - progress);
    this.elements.progressCircle.style.strokeDashoffset = offset;
  }

  updateTaskLabel(text) {
    if (this.elements.taskLabel) {
      this.elements.taskLabel.textContent = text;
    }
  }

  updateMode(mode) {
    // 更新模式按钮状态
    this.elements.modeButtons.forEach(btn => {
      const btnMode = btn.getAttribute('data-mode');
      if (btnMode === mode.name) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // 更新任务标签
    if (mode.name === 'focus') {
      this.updateTaskLabel(document.getElementById('current-task')?.value || '开始你的专注吧！');
    } else {
      this.updateTaskLabel(mode.displayName + '时间');
    }
  }

  setRunningState(isRunning) {
    if (isRunning) {
      this.elements.startBtn.style.display = 'none';
      this.elements.pauseBtn.style.display = 'flex';
      this.elements.timerContainer.classList.add('running');
    } else {
      this.elements.startBtn.style.display = 'flex';
      this.elements.pauseBtn.style.display = 'none';
      this.elements.timerContainer.classList.remove('running');
    }
  }

  updateStats(stats) {
    if (this.elements.todayCount) {
      this.elements.todayCount.textContent = stats.count;
    }
    if (this.elements.totalTime) {
      this.elements.totalTime.textContent = `${stats.totalMinutes}分`;
    }
  }

  updateSettingsUI(settings) {
    // 更新时长滑块
    const focusSlider = document.getElementById('focus-duration');
    const shortBreakSlider = document.getElementById('short-break-duration');
    const longBreakSlider = document.getElementById('long-break-duration');

    if (focusSlider) {
      focusSlider.value = settings.focusDuration || 25;
      document.getElementById('focus-duration-value').textContent = settings.focusDuration || 25;
    }

    if (shortBreakSlider) {
      shortBreakSlider.value = settings.shortBreakDuration || 5;
      document.getElementById('short-break-duration-value').textContent = settings.shortBreakDuration || 5;
    }

    if (longBreakSlider) {
      longBreakSlider.value = settings.longBreakDuration || 15;
      document.getElementById('long-break-duration-value').textContent = settings.longBreakDuration || 15;
    }

    // 更新声音开关
    const soundToggle = document.getElementById('sound-toggle');
    if (soundToggle) {
      if (settings.soundEnabled === false) {
        soundToggle.classList.remove('active');
        soundToggle.textContent = '关闭';
      } else {
        soundToggle.classList.add('active');
        soundToggle.textContent = '开启';
      }
    }
  }

  async saveSettings(newSettings) {
    try {
      if (window.__TAURI__) {
        const { Store } = await import('@tauri-apps/plugin-store');
        const store = await Store.load('settings.json', { autoSave: true });
        const settings = await store.get('settings') || {};
        await store.set('settings', { ...settings, ...newSettings });
      }
    } catch (e) {
      console.error('Failed to save settings:', e);
    }
  }
}

// 创建全局实例
export const ui = new UIManager();