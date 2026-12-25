import { apiRequest } from './apiClient';
import { mockStorage } from '../mock/mockStorage';
import { DiagnosticAssessment, AssessmentResult, Question, QuestionAnswerSubmission } from '../types';

const savedResults = new Map<string, AssessmentResult>();

export const assessmentService = {
  getDiagnosticAssessment: async (id: string = 'diag-full-01'): Promise<DiagnosticAssessment> => {
    return apiRequest('GET', `/assessments/${id}`, null, () => {
      const questions = mockStorage.getQuestions();
      return {
        id,
        title: 'Comprehensive National Diagnostic Assessment 2026',
        durationMinutes: 45,
        totalQuestions: questions.length,
        topicsCovered: ['Data Structures & Algorithms', 'Dynamic Programming', 'System Design Primitives', 'Quantitative Aptitude'],
        questions,
      };
    });
  },

  submitAssessment: async (
    assessmentId: string,
    answers: QuestionAnswerSubmission[]
  ): Promise<AssessmentResult> => {
    return apiRequest('POST', `/assessments/${assessmentId}/submit`, { answers }, () => {
      const questions = mockStorage.getQuestions();
      let correctCount = 0;

      const answersReview = questions.map((q) => {
        const userSub = answers.find((a) => a.questionId === q.id);
        const isCorrect = userSub?.selectedOptionId === q.correctOptionId;
        if (isCorrect) correctCount++;
        return {
          question: q,
          userSelectedOptionId: userSub?.selectedOptionId || '',
          isCorrect,
        };
      });

      const scorePercentage = Math.round((correctCount / questions.length) * 100);

      const topicMap: Record<string, { total: number; correct: number }> = {};
      answersReview.forEach((item) => {
        const topic = item.question.topic;
        if (!topicMap[topic]) topicMap[topic] = { total: 0, correct: 0 };
        topicMap[topic].total += 1;
        if (item.isCorrect) topicMap[topic].correct += 1;
      });

      const topicBreakdown = Object.keys(topicMap).map((topic) => ({
        topic,
        total: topicMap[topic].total,
        correct: topicMap[topic].correct,
        scorePercent: Math.round((topicMap[topic].correct / topicMap[topic].total) * 100),
      }));

      const result: AssessmentResult = {
        assessmentId,
        submissionId: `sub-${Date.now()}`,
        scorePercentage,
        totalQuestions: questions.length,
        correctAnswersCount: correctCount,
        percentileRank: null,
        passed: scorePercentage >= 60,
        timeTakenMinutes: 18,
        completedAt: new Date().toISOString(),
        topicBreakdown,
        answersReview,
      };
      savedResults.set(result.submissionId, result);
      localStorage.setItem(`prepmate_assessment_result_${result.submissionId}`, JSON.stringify(result));

      // Add to historical attempts
      mockStorage.addAttempt({
        type: 'assessment',
        title: 'Comprehensive National Diagnostic Assessment 2026',
        date: new Date().toISOString().split('T')[0],
        scorePercent: scorePercentage,
        status: scorePercentage >= 70 ? 'Passed' : 'Needs Practice',
        detailId: assessmentId,
      });

      return result;
    });
  },

  getAssessmentResult: async (id: string): Promise<AssessmentResult> => {
    const stored = localStorage.getItem(`prepmate_assessment_result_${id}`);
    const saved = savedResults.get(id) || (stored ? JSON.parse(stored) as AssessmentResult : undefined);
    if (saved) return saved;
    return apiRequest<AssessmentResult>(
      'GET',
      id.startsWith('diag-') ? `/assessments/${id}/result` : `/assessment-attempts/${id}`,
      null,
      () => {
        const result = savedResults.get(id);
        const persisted = localStorage.getItem(`prepmate_assessment_result_${id}`);
        if (result) return result;
        if (persisted) return JSON.parse(persisted) as AssessmentResult;
        throw new Error('No saved assessment result was found.');
      }
    );
  },

  getQuestionBank: async (topic?: string, difficulty?: string): Promise<Question[]> => {
    return apiRequest('GET', '/questions', { topic, difficulty }, () => {
      let questions = mockStorage.getQuestions();
      if (topic && topic !== 'all') {
        questions = questions.filter((q) => q.topic.toLowerCase() === topic.toLowerCase());
      }
      if (difficulty && difficulty !== 'all') {
        questions = questions.filter((q) => q.difficulty.toLowerCase() === difficulty.toLowerCase());
      }
      return questions;
    });
  },

  createQuestion: async (question: Omit<Question, 'id'>): Promise<Question> => {
    return apiRequest('POST', '/questions', question, () => {
      const questions = mockStorage.getQuestions();
      const newQ: Question = {
        ...question,
        id: `q-${Date.now()}`,
      };
      mockStorage.setQuestions([newQ, ...questions]);
      return newQ;
    });
  },
};
