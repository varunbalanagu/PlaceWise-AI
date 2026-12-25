import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Dialog } from '../../components/common/Dialog';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { assessmentService } from '../../services/assessmentService';
import { DiagnosticAssessment, QuestionAnswerSubmission } from '../../types';
import { Clock, Bookmark, ChevronLeft, ChevronRight, CheckCircle2, AlertCircle } from 'lucide-react';

export const AssessmentTakingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [assessment, setAssessment] = useState<DiagnosticAssessment | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [timeLeftSeconds, setTimeLeftSeconds] = useState(45 * 60);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchAssessment = async () => {
      setLoading(true);
      try {
        const data = await assessmentService.getDiagnosticAssessment(id);
        setAssessment(data);
        setTimeLeftSeconds(data.durationMinutes * 60);
      } finally {
        setLoading(false);
      }
    };
    fetchAssessment();
  }, [id]);

  useEffect(() => {
    if (timeLeftSeconds <= 0) return;
    const timer = setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitFinal();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeftSeconds]);

  const handleSelectOption = (questionId: string, optionId: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleToggleFlag = (questionId: string) => {
    setFlagged((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleSubmitFinal = async () => {
    if (!assessment) return;
    setIsSubmitting(true);
    try {
      const submissions: QuestionAnswerSubmission[] = assessment.questions.map((q) => ({
        questionId: q.id,
        selectedOptionId: answers[q.id] || '',
        timeSpentSeconds: 60,
        flagged: flagged[q.id] || false,
      }));

      const res = await assessmentService.submitAssessment(assessment.id, submissions);
      addToast('success', 'Assessment Submitted!', `Score: ${res.scorePercentage}%`);
      navigate(`/student/assessments/results/${res.submissionId}`);
    } catch (err: any) {
      addToast('error', 'Submission Failed', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading || !assessment) return <LoadingSkeleton type="dashboard" />;

  const currentQ = assessment.questions[currentIndex];
  const minutesLeft = Math.floor(timeLeftSeconds / 60);
  const secondsLeft = timeLeftSeconds % 60;
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-6 space-y-6">
      {/* Fixed Header Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between shadow-2xs">
        <div>
          <h2 className="text-base font-bold text-slate-900">{assessment.title}</h2>
          <p className="text-xs text-slate-500">Question {currentIndex + 1} of {assessment.totalQuestions}</p>
        </div>

        <div className="flex items-center gap-4">
          <div className={`flex items-center gap-2 font-mono font-bold text-sm px-3 py-1.5 rounded-lg border ${
            minutesLeft < 5 ? 'bg-rose-50 text-rose-600 border-rose-200 animate-pulse' : 'bg-slate-50 text-slate-700 border-slate-200'
          }`}>
            <Clock className="w-4 h-4" />
            <span>
              {String(minutesLeft).padStart(2, '0')}:{String(secondsLeft).padStart(2, '0')}
            </span>
          </div>

          <Button variant="danger" size="sm" onClick={() => setIsSubmitModalOpen(true)}>
            Submit Test
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Question Content */}
        <div className="lg:col-span-3 space-y-6">
          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Badge variant="brand">{currentQ.topic}</Badge>
                <Badge variant="neutral">{currentQ.difficulty}</Badge>
              </div>
              <button
                onClick={() => handleToggleFlag(currentQ.id)}
                className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg border transition-colors ${
                  flagged[currentQ.id]
                    ? 'bg-amber-50 text-amber-700 border-amber-300'
                    : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>{flagged[currentQ.id] ? 'Flagged for Review' : 'Flag Question'}</span>
              </button>
            </div>

            <h3 className="text-sm md:text-base font-bold text-slate-900 leading-snug mb-4">
              {currentIndex + 1}. {currentQ.stem}
            </h3>

            {currentQ.codeSnippet && (
              <pre className="bg-slate-900 text-slate-100 p-4 rounded-xl text-xs font-mono mb-6 overflow-x-auto">
                <code>{currentQ.codeSnippet}</code>
              </pre>
            )}

            {/* Options */}
            <div className="space-y-3 mb-6">
              {currentQ.options.map((opt) => {
                const isSelected = answers[currentQ.id] === opt.id;
                return (
                  <div
                    key={opt.id}
                    onClick={() => handleSelectOption(currentQ.id, opt.id)}
                    className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-brand-50 border-brand-500 text-brand-900 font-medium shadow-2xs'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`w-6 h-6 rounded-full border text-xs font-bold flex items-center justify-center ${
                        isSelected ? 'bg-brand-600 text-white border-brand-600' : 'border-slate-300 text-slate-500'
                      }`}>
                        {opt.id.slice(-1).toUpperCase()}
                      </span>
                      <span className="text-xs md:text-sm">{opt.text}</span>
                    </div>
                    {isSelected && <CheckCircle2 className="w-5 h-5 text-brand-600" />}
                  </div>
                );
              })}
            </div>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => prev - 1)}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
              >
                Previous
              </Button>

              <Button
                variant="primary"
                size="sm"
                disabled={currentIndex === assessment.questions.length - 1}
                onClick={() => setCurrentIndex((prev) => prev + 1)}
                rightIcon={<ChevronRight className="w-4 h-4" />}
              >
                Next Question
              </Button>
            </div>
          </Card>
        </div>

        {/* Question Palette Sidebar */}
        <div className="lg:col-span-1">
          <Card title="Question Palette">
            <div className="grid grid-cols-4 gap-2 mb-4">
              {assessment.questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = !!answers[q.id];
                const isFlagged = !!flagged[q.id];

                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-10 rounded-lg font-bold text-xs flex items-center justify-center transition-all relative ${
                      isCurrent
                        ? 'ring-2 ring-brand-500 ring-offset-1 bg-brand-600 text-white'
                        : isAnswered
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {idx + 1}
                    {isFlagged && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500" />}
                  </button>
                );
              })}
            </div>

            <div className="text-[11px] text-slate-500 space-y-1.5 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-emerald-100 border border-emerald-300 rounded-xs" />
                <span>Answered ({answeredCount})</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-amber-500 rounded-xs" />
                <span>Flagged for Review</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 bg-slate-100 rounded-xs" />
                <span>Unvisited ({assessment.totalQuestions - answeredCount})</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Dialog
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        title="Confirm Assessment Submission"
        footer={
          <>
            <Button variant="outline" onClick={() => setIsSubmitModalOpen(false)}>
              Continue Test
            </Button>
            <Button variant="primary" isLoading={isSubmitting} onClick={handleSubmitFinal}>
              Submit Answers Now
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          You have answered <strong>{answeredCount} of {assessment.totalQuestions}</strong> questions. Are you sure you want to finalize your submission?
        </p>
      </Dialog>
    </div>
  );
};
