import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { Dialog } from '../../components/common/Dialog';
import { ProgressBar } from '../../components/common/ProgressBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { profileService } from '../../services/profileService';
import { StudentProfile } from '../../types';
import { User, Award, Plus, CheckCircle, ExternalLink } from 'lucide-react';

export const ProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { addToast } = useToast();

  const [skillName, setSkillName] = useState('');
  const [category, setCategory] = useState<'Aptitude' | 'DSA' | 'System Design' | 'Web Tech' | 'Core CS' | 'Soft Skills'>('DSA');
  const [masteryPercent, setMasteryPercent] = useState('75');

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const data = await profileService.getProfile();
      setProfile(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName) return;

    try {
      const updated = await profileService.addSkill({
        name: skillName,
        category,
        masteryPercent: parseInt(masteryPercent, 10),
        verified: true,
      });
      setProfile(updated);
      setIsModalOpen(false);
      setSkillName('');
      addToast('success', 'Skill Added', `${skillName} has been verified and added to your profile.`);
    } catch (err: any) {
      addToast('error', 'Failed to add skill', err.message);
    }
  };

  if (loading) return <LoadingSkeleton type="dashboard" />;
  if (!profile) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Student Profile & Verified Skills</h2>
          <p className="text-xs text-slate-500 mt-1">Manage academic records and topic mastery ratings</p>
        </div>
        <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setIsModalOpen(true)}>
          Add Verified Skill
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Details Card */}
        <Card title="Academic Profile" className="lg:col-span-1">
          <div className="text-center pb-6 border-b border-slate-100">
            <div className="w-20 h-20 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center mx-auto text-2xl font-bold mb-3 border-2 border-brand-200">
              AR
            </div>
            <h3 className="text-lg font-bold text-slate-900">Alex Rivera</h3>
            <p className="text-xs text-slate-500">{profile.branch}</p>
            <Badge variant="success" className="mt-2">
              Graduation Batch {profile.graduationYear}
            </Badge>
          </div>

          <div className="pt-6 space-y-3 text-xs">
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">CGPA</span>
              <strong className="text-slate-900">{profile.cgpa} / 10.0</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Active Backlogs</span>
              <strong className="text-emerald-600">{profile.backlogs} (Cleared)</strong>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Target Companies</span>
              <span className="text-slate-700 font-medium">{profile.targetCompanies.join(', ')}</span>
            </div>
            <div className="pt-2">
              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline"
              >
                View Uploaded Resume <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </Card>

        {/* Skills Breakdown Grid */}
        <Card title="Verified Technical & Aptitude Skills" className="lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profile.skills.map((skill) => (
              <div key={skill.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-500" />
                    <h4 className="text-xs font-semibold text-slate-900">{skill.name}</h4>
                  </div>
                  <Badge variant="neutral" size="sm">
                    {skill.category}
                  </Badge>
                </div>
                <ProgressBar value={skill.masteryPercent} color={skill.masteryPercent >= 80 ? 'emerald' : 'brand'} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Add Skill Dialog */}
      <Dialog isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Verified Skill">
        <form onSubmit={handleAddSkill} className="space-y-4">
          <Input label="Skill Name" value={skillName} onChange={(e) => setSkillName(e.target.value)} placeholder="e.g. Graph Algorithms" required />
          <Select
            label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as any)}
            options={[
              { value: 'DSA', label: 'DSA' },
              { value: 'Aptitude', label: 'Aptitude' },
              { value: 'System Design', label: 'System Design' },
              { value: 'Web Tech', label: 'Web Tech' },
              { value: 'Core CS', label: 'Core CS' },
            ]}
          />
          <Input
            label="Mastery Rating (%)"
            type="number"
            min="0"
            max="100"
            value={masteryPercent}
            onChange={(e) => setMasteryPercent(e.target.value)}
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit">
              Save Skill
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
