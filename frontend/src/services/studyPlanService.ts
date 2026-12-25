import { apiRequest } from './apiClient';
import { mockStorage } from '../mock/mockStorage';
import { StudyTask } from '../types';

export const studyPlanService = {
  getStudyTasks: async (): Promise<StudyTask[]> => {
    return apiRequest('GET', '/student/study-plan', null, () => {
      return mockStorage.getStudyTasks();
    });
  },

  toggleTaskCompletion: async (taskId: string, completed: boolean): Promise<StudyTask[]> => {
    return apiRequest('PATCH', `/student/study-plan/${taskId}`, { completed }, () => {
      const tasks = mockStorage.getStudyTasks();
      const updated = tasks.map((t) => (t.id === taskId ? { ...t, completed } : t));
      mockStorage.setStudyTasks(updated);
      return updated;
    });
  },

  addCustomTask: async (task: Omit<StudyTask, 'id' | 'completed'>): Promise<StudyTask> => {
    const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)
      ? task.dueDate
      : new Date().toISOString().slice(0, 10);
    return apiRequest('POST', '/student/study-plan', { ...task, dueDate }, () => {
      const tasks = mockStorage.getStudyTasks();
      const newTask: StudyTask = {
        ...task,
        id: `task-${Date.now()}`,
        completed: false,
      };
      const updated = [newTask, ...tasks];
      mockStorage.setStudyTasks(updated);
      return newTask;
    });
  },

  generateStudyPlan: async (): Promise<StudyTask[]> => {
    return apiRequest('POST', '/study-plans/generate', {}, () => {
      const tasks = mockStorage.getStudyTasks();
      if (tasks.length) return tasks;
      throw new Error('Complete a diagnostic assessment or add verified skills before generating a targeted study plan.');
    });
  },
};
