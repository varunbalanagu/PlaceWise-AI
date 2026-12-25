import { apiRequest } from './apiClient';
import { mockStorage } from '../mock/mockStorage';
import { StudentProfile, Skill } from '../types';

export const profileService = {
  getProfile: async (): Promise<StudentProfile> => {
    return apiRequest('GET', '/student/profile', null, () => {
      return mockStorage.getStudentProfile();
    });
  },

  updateProfile: async (updates: Partial<StudentProfile>): Promise<StudentProfile> => {
    return apiRequest('PUT', '/student/profile', updates, () => {
      const current = mockStorage.getStudentProfile();
      const updated = { ...current, ...updates };
      mockStorage.setStudentProfile(updated);
      return updated;
    });
  },

  addSkill: async (skill: Omit<Skill, 'id'>): Promise<StudentProfile> => {
    return apiRequest('POST', '/student/skills', skill, () => {
      const current = mockStorage.getStudentProfile();
      const newSkill: Skill = {
        ...skill,
        id: `sk-${Date.now()}`,
      };
      const updatedSkills = [...current.skills, newSkill];
      const updated = { ...current, skills: updatedSkills };
      mockStorage.setStudentProfile(updated);
      return updated;
    });
  },
};
