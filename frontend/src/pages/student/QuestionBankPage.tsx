import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Select } from '../../components/common/Select';
import { Dialog } from '../../components/common/Dialog';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { assessmentService } from '../../services/assessmentService';
import { Question } from '../../types';
import { HelpCircle, CheckCircle2, XCircle, Code2 } from 'lucide-react';

export const QuestionBankPage: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [topicFilter, setTopicFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [activeQuestion, setActiveQuestion] = useState<Question | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<string>('');
  const [showExplanation, setShowExplanation] = useState(false);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const data = await assessmentService.getQuestionBank(topicFilter, difficultyFilter);
      setQuestions(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [topicFilter, difficultyFilter]);

  const handleOpenPractice = (q: Question) => {
    setActiveQuestion(q);
    setSelectedOpt('');
    setShowExplanation(false);
  };

  if (loading) return <LoadingSkeleton type="card" count={4} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Practice Question Bank</h2>
        <p className="text-xs text-slate-500 mt-1">Master campus placement problems with instant answer verification</p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row gap-4">
        <div className="w-full sm:w-48">
          <Select
            label="Filter Topic"
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Topics' },
              { value: 'dsa', label: 'DSA' },
              { value: 'dynamic programming', label: 'Dynamic Programming' },
              { value: 'system design', label: 'System Design' },
              { value: 'aptitude', label: 'Aptitude' },
            ]}
          />
        </div>
        <div className="w-full sm:w-48">
          <Select
            label="Filter Difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Difficulties' },
              { value: 'easy', label: 'Easy' },
              { value: 'medium', label: 'Medium' },
              { value: 'hard', label: 'Hard' },
            ]}
          />
        </div>
      </div>

      {/* Questions List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {questions.map((q) => (
          <Card key={q.id} className="flex flex-col justify-between hover:border-brand-300 transition-colors">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="brand">{q.topic}</Badge>
                <Badge variant={q.difficulty === 'Hard' ? 'danger' : q.difficulty === 'Medium' ? 'warning' : 'success'}>
                  {q.difficulty}
                </Badge>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 line-clamp-2">{q.stem}</h3>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 flex justify-end">
              <Button size="sm" variant="outline" onClick={() => handleOpenPractice(q)}>
                Practice Now
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Practice Modal */}
      {activeQuestion && (
        <Dialog isOpen={!!activeQuestion} onClose={() => setActiveQuestion(null)} title={activeQuestion.topic} maxWidth="lg">
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900">{activeQuestion.stem}</h3>

            <div className="space-y-2">
              {activeQuestion.options.map((opt) => {
                const isSelected = selectedOpt === opt.id;
                const isCorrect = opt.id === activeQuestion.correctOptionId;
                let bgClass = 'bg-white border-slate-200 hover:border-slate-300';
                if (showExplanation) {
                  if (isCorrect) bgClass = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
                  else if (isSelected) bgClass = 'bg-rose-50 border-rose-400 text-rose-900';
                } else if (isSelected) {
                  bgClass = 'bg-brand-50 border-brand-500 font-semibold';
                }

                return (
                  <div
                    key={opt.id}
                    onClick={() => !showExplanation && setSelectedOpt(opt.id)}
                    className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer text-xs transition-all ${bgClass}`}
                  >
                    <span>{opt.text}</span>
                    {showExplanation && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    {showExplanation && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-rose-600" />}
                  </div>
                );
              })}
            </div>

            {!showExplanation ? (
              <Button
                variant="primary"
                className="w-full mt-2"
                disabled={!selectedOpt}
                onClick={() => setShowExplanation(true)}
              >
                Check Answer
              </Button>
            ) : (
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <h4 className="font-bold text-slate-900">Explanation:</h4>
                <p className="text-slate-600">{activeQuestion.explanation}</p>
              </div>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
};
