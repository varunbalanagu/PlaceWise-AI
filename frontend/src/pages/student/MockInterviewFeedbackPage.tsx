import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { interviewService } from '../../services/interviewService';
import { InterviewFeedback } from '../../types';
import { Award, ArrowLeft, CheckCircle2, AlertTriangle, Lightbulb } from 'lucide-react';

export const MockInterviewFeedbackPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [feedback, setFeedback] = useState<InterviewFeedback | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchFeedback = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await interviewService.getFeedback(id || 'sess-1');
      setFeedback(data);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Interview feedback is unavailable.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedback();
  }, [id]);

  if (loading) return <LoadingSkeleton type="dashboard" />;
  if (error) {
    return (
      <Card title="Interview evaluation unavailable">
        <p className="text-sm text-slate-600">
          Your practice responses remain saved. No AI score or feedback is available until an evaluation service is configured.
          {error ? ` ${error}` : ''}
        </p>
        <button type="button" onClick={fetchFeedback} className="mt-4 text-sm font-semibold text-brand-700 hover:underline">
          Retry evaluation
        </button>
      </Card>
    );
  }
  if (!feedback) return null;

  return (
    <div className="space-y-6">
      <Link to="/student/dashboard" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      <div className="bg-slate-900 text-white rounded-2xl p-6 md:p-8 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
        <div>
          <Badge variant="success" className="mb-2">MOCK INTERVIEW EVALUATION</Badge>
          <h2 className="text-2xl font-bold">AI Performance Feedback Report</h2>
          <p className="text-xs text-slate-400 mt-1">Multi-criteria natural language evaluation based on industry hiring rubrics</p>
        </div>

        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center min-w-36">
          <span className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">Overall Score</span>
          <span className="text-4xl font-extrabold text-brand-400">{feedback.overallScore}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Communication Clarity', score: feedback.communicationScore },
          { label: 'Technical Depth', score: feedback.technicalAccuracyScore },
          { label: 'Problem Solving (STAR)', score: feedback.problemSolvingScore },
          { label: 'Confidence & Delivery', score: feedback.confidenceScore },
        ].map((dim) => (
          <Card key={dim.label}>
            <span className="text-xs font-semibold text-slate-500 block mb-2">{dim.label}</span>
            <ProgressBar value={dim.score} color={dim.score >= 80 ? 'emerald' : 'brand'} />
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Observed Strengths">
          <ul className="space-y-2 text-xs text-slate-700">
            {feedback.strengths.map((str, idx) => (
              <li key={idx} className="flex items-start gap-2 bg-emerald-50/50 p-2.5 rounded-lg border border-emerald-100">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{str}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Target Improvement Areas">
          <ul className="space-y-2 text-xs text-slate-700">
            {feedback.areasOfImprovement.map((area, idx) => (
              <li key={idx} className="flex items-start gap-2 bg-amber-50/50 p-2.5 rounded-lg border border-amber-100">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{area}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Question-by-Question AI Review">
        <div className="space-y-4">
          {feedback.questionReviews.map((rev, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
              <div className="flex justify-between items-start gap-2">
                <h4 className="text-xs font-bold text-slate-900">Q{idx + 1}. {rev.questionText}</h4>
                <Badge variant={rev.score >= 85 ? 'success' : 'neutral'}>Score: {rev.score}%</Badge>
              </div>

              <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs text-slate-700">
                <p className="font-semibold text-slate-500 mb-1">Your Stated Response:</p>
                <p className="italic text-slate-600">"{rev.userResponse}"</p>
              </div>

              <div className="bg-brand-50 p-3 rounded-lg border border-brand-200 text-xs text-brand-900 flex items-start gap-2">
                <Lightbulb className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-0.5">AI Recommended Enhancement:</p>
                  <p className="text-brand-800">{rev.suggestedAnswer}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
