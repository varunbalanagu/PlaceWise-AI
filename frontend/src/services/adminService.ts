import { apiRequest } from './apiClient';
import { mockStorage } from '../mock/mockStorage';
import {
  User,
  LearningResource,
  MlModelMetric,
  AuditLog,
  MlPlaygroundRequest,
  MlSkillGapReport,
  MlTrainingStatus,
} from '../types';

export const adminService = {
  getUsers: async (): Promise<User[]> => {
    return apiRequest('GET', '/admin/users', null, () => {
      return mockStorage.getUsers();
    });
  },

  updateUserStatus: async (userId: string, status: 'active' | 'suspended'): Promise<User[]> => {
    return apiRequest('PATCH', `/admin/users/${userId}`, { status }, () => {
      const users = mockStorage.getUsers();
      const updated = users.map((u) => (u.id === userId ? { ...u, status } : u));
      mockStorage.setUsers(updated);
      return updated;
    });
  },

  getResources: async (): Promise<LearningResource[]> => {
    return apiRequest('GET', '/admin/resources', null, () => {
      return mockStorage.getResources();
    });
  },

  createResource: async (res: Omit<LearningResource, 'id'>): Promise<LearningResource> => {
    return apiRequest('POST', '/admin/resources', res, () => {
      const resources = mockStorage.getResources();
      const newRes: LearningResource = {
        ...res,
        id: `res-${Date.now()}`,
      };
      mockStorage.setResources([newRes, ...resources]);
      return newRes;
    });
  },

  getMlMetrics: async (): Promise<MlModelMetric[]> => {
    return apiRequest('GET', '/admin/ml', null, () => {
      return mockStorage.getMlMetrics();
    });
  },

  getMlTrainingStatus: async (): Promise<MlTrainingStatus> => {
    return apiRequest('GET', '/admin/ml/training-status', null, () => ({
      name: 'Job Description Skill Extractor',
      status: 'awaiting_dataset',
      stage: 'waiting_for_labeled_data',
      progressPercent: 0,
      message: 'Provide a reviewed, labeled job-description dataset and train the model to enable ML analysis.',
      trainingExamples: 0,
      skillLabels: 0,
      datasetSource: null,
      evaluation: null,
      modelVersion: null,
      updatedAt: null,
      error: null,
      artifactAvailable: false,
    }));
  },

  startMlTraining: async (csvContent: string): Promise<{ status: string; message: string }> => {
    return apiRequest('POST', '/admin/ml/train', { csvContent }, () => {
      throw new Error('Model training requires the backend and is unavailable in demo mode.');
    });
  },

  getMlDemoDataset: async (): Promise<{ csvContent: string; datasetSource: 'synthetic_demo' }> => {
    return apiRequest('GET', '/admin/ml/demo-dataset', null, () => {
      throw new Error('The sample dataset requires the backend and is unavailable in demo mode.');
    });
  },

  analyzeMlModel: async (payload: MlPlaygroundRequest): Promise<MlSkillGapReport> => {
    return apiRequest('POST', '/admin/ml/analyze', payload, () => {
      throw new Error('ML testing requires the backend and a trained model. Switch off mock mode and train a dataset first.');
    });
  },

  getAuditLogs: async (): Promise<AuditLog[]> => {
    return apiRequest('GET', '/admin/audit-logs', null, () => {
      return mockStorage.getAuditLogs();
    });
  },
};
