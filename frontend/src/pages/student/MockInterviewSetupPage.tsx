import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { interviewService } from '../../services/interviewService';
import { MockInterviewSetup } from '../../types';
import { Video, Sparkles, Play, Code, Users, Cpu, MessageSquare } from 'lucide-react';

export const MockInterviewSetupPage: React.FC = () => {
  const navigate = useNavigate();
  const [type, setType] = useState<'Technical' | 'HR' | 'System Design' | 'Behavioral'>('Technical');
  const [targetRole, setTargetRole] = useState('Software Development Engineer I');
  const [difficulty, setDifficulty] = useState<'Junior' | 'Mid-Level' | 'Senior'>('Junior');
  const [durationMinutes, setDurationMinutes] = useState('20');
  const [isStarting, setIsStarting] = useState(false);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsStarting(true);
    try {
      const setup: MockInterviewSetup = {
        type,
        targetRole,
        difficulty,
        durationMinutes: parseInt(durationMinutes, 10),
      };
      const session = await interviewService.startSession(setup);
      navigate(`/student/interviews/session/${session.id}`, { state: { session } });
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div className="bg-slate-900 text-white rounded-2xl p-6 md:p-8 shadow-xl border border-slate-800">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5" /> TEXT-BASED INTERVIEW PRACTICE
        </div>
        <h2 className="text-2xl font-bold">Configure Your Practice Session</h2>
        <p className="text-xs text-slate-400 mt-1">
          Select a role, practice area, and difficulty. Automated evaluation is shown only when an evaluation service is configured.
        </p>
      </div>

      <Card>
        <form onSubmit={handleStart} className="space-y-6">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Select Interview Domain
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { key: 'Technical', label: 'Technical', icon: <Code className="w-5 h-5" /> },
                { key: 'System Design', label: 'System Design', icon: <Cpu className="w-5 h-5" /> },
                { key: 'Behavioral', label: 'Behavioral STAR', icon: <MessageSquare className="w-5 h-5" /> },
                { key: 'HR', label: 'HR Culture', icon: <Users className="w-5 h-5" /> },
              ].map((item) => (
                <div
                  key={item.key}
                  onClick={() => setType(item.key as any)}
                  className={`p-4 rounded-xl border text-center cursor-pointer transition-all ${
                    type === item.key
                      ? 'bg-brand-50 border-brand-500 text-brand-700 font-bold shadow-2xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <div className="flex justify-center mb-2">{item.icon}</div>
                  <span className="text-xs">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <Input
            label="Target Position / Role Title"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. SDE I or Frontend Engineer"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Evaluation Difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as any)}
              options={[
                { value: 'Junior', label: 'Junior / Entry-Level' },
                { value: 'Mid-Level', label: 'Mid-Level (1-3 YOE)' },
                { value: 'Senior', label: 'Senior Staff' },
              ]}
            />
            <Select
              label="Target Duration"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              options={[
                { value: '15', label: '15 Minutes (Fast Sprint)' },
                { value: '20', label: '20 Minutes (Standard)' },
                { value: '30', label: '30 Minutes (Deep Dive)' },
              ]}
            />
          </div>

          <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={isStarting} leftIcon={<Play className="w-5 h-5" />}>
            Start Interview Practice
          </Button>
        </form>
      </Card>
    </div>
  );
};
