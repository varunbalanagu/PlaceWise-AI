import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { assessmentService } from '../../services/assessmentService';
import { DiagnosticAssessment } from '../../types';
import { Clock, HelpCircle, CheckCircle, Play, FileText, ArrowRight } from 'lucide-react';

export const DiagnosticOverviewPage: React.FC = () => {
  const [assessment, setAssessment] = useState<DiagnosticAssessment | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAss = async () => {
      setLoading(true);
      try {
        const data = await assessmentService.getDiagnosticAssessment();
        setAssessment(data);
      } finally {
        setLoading(false);
      }
    };
    fetchAss();
  }, []);

  if (loading) return <LoadingSkeleton type="dashboard" />;
  if (!assessment) return null;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="bg-gradient-to-r from-brand-700 to-slate-900 text-white rounded-2xl p-6 md:p-8 shadow-xl">
        <Badge variant="brand" className="mb-3 bg-brand-500/30 text-white border-brand-400">
          NATIONAL DIAGNOSTIC TEST 2026
        </Badge>
        <h2 className="text-2xl md:text-3xl font-bold">{assessment.title}</h2>
        <p className="text-xs md:text-sm text-slate-300 mt-2 max-w-2xl">
          Evaluate your multi-topic placement readiness across Data Structures, Dynamic Programming, System Design, and Quantitative Aptitude.
        </p>

        <div className="mt-6 flex flex-wrap gap-4 text-xs">
          <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
            <Clock className="w-4 h-4 text-brand-300" />
            <span>Duration: <strong>{assessment.durationMinutes} Minutes</strong></span>
          </div>
          <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg border border-white/10">
            <HelpCircle className="w-4 h-4 text-emerald-300" />
            <span>Questions: <strong>{assessment.totalQuestions} Questions</strong></span>
          </div>
        </div>
      </div>

      <Card title="Assessment Instructions & Guidelines">
        <div className="space-y-4 text-xs text-slate-600">
          <ul className="space-y-2 list-disc pl-4">
            <li>Ensure a stable internet connection. The test timer runs continuously once started.</li>
            <li>You can flag questions to return to them later using the Question Palette.</li>
            <li>Your answers are automatically saved as you navigate through the assessment.</li>
            <li>Click <strong>Submit Test</strong> when you complete all questions to generate your topic breakdown report.</li>
          </ul>

          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 pt-2">Topics Covered in Syllabus</h4>
          <div className="flex flex-wrap gap-2">
            {assessment.topicsCovered.map((topic) => (
              <Badge key={topic} variant="neutral">
                {topic}
              </Badge>
            ))}
          </div>

          <div className="pt-6 border-t border-slate-100 flex justify-end">
            <Button
              variant="primary"
              size="lg"
              leftIcon={<Play className="w-5 h-5" />}
              onClick={() => navigate(`/student/assessments/taking/${assessment.id}`)}
            >
              Start Diagnostic Assessment
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};
