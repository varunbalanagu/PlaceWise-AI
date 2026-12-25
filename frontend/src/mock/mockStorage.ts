import {
  User,
  StudentProfile,
  PlacementDrive,
  StudyTask,
  Question,
  AppNotification,
  DriveApplicant,
  LearningResource,
  MlModelMetric,
  AuditLog,
  HistoricalAttempt
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_STUDENT_PROFILE,
  INITIAL_DRIVES,
  INITIAL_QUESTIONS,
  INITIAL_STUDY_TASKS,
  INITIAL_NOTIFICATIONS,
  INITIAL_APPLICANTS,
  INITIAL_RESOURCES,
  INITIAL_ML_METRICS,
  INITIAL_AUDIT_LOGS,
  INITIAL_HISTORICAL_ATTEMPTS
} from './mockData';

const STORAGE_KEYS = {
  USERS: 'prepmate_users',
  PROFILE: 'prepmate_student_profile',
  DRIVES: 'prepmate_placement_drives',
  QUESTIONS: 'prepmate_questions',
  TASKS: 'prepmate_study_tasks',
  NOTIFICATIONS: 'prepmate_notifications',
  APPLICANTS: 'prepmate_drive_applicants',
  RESOURCES: 'prepmate_learning_resources',
  ML_METRICS: 'prepmate_ml_metrics',
  AUDIT_LOGS: 'prepmate_audit_logs',
  ATTEMPTS: 'prepmate_attempts',
  CURRENT_USER_ID: 'prepmate_current_user_id',
};

function getStored<T>(key: string, fallback: T): T {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : fallback;
  } catch {
    return fallback;
  }
}

function setStored<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error('Failed to write to localStorage', e);
  }
}

export const mockStorage = {
  // Users
  getUsers: (): User[] => getStored(STORAGE_KEYS.USERS, INITIAL_USERS),
  setUsers: (users: User[]): void => setStored(STORAGE_KEYS.USERS, users),
  getCurrentUserId: (): string => getStored(STORAGE_KEYS.CURRENT_USER_ID, 'user-student-1'),
  setCurrentUserId: (id: string): void => setStored(STORAGE_KEYS.CURRENT_USER_ID, id),

  // Student Profile
  getStudentProfile: (): StudentProfile => getStored(STORAGE_KEYS.PROFILE, INITIAL_STUDENT_PROFILE),
  setStudentProfile: (profile: StudentProfile): void => setStored(STORAGE_KEYS.PROFILE, profile),

  // Drives
  getDrives: (): PlacementDrive[] => getStored(STORAGE_KEYS.DRIVES, INITIAL_DRIVES),
  setDrives: (drives: PlacementDrive[]): void => setStored(STORAGE_KEYS.DRIVES, drives),

  // Questions
  getQuestions: (): Question[] => getStored(STORAGE_KEYS.QUESTIONS, INITIAL_QUESTIONS),
  setQuestions: (questions: Question[]): void => setStored(STORAGE_KEYS.QUESTIONS, questions),

  // Study Tasks
  getStudyTasks: (): StudyTask[] => getStored(STORAGE_KEYS.TASKS, INITIAL_STUDY_TASKS),
  setStudyTasks: (tasks: StudyTask[]): void => setStored(STORAGE_KEYS.TASKS, tasks),

  // Notifications
  getNotifications: (): AppNotification[] => getStored(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS),
  setNotifications: (notifs: AppNotification[]): void => setStored(STORAGE_KEYS.NOTIFICATIONS, notifs),

  // Applicants
  getApplicants: (): DriveApplicant[] => getStored(STORAGE_KEYS.APPLICANTS, INITIAL_APPLICANTS),
  setApplicants: (applicants: DriveApplicant[]): void => setStored(STORAGE_KEYS.APPLICANTS, applicants),

  // Resources
  getResources: (): LearningResource[] => getStored(STORAGE_KEYS.RESOURCES, INITIAL_RESOURCES),
  setResources: (res: LearningResource[]): void => setStored(STORAGE_KEYS.RESOURCES, res),

  // ML Metrics
  getMlMetrics: (): MlModelMetric[] => getStored(STORAGE_KEYS.ML_METRICS, INITIAL_ML_METRICS),
  setMlMetrics: (metrics: MlModelMetric[]): void => setStored(STORAGE_KEYS.ML_METRICS, metrics),

  // Audit Logs
  getAuditLogs: (): AuditLog[] => getStored(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS),
  addAuditLog: (log: Omit<AuditLog, 'id' | 'timestamp'>): void => {
    const current = getStored(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
    const newLog: AuditLog = {
      ...log,
      id: `log-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    setStored(STORAGE_KEYS.AUDIT_LOGS, [newLog, ...current]);
  },

  // Attempts
  getAttempts: (): HistoricalAttempt[] => getStored(STORAGE_KEYS.ATTEMPTS, INITIAL_HISTORICAL_ATTEMPTS),
  addAttempt: (attempt: Omit<HistoricalAttempt, 'id'>): void => {
    const current = getStored(STORAGE_KEYS.ATTEMPTS, INITIAL_HISTORICAL_ATTEMPTS);
    const newAttempt: HistoricalAttempt = {
      ...attempt,
      id: `att-${Date.now()}`,
    };
    setStored(STORAGE_KEYS.ATTEMPTS, [newAttempt, ...current]);
  },
};
