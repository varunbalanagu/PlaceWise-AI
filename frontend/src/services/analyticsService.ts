import { apiRequest } from './apiClient';
import { mockStorage } from '../mock/mockStorage';
import { HistoricalAttempt } from '../types';

export const analyticsService = {
  getHistoricalAttempts: async (): Promise<HistoricalAttempt[]> => {
    return apiRequest('GET', '/student/analytics/attempts', null, () => {
      return mockStorage.getAttempts();
    });
  },

  getAnalyticsSummary: async () => {
    return apiRequest('GET', '/student/analytics/summary', null, () => {
      const profile = mockStorage.getStudentProfile();
      const attempts = mockStorage.getAttempts();

      const totalAttempts = attempts.length;
      const avgScore = Math.round(attempts.reduce((a, b) => a + b.scorePercent, 0) / (totalAttempts || 1));

      const trendData = [
        { month: 'Jul', score: 62 },
        { month: 'Aug', score: 68 },
        { month: 'Sep', score: 74 },
        { month: 'Oct', score: profile.overallReadinessScore },
      ];

      const topicRadar = profile.skills.map((s) => ({
        subject: s.name,
        score: s.masteryPercent,
        fullMark: 100,
      }));

      return {
        overallReadinessScore: profile.overallReadinessScore,
        totalAttempts,
        avgScore,
        trendData,
        topicRadar,
      };
    });
  },
};
