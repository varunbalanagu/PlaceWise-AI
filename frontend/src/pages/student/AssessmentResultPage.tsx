import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { assessmentService } from '../../services/assessmentService';
import { AssessmentResult } from '../../types';
import { Award, CheckCircle2, XCircle, ArrowLeft, BarChart3, HelpCircle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export const AssessmentResultPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchResult = async () => {
      setLoading(true);
      try {
        const res = await assessmentService.getAssessmentResult(id || '');
        setResult(res);
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [id]);

  if (loading) return <LoadingSkeleton type="dashboard" />;
  if (!result) return null;

  return (
    <div className="space-y-6">
      <Link to="/student/dashboard" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </Link>

      {/* Score Summary Card */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 md:p-8 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-800">
        <div className="space-y-2 text-center md:text-left">
          <Badge variant={result.passed ? 'success' : 'danger'} className="mb-1">
            {result.passed ? 'ASSESSMENT PASSED' : 'NEEDS IMPROVEMENT'}
          </Badge>
          <h2 className="text-2xl font-bold">Diagnostic Evaluation Report</h2>
          <p className="text-xs text-slate-400">
            Completed on {new Date(result.completedAt).toLocaleDateString()} • Time Taken: {result.timeTakenMinutes} Mins
          </p>
        </div>

        <div className="flex gap-4">
          <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center min-w-32">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">Overall Score</span>
            <span className="text-3xl font-extrabold text-brand-400">{result.scorePercentage}%</span>
          </div>
          <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center min-w-32">
            <span className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">Percentile</span>
            <span className="text-3xl font-extrabold text-emerald-400">{result.percentileRank === null ? '—' : `${result.percentileRank}th`}</span>
          </div>
        </div>
      </div>

      {/* Topic Breakdown Chart */}
      <Card title="Topic-Wise Score Breakdown">
        <div className="h-64 w-full mb-6">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={result.topicBreakdown}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="scorePercent" fill="#0c8de9" radius={[6, 6, 0, 0]} name="Score %" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Answers Review */}
      <Card title="Detailed Answer Key & Explanations">
        <div className="space-y-4">
          {result.answersReview.map((item, idx) => (
            <div key={item.question.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2">
                  {item.isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">
                      Q{idx + 1}. {item.question.stem}
                    </h4>
                    <span className="text-[10px] text-slate-500">{item.question.topic} • {item.question.difficulty}</span>
                  </div>
                </div>
                <Badge variant={item.isCorrect ? 'success' : 'danger'}>
                  {item.isCorrect ? 'Correct' : 'Incorrect'}
                </Badge>
              </div>

              <div className="bg-white p-3 rounded-lg border border-slate-200 text-xs text-slate-700 space-y-1">
                <p><strong>Explanation:</strong> {item.question.explanation}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
