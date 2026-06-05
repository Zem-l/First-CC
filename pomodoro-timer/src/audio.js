// 音频管理模块
class AudioManager {
  constructor() {
    this.audioContext = null;
    this.enabled = true;
  }

  init() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.error('Web Audio API not supported:', e);
    }
  }

  playBeep(frequency, duration, type = 'sine') {
    if (!this.enabled || !this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.value = frequency;
    oscillator.type = type;

    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration);

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + duration);
  }

  playFocusComplete() {
    // 专注结束：清脆的长音
    this.playBeep(523.25, 0.4, 'sine');   // C5
    setTimeout(() => this.playBeep(659.25, 0.4, 'sine'), 200); // E5
    setTimeout(() => this.playBeep(783.99, 0.5, 'sine'), 400); // G5
  }

  playBreakComplete() {
    // 休息结束：轻快的短音
    this.playBeep(440, 0.3, 'sine');     // A4
    setTimeout(() => this.playBeep(523.25, 0.3, 'sine'), 150); // C5
  }

  playTick() {
    // 计时器走动声（可选）
    this.playBeep(800, 0.02, 'square');
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  isEnabled() {
    return this.enabled;
  }
}

// 创建全局实例
export const audio = new AudioManager();

// 初始化音频上下文
document.addEventListener('click', () => {
  if (!audio.audioContext) {
    audio.init();
  }
}, { once: true });

// 也在按键时初始化
document.addEventListener('keydown', () => {
  if (!audio.audioContext) {
    audio.init();
  }
}, { once: true });