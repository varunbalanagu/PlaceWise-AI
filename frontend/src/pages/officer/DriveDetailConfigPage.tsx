import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { driveService } from '../../services/driveService';
import { PlacementDrive } from '../../types';
import { ArrowLeft, Save, Users } from 'lucide-react';

export const DriveDetailConfigPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [drive, setDrive] = useState<PlacementDrive | null>(null);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    const fetchDrive = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const data = await driveService.getDriveById(id);
        setDrive(data);
      } finally {
        setLoading(false);
      }
    };
    fetchDrive();
  }, [id]);

  const handleToggleStatus = async () => {
    if (!drive) return;
    const nextStatus = drive.status === 'published' ? 'closed' : 'published';
    const updated = await driveService.updateDrive(drive.id, { status: nextStatus });
    setDrive(updated);
    addToast('success', 'Status Updated', `Drive is now ${nextStatus.toUpperCase()}`);
  };

  if (loading) return <LoadingSkeleton type="dashboard" />;
  if (!drive) return null;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Link to="/officer/drives" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to Drives List
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">{drive.companyName}</h2>
            <Badge variant={drive.status === 'published' ? 'success' : 'neutral'}>
              {drive.status.toUpperCase()}
            </Badge>
          </div>
          <p className="text-xs text-slate-500 mt-1">{drive.roleTitle} • {drive.ctcLpa} LPA</p>
        </div>

        <div className="flex items-center gap-3">
          <Link to={`/officer/drives/${drive.id}/applicants`}>
            <Button variant="outline" size="sm" leftIcon={<Users className="w-4 h-4" />}>
              View {drive.totalApplicantsCount} Applicants
            </Button>
          </Link>
          <Button variant="secondary" size="sm" onClick={handleToggleStatus}>
            {drive.status === 'published' ? 'Close Drive' : 'Re-open Drive'}
          </Button>
        </div>
      </div>

      <Card title="Configured Eligibility Criteria">
        <div className="space-y-3 text-xs text-slate-700">
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Minimum CGPA:</span>
            <strong>{drive.minCgpa}</strong>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Maximum Backlogs Allowed:</span>
            <strong>{drive.maxBacklogs}</strong>
          </div>
          <div className="flex justify-between py-1 border-b border-slate-100">
            <span className="text-slate-500">Eligible Engineering Branches:</span>
            <strong>{drive.eligibleBranches.join(', ')}</strong>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-slate-500">Recruitment Drive Date:</span>
            <strong>{drive.driveDate}</strong>
          </div>
        </div>
      </Card>

      <Card title="Required Technical Mastery Thresholds">
        <div className="space-y-2">
          {drive.requiredSkills.map((sk) => (
            <div key={sk.name} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg text-xs">
              <span className="font-semibold text-slate-800">{sk.name}</span>
              <Badge variant="brand">Threshold: {sk.minMasteryPercent}%</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
