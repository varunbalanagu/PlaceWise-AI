import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Dialog } from '../../components/common/Dialog';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { studyPlanService } from '../../services/studyPlanService';
import { StudyTask } from '../../types';
import { CheckSquare, Plus, CheckCircle2, Calendar, Clock } from 'lucide-react';

export const StudyPlanPage: React.FC = () => {
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { addToast } = useToast();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<'Aptitude' | 'DSA' | 'System Design' | 'Soft Skills'>('DSA');
  const [estimatedMinutes, setEstimatedMinutes] = useState('30');
  const [priority, setPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const data = await studyPlanService.getStudyTasks();
      setTasks(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleToggle = async (id: string, current: boolean) => {
    const updated = await studyPlanService.toggleTaskCompletion(id, !current);
    setTasks(updated);
    addToast('info', 'Task State Updated', 'Completion status saved.');
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    try {
      const newTask = await studyPlanService.addCustomTask({
        title,
        category,
        estimatedMinutes: parseInt(estimatedMinutes, 10),
        dueDate: 'Today',
        priority,
      });
      setTasks((prev) => [newTask, ...prev]);
      setIsModalOpen(false);
      setTitle('');
      addToast('success', 'Task Added', 'New personalized study task created.');
    } catch (err: any) {
      addToast('error', 'Error adding task', err.message);
    }
  };

  if (loading) return <LoadingSkeleton type="table" count={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Personalized Study Plan</h2>
          <p className="text-xs text-slate-500 mt-1">Daily targeted practice tasks aligned to your upcoming drive skill-gaps</p>
        </div>
        <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setIsModalOpen(true)}>
          Add Custom Study Task
        </Button>
      </div>

      <Card>
        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              onClick={() => handleToggle(task.id, task.completed)}
              className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                task.completed
                  ? 'bg-slate-50 border-slate-200 text-slate-400'
                  : 'bg-white border-slate-200 hover:border-brand-300 text-slate-900 shadow-2xs'
              }`}
            >
              <div className="flex items-center gap-3">
                <CheckCircle2 className={`w-5 h-5 ${task.completed ? 'text-emerald-500' : 'text-slate-300'}`} />
                <div>
                  <h4 className={`text-sm font-semibold ${task.completed ? 'line-through' : ''}`}>
                    {task.title}
                  </h4>
                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                    <span>Category: {task.category}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {task.estimatedMinutes} mins</span>
                    <span>•</span>
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {task.dueDate}</span>
                  </div>
                </div>
              </div>

              <Badge variant={task.priority === 'High' ? 'danger' : 'neutral'}>
                {task.priority} Priority
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      <Dialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create Custom Study Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <Input label="Task Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Practice 5 Graph Problems" required />
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            options={[
              { value: 'DSA', label: 'DSA' },
              { value: 'Aptitude', label: 'Aptitude' },
              { value: 'System Design', label: 'System Design' },
              { value: 'Soft Skills', label: 'Soft Skills' },
            ]}
          />
          <Input label="Estimated Minutes" type="number" value={estimatedMinutes} onChange={(e) => setEstimatedMinutes(e.target.value)} />
          <Select
            label="Priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value as any)}
            options={[
              { value: 'High', label: 'High' },
              { value: 'Medium', label: 'Medium' },
              { value: 'Low', label: 'Low' },
            ]}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Task
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
