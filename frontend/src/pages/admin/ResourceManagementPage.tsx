import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Dialog } from '../../components/common/Dialog';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { adminService } from '../../services/adminService';
import { LearningResource } from '../../types';
import { BookOpen, Plus, ExternalLink } from 'lucide-react';

export const ResourceManagementPage: React.FC = () => {
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { addToast } = useToast();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('DSA');
  const [type, setType] = useState<'Article' | 'Video' | 'CheatSheet' | 'PracticeSet'>('CheatSheet');
  const [url, setUrl] = useState('');

  const fetchResources = async () => {
    setLoading(true);
    try {
      const data = await adminService.getResources();
      setResources(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !url) return;

    try {
      const newRes = await adminService.createResource({
        title,
        category,
        type,
        url,
        author: 'PlaceWise Editorial Team',
        readTimeMinutes: 15,
        tags: [category, type],
      });
      setResources((prev) => [newRes, ...prev]);
      setIsModalOpen(false);
      setTitle('');
      setUrl('');
      addToast('success', 'Resource Published', 'Study resource available in curriculum.');
    } catch (err: any) {
      addToast('error', 'Failed to publish resource', err.message);
    }
  };

  if (loading) return <LoadingSkeleton type="table" count={3} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Curriculum & Learning Resources</h2>
          <p className="text-xs text-slate-500 mt-1">Manage articles, cheat sheets, and video modules recommended to students</p>
        </div>
        <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setIsModalOpen(true)}>
          Add Learning Resource
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {resources.map((res) => (
          <Card key={res.id} className="flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="brand">{res.category}</Badge>
                <Badge variant="neutral">{res.type}</Badge>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{res.title}</h3>
              <p className="text-[11px] text-slate-400">By {res.author} • {res.readTimeMinutes} mins read</p>
            </div>
            <div className="pt-4 mt-4 border-t border-slate-100 flex justify-between items-center text-xs">
              <span className="text-slate-400">{res.tags.join(', ')}</span>
              <a href={res.url} target="_blank" rel="noreferrer" className="text-brand-600 font-semibold flex items-center gap-1 hover:underline">
                View <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </Card>
        ))}
      </div>

      <Dialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Learning Resource">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[
              { value: 'DSA', label: 'DSA' },
              { value: 'System Design', label: 'System Design' },
              { value: 'Aptitude', label: 'Aptitude' },
            ]}
          />
          <Select
            label="Resource Format"
            value={type}
            onChange={(e) => setType(e.target.value as any)}
            options={[
              { value: 'CheatSheet', label: 'Cheat Sheet' },
              { value: 'Article', label: 'Article / Guide' },
              { value: 'Video', label: 'Video Lecture' },
              { value: 'PracticeSet', label: 'Practice Set' },
            ]}
          />
          <Input label="Target URL" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." required />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit">Save Resource</Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
