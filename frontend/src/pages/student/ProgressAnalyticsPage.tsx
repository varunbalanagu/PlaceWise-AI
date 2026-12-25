import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { analyticsService } from '../../services/analyticsService';
import { HistoricalAttempt } from '../../types';
import { BarChart3, TrendingUp, Calendar, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

export const ProgressAnalyticsPage: React.FC = () => {
  const [summary, setSummary] = useState<any>(null);
  const [attempts, setAttempts] = useState<HistoricalAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const [sum, att] = await Promise.all([
          analyticsService.getAnalyticsSummary(),
          analyticsService.getHistoricalAttempts(),
        ]);
        setSummary(sum);
        setAttempts(att);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) return <LoadingSkeleton type="dashboard" />;
  if (!summary) return null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Placement Preparation Analytics</h2>
        <p className="text-xs text-slate-500 mt-1">Track score progression across diagnostic tests and mock interview sessions</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <span className="text-xs font-semibold text-slate-500">Readiness Score</span>
          <h3 className="text-3xl font-bold text-brand-600 mt-2">{summary.overallReadinessScore}%</h3>
        </Card>
        <Card>
          <span className="text-xs font-semibold text-slate-500">Total Practice Attempts</span>
          <h3 className="text-3xl font-bold text-slate-900 mt-2">{summary.totalAttempts}</h3>
        </Card>
        <Card>
          <span className="text-xs font-semibold text-slate-500">Average Historical Score</span>
          <h3 className="text-3xl font-bold text-emerald-600 mt-2">{summary.avgScore}%</h3>
        </Card>
      </div>

      <Card title="Score Progression Over Time" subtitle="Monthly readiness trendline">
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={summary.trendData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" />
              <YAxis domain={[50, 100]} />
              <Tooltip />
              <Line type="monotone" dataKey="score" stroke="#0c8de9" strokeWidth={3} dot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="Historical Attempts & Diagnostic Sessions">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 font-semibold">Title</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Score</th>
                <th className="py-3 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attempts.map((att) => (
                <tr key={att.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900">{att.title}</td>
                  <td className="py-3 px-4">
                    <Badge variant={att.type === 'interview' ? 'brand' : 'neutral'}>
                      {att.type.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-slate-500">{att.date}</td>
                  <td className="py-3 px-4 font-bold text-slate-900">{att.scorePercent}%</td>
                  <td className="py-3 px-4">
                    <Badge variant={att.status === 'Passed' || att.status === 'Excellent' ? 'success' : 'warning'}>
                      {att.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
