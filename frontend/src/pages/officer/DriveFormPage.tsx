import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { useToast } from '../../context/ToastContext';
import { driveService } from '../../services/driveService';
import { Plus, Trash2, ArrowLeft, Save } from 'lucide-react';

export const DriveFormPage: React.FC = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();

  const [companyName, setCompanyName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [ctcLpa, setCtcLpa] = useState('20');
  const [location, setLocation] = useState('Bangalore / Hybrid');
  const [minCgpa, setMinCgpa] = useState('8.0');
  const [maxBacklogs, setMaxBacklogs] = useState('0');
  const [driveDate, setDriveDate] = useState('2026-11-20');
  const [deadline, setDeadline] = useState('2026-11-10');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName || !roleTitle) return;

    setIsSubmitting(true);
    try {
      await driveService.createDrive({
        companyName,
        companyLogo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
        roleTitle,
        ctcLpa: parseFloat(ctcLpa),
        location,
        driveDate,
        deadline,
        status: 'published',
        eligibleBranches: ['Computer Science', 'Information Technology'],
        minCgpa: parseFloat(minCgpa),
        maxBacklogs: parseInt(maxBacklogs, 10),
        requiredSkills: [
          { name: 'Data Structures & Algorithms', minMasteryPercent: 80 },
          { name: 'System Design Primitives', minMasteryPercent: 70 },
        ],
        description: description || 'Exciting software engineering role for campus graduates.',
        selectionProcess: ['Online Assessment', 'Technical Round', 'HR Interview'],
      });
      addToast('success', 'Drive Published!', `${companyName} placement drive has been posted.`);
      navigate('/officer/drives');
    } catch (err: any) {
      addToast('error', 'Failed to create drive', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Create New Campus Placement Drive</h2>
          <p className="text-xs text-slate-500 mt-1">Configure company profile, salary package, eligibility criteria, and required topic mastery</p>
        </div>
        <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="w-4 h-4" />} onClick={() => navigate('/officer/drives')}>
          Cancel
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card title="Company & Job Details">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Company Name" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Stripe, Uber, Atlassian" required />
            <Input label="Role Title" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} placeholder="e.g. SDE I Backend" required />
            <Input label="Compensation Package (CTC in LPA)" type="number" step="0.5" value={ctcLpa} onChange={(e) => setCtcLpa(e.target.value)} required />
            <Input label="Work Location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Bangalore / Remote" required />
          </div>

          <div className="mt-4">
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Job Description & Candidate Profile
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide role description and team overview..."
              className="w-full bg-white border border-slate-300 rounded-lg p-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>
        </Card>

        <Card title="Eligibility & Selection Dates">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Minimum CGPA Requirement" type="number" step="0.1" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} required />
            <Input label="Maximum Active Backlogs Permitted" type="number" value={maxBacklogs} onChange={(e) => setMaxBacklogs(e.target.value)} required />
            <Input label="Campus Drive Date" type="date" value={driveDate} onChange={(e) => setDriveDate(e.target.value)} required />
            <Input label="Application Registration Deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
          </div>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/officer/drives')}>
            Discard
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting} leftIcon={<Save className="w-4 h-4" />}>
            Publish Placement Drive
          </Button>
        </div>
      </form>
    </div>
  );
};
