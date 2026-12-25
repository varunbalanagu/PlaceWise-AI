import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Dialog } from '../../components/common/Dialog';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { assessmentService } from '../../services/assessmentService';
import { Question } from '../../types';
import { Plus, HelpCircle, Layers } from 'lucide-react';

export const QuestionManagementPage: React.FC = () => {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { addToast } = useToast();

  const [stem, setStem] = useState('');
  const [topic, setTopic] = useState('DSA');
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctOption, setCorrectOption] = useState('opt-a');
  const [explanation, setExplanation] = useState('');

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const data = await assessmentService.getQuestionBank();
      setQuestions(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stem || !optA || !optB) return;

    try {
      const newQ = await assessmentService.createQuestion({
        topic,
        category: topic,
        difficulty,
        stem,
        options: [
          { id: 'opt-a', text: optA },
          { id: 'opt-b', text: optB },
          { id: 'opt-c', text: optC || 'None of the above' },
          { id: 'opt-d', text: optD || 'All of the above' },
        ],
        correctOptionId: correctOption,
        explanation: explanation || 'Standard algorithmic complexity solution.',
      });
      setQuestions((prev) => [newQ, ...prev]);
      setIsModalOpen(false);
      setStem('');
      setOptA('');
      setOptB('');
      addToast('success', 'Question Created', 'Added question to central bank.');
    } catch (err: any) {
      addToast('error', 'Failed to create question', err.message);
    }
  };

  if (loading) return <LoadingSkeleton type="table" count={4} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Question Bank Repository</h2>
          <p className="text-xs text-slate-500 mt-1">Manage diagnostic assessments and practice problem database</p>
        </div>
        <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setIsModalOpen(true)}>
          Add New Problem
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 font-semibold">Question Stem</th>
                <th className="py-3 px-4 font-semibold">Topic</th>
                <th className="py-3 px-4 font-semibold">Difficulty</th>
                <th className="py-3 px-4 font-semibold">Options</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {questions.map((q) => (
                <tr key={q.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 max-w-md font-medium text-slate-900">{q.stem}</td>
                  <td className="py-3 px-4">
                    <Badge variant="brand">{q.topic}</Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={q.difficulty === 'Hard' ? 'danger' : q.difficulty === 'Medium' ? 'warning' : 'success'}>
                      {q.difficulty}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-slate-500">{q.options.length} Choices</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Assessment Question" maxWidth="lg">
        <form onSubmit={handleAddQuestion} className="space-y-4">
          <Input label="Question Stem" value={stem} onChange={(e) => setStem(e.target.value)} placeholder="Enter question description..." required />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              options={[
                { value: 'DSA', label: 'DSA' },
                { value: 'Dynamic Programming', label: 'Dynamic Programming' },
                { value: 'System Design', label: 'System Design' },
                { value: 'Aptitude', label: 'Aptitude' },
              ]}
            />
            <Select
              label="Difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
              options={[
                { value: 'Easy', label: 'Easy' },
                { value: 'Medium', label: 'Medium' },
                { value: 'Hard', label: 'Hard' },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Option A" value={optA} onChange={(e) => setOptA(e.target.value)} required />
            <Input label="Option B" value={optB} onChange={(e) => setOptB(e.target.value)} required />
            <Input label="Option C" value={optC} onChange={(e) => setOptC(e.target.value)} />
            <Input label="Option D" value={optD} onChange={(e) => setOptD(e.target.value)} />
          </div>
          <Select
            label="Correct Option"
            value={correctOption}
            onChange={(e) => setCorrectOption(e.target.value)}
            options={[
              { value: 'opt-a', label: 'Option A' },
              { value: 'opt-b', label: 'Option B' },
              { value: 'opt-c', label: 'Option C' },
              { value: 'opt-d', label: 'Option D' },
            ]}
          />
          <Input label="Explanation" value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Explanation for correct answer" />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Save Question</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
