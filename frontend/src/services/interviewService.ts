import { apiRequest } from './apiClient';
import { mockStorage } from '../mock/mockStorage';
import { MockInterviewSetup, InterviewSession, InterviewFeedback, InterviewMessage } from '../types';

export const interviewService = {
  startSession: async (setup: MockInterviewSetup): Promise<InterviewSession> => {
    return apiRequest('POST', '/interviews', setup, () => {
      const initialMessage: InterviewMessage = {
        id: `msg-${Date.now()}`,
        sender: 'ai',
        text: `Hello Alex! Welcome to your ${setup.type} Mock Interview for the position of ${setup.targetRole}. Let's begin with our first question: Can you explain a complex project you developed recently and the key technical trade-offs you made?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      const session: InterviewSession = {
        id: `sess-${Date.now()}`,
        setup,
        status: 'in_progress',
        messages: [initialMessage],
        currentQuestionIndex: 1,
        totalQuestions: 4,
        startedAt: new Date().toISOString(),
      };
      localStorage.setItem(`prepmate_interview_${session.id}`, JSON.stringify(session));
      return session;
    });
  },

  submitUserResponse: async (
    sessionId: string,
    userText: string,
  ): Promise<InterviewSession> => {
    return apiRequest('POST', `/interviews/${sessionId}/responses`, { userText }, () => {
      const session = JSON.parse(localStorage.getItem(`prepmate_interview_${sessionId}`) || 'null') as InterviewSession | null;
      if (!session) throw new Error('Demo interview session is unavailable.');
      const userMessage: InterviewMessage = {
        id: `user-${Date.now()}`,
        sender: 'user',
        text: userText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      const nextQuestion = session.currentQuestionIndex + 1;
      const questions = [
        'How did you handle edge cases and reliability in that project?',
        'How would you prioritize competing requirements from stakeholders?',
        'What would you improve if you built that system again?',
      ];
      const nextMessage: InterviewMessage | null = nextQuestion <= session.totalQuestions
        ? {
            id: `msg-${Date.now()}`,
            sender: 'ai',
            text: questions[session.currentQuestionIndex - 1],
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          }
        : null;
      const updated: InterviewSession = {
        ...session,
        status: nextMessage ? 'in_progress' : 'completed',
        currentQuestionIndex: Math.min(nextQuestion, session.totalQuestions),
        messages: [...session.messages, userMessage, ...(nextMessage ? [nextMessage] : [])],
      };
      localStorage.setItem(`prepmate_interview_${sessionId}`, JSON.stringify(updated));
      return updated;
    });
  },

  getFeedback: async (sessionId: string): Promise<InterviewFeedback> => {
    return apiRequest('GET', `/interviews/${sessionId}/feedback`, null, () => {
      throw new Error('Interview evaluation is unavailable because no evaluation service is configured.');
    });
  },
};
