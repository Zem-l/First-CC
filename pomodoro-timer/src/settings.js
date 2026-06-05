// 设置管理模块
import { storage } from './storage.js';
import { ui } from './ui.js';
import { timer } from './timer.js';

class SettingsManager {
  constructor() {
    this.settings = {};
  }

  async init() {
    await this.loadSettings();
    this.initEventListeners();
    this.applyTheme();
  }

  async loadSettings() {
    this.settings = storage.getSettings();

    // 更新 UI
    ui.updateSettingsUI(this.settings);
  }

  async saveSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    await storage.updateSettings(this.settings);
  }

  initEventListeners() {
    // 设置面板切换
    const settingsBtn = document.getElementById('settings-btn');
    const closeSettingsBtn = document.getElementById('close-settings');
    const settingsPanel = document.getElementById('settings-panel');
    const settingsOverlay = document.getElementById('settings-overlay');

    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => {
        settingsPanel.classList.add('open');
        settingsOverlay.classList.add('open');
      });
    }

    if (closeSettingsBtn) {
      closeSettingsBtn.addEventListener('click', () => {
        settingsPanel.classList.remove('open');
        settingsOverlay.classList.remove('open');
      });
    }

    if (settingsOverlay) {
      settingsOverlay.addEventListener('click', () => {
        settingsPanel.classList.remove('open');
        settingsOverlay.classList.remove('open');
      });
    }

    // 时长滑块
    const focusSlider = document.getElementById('focus-duration');
    const shortBreakSlider = document.getElementById('short-break-duration');
    const longBreakSlider = document.getElementById('long-break-duration');

    if (focusSlider) {
      focusSlider.addEventListener('input', (e) => {
        const value = parseInt(e.target.value);
        document.getElementById('focus-duration-value').textContent = value;
        this.saveSettings({ focusDuration: value });
        if (timer.mode.name === 'focus' && !timer.isRunning()) {
          timer.reset();
        }
      });
    }

    if (shortBreakSlider) {
      shortBreakSlider.addEventListener('input', (e) => {
        const value = parseInt(e.target.value);
        document.getElementById('short-break-duration-value').textContent = value;
        this.saveSettings({ shortBreakDuration: value });
        if (timer.mode.name === 'short-break' && !timer.isRunning()) {
          timer.reset();
        }
      });
    }

    if (longBreakSlider) {
      longBreakSlider.addEventListener('input', (e) => {
        const value = parseInt(e.target.value);
        document.getElementById('long-break-duration-value').textContent = value;
        this.saveSettings({ longBreakDuration: value });
        if (timer.mode.name === 'long-break' && !timer.isRunning()) {
          timer.reset();
        }
      });
    }

    // 声音开关
    const soundToggle = document.getElementById('sound-toggle');
    if (soundToggle) {
      soundToggle.addEventListener('click', async () => {
        const enabled = soundToggle.classList.contains('active');
        if (enabled) {
          soundToggle.classList.remove('active');
          soundToggle.textContent = '关闭';
        } else {
          soundToggle.classList.add('active');
          soundToggle.textContent = '开启';
        }
        await this.saveSettings({ soundEnabled: !enabled });
        window.dispatchEvent(new CustomEvent('sound-toggled', { detail: { enabled: !enabled } }));
      });
    }

    // 主题切换
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.addEventListener('click', async () => {
        const currentTheme = this.settings.theme || 'dark';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        await this.saveSettings({ theme: newTheme });
        this.applyTheme();
      });
    }
  }

  applyTheme() {
    const theme = this.settings.theme || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  }

  getSettings() {
    return { ...this.settings };
  }
}

// 创建全局实例
export const settingsManager = new SettingsManager();