export type UserRole = 'student' | 'officer' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  department?: string;
  targetGradYear?: number;
  onboarded?: boolean;
  createdAt: string;
  status: 'active' | 'suspended' | 'pending';
}

export interface Skill {
  id: string;
  name: string;
  category: 'Aptitude' | 'DSA' | 'System Design' | 'Web Tech' | 'Core CS' | 'Soft Skills';
  masteryPercent: number; // 0-100
  verified?: boolean;
}

export interface StudentProfile {
  userId: string;
  cgpa: number;
  branch: string;
  graduationYear: number;
  backlogs: number;
  skills: Skill[];
  targetCompanies: string[];
  resumeUrl?: string;
  overallReadinessScore: number; // 0-100
}

export interface PlacementDrive {
  id: string;
  companyName: string;
  companyLogo?: string;
  roleTitle: string;
  ctcLpa: number;
  location: string;
  driveDate: string;
  deadline: string;
  status: 'draft' | 'published' | 'closed';
  eligibleBranches: string[];
  minCgpa: number;
  maxBacklogs: number;
  requiredSkills: { name: string; minMasteryPercent: number }[];
  description: string;
  selectionProcess: string[];
  totalApplicantsCount: number;
  isApplied?: boolean;
}

export interface SkillGapItem {
  skillName: string;
  requiredPercent: number;
  currentPercent: number;
  gapPercent: number; // required - current
  status: 'proficient' | 'needs_improvement' | 'critical_gap';
  recommendedResources: { title: string; type: 'article' | 'video' | 'practice'; url: string }[];
}

export interface DriveSkillGap {
  driveId: string;
  driveTitle: string;
  companyName: string;
  readinessPercentage: number;
  isEligible: boolean;
  eligibilityReasons: string[];
  skillGaps: SkillGapItem[];
}

export interface QuestionOption {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  topic: string;
  category: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  stem: string;
  options: QuestionOption[];
  correctOptionId: string;
  explanation: string;
  codeSnippet?: string;
}

export interface DiagnosticAssessment {
  id: string;
  title: string;
  durationMinutes: number;
  totalQuestions: number;
  topicsCovered: string[];
  questions: Question[];
}

export interface QuestionAnswerSubmission {
  questionId: string;
  selectedOptionId: string;
  timeSpentSeconds: number;
  flagged?: boolean;
}

export interface AssessmentResult {
  assessmentId: string;
  submissionId: string;
  scorePercentage: number;
  totalQuestions: number;
  correctAnswersCount: number;
  percentileRank: number | null;
  passed: boolean;
  timeTakenMinutes: number;
  completedAt: string;
  topicBreakdown: {
    topic: string;
    total: number;
    correct: number;
    scorePercent: number | null;
  }[];
  answersReview: {
    question: Question;
    userSelectedOptionId: string;
    isCorrect: boolean;
  }[];
}

export interface StudyTask {
  id: string;
  title: string;
  category: 'Aptitude' | 'DSA' | 'System Design' | 'Soft Skills' | 'Web Tech' | 'Core CS';
  estimatedMinutes: number;
  completed: boolean;
  dueDate: string;
  priority: 'High' | 'Medium' | 'Low';
}

export interface MockInterviewSetup {
  type: 'Technical' | 'HR' | 'System Design' | 'Behavioral';
  targetRole: string;
  difficulty: 'Junior' | 'Mid-Level' | 'Senior';
  durationMinutes: number;
}

export interface InterviewMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
}

export interface InterviewSession {
  id: string;
  setup: MockInterviewSetup;
  status: 'in_progress' | 'completed';
  messages: InterviewMessage[];
  currentQuestionIndex: number;
  totalQuestions: number;
  startedAt: string;
}

export interface InterviewFeedback {
  sessionId: string;
  overallScore: number; // 0-100
  communicationScore: number;
  technicalAccuracyScore: number;
  problemSolvingScore: number;
  confidenceScore: number;
  strengths: string[];
  areasOfImprovement: string[];
  questionReviews: {
    questionText: string;
    userResponse: string;
    score: number;
    suggestedAnswer: string;
    feedback: string;
  }[];
}

export interface HistoricalAttempt {
  id: string;
  type: 'assessment' | 'interview';
  title: string;
  date: string;
  scorePercent: number;
  status: 'Passed' | 'Needs Practice' | 'Excellent';
  detailId: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'drive' | 'assessment' | 'interview' | 'study';
  read: boolean;
  actionUrl?: string;
}

export interface DriveApplicant {
  id: string;
  studentId: string;
  studentName: string;
  email: string;
  branch: string;
  cgpa: number;
  appliedDate: string;
  readinessPercent: number;
  isEligible: boolean;
  status: 'Applied' | 'Shortlisted' | 'Interview Scheduled' | 'Rejected' | 'Selected';
}

export interface LearningResource {
  id: string;
  title: string;
  category: string;
  type: 'Article' | 'Video' | 'CheatSheet' | 'PracticeSet';
  url: string;
  author: string;
  readTimeMinutes: number;
  tags: string[];
}

export interface MlModelMetric {
  name: string;
  status: 'healthy' | 'degraded' | 'offline';
  latencyMs: number | null;
  throughputRpm: number | null;
  accuracyScore: number | null;
  version: string;
  lastTrained: string;
}

export interface MlTrainingStatus {
  name: string;
  status: 'awaiting_dataset' | 'training' | 'ready' | 'failed';
  stage: string;
  progressPercent: number;
  message: string;
  trainingExamples: number;
  skillLabels: number;
  datasetSource: 'synthetic_demo' | 'user_supplied' | 'unlabelled' | 'mixed' | null;
  evaluation: { metric: string; value: number; holdoutExamples: number; note: string } | null;
  modelVersion: string | null;
  updatedAt: string | null;
  error: string | null;
  artifactAvailable: boolean;
}

export interface MlSkillGapReport {
  modelVersion: string;
  analysisSource: 'trained_ml_model';
  datasetSource: 'synthetic_demo' | 'user_supplied' | 'unlabelled' | 'mixed';
  requiredMasteryPolicyPercent: number;
  readinessPercentage: number | null;
  skillGaps: Array<{
    skillName: string;
    requiredPercent: number;
    currentPercent: number;
    gapPercent: number;
    confidence: number;
    status: 'proficient' | 'needs_improvement' | 'critical_gap';
  }>;
  recommendedTestTopics: string[];
  recommendedTests: Array<{
    topic: string;
    questionCount: number;
    assessments: Array<{ id: string; title: string }>;
    available: boolean;
  }>;
  generatedAssessment?: {
    id: string;
    title: string;
    durationMinutes: number;
    questionCount: number;
    topicsCovered: string[];
  };
  message: string | null;
}

export interface MlPlaygroundRequest {
  jobDescription: string;
  requiredMasteryPercent: number;
  studentSkills: Array<{ name: string; masteryPercent: number }>;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  ipAddress: string;
  severity: 'info' | 'warning' | 'critical';
}
