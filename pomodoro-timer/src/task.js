// 任务管理模块
import { storage } from './storage.js';
import { ui } from './ui.js';

class TaskManager {
  constructor() {
    this.currentTask = '';
  }

  init() {
    const taskInput = document.getElementById('current-task');
    const setTaskBtn = document.getElementById('set-task');

    if (taskInput) {
      taskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          this.setTask();
        }
      });
    }

    if (setTaskBtn) {
      setTaskBtn.addEventListener('click', () => {
        this.setTask();
      });
    }
  }

  setTask() {
    const taskInput = document.getElementById('current-task');
    if (!taskInput) return;

    const taskName = taskInput.value.trim();

    if (taskName) {
      this.currentTask = taskName;
      ui.updateTaskLabel(taskName);
      ui.saveSettings({ lastTask: taskName });
    } else {
      ui.updateTaskLabel('开始你的专注吧！');
    }
  }

  getCurrentTask() {
    return this.currentTask;
  }

  setCurrentTask(task) {
    this.currentTask = task;
  }

  clearTask() {
    this.currentTask = '';
    const taskInput = document.getElementById('current-task');
    if (taskInput) {
      taskInput.value = '';
    }
    ui.updateTaskLabel('开始你的专注吧！');
  }

  loadRecentTasks() {
    const tasks = storage.getTasks();
    return tasks.sort((a, b) => {
      return new Date(b.lastUsed) - new Date(a.lastUsed);
    }).slice(0, 5);
  }
}

// 创建全局实例
export const taskManager = new TaskManager();