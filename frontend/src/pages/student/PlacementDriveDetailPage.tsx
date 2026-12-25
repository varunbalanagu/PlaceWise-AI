import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { driveService } from '../../services/driveService';
import { PlacementDrive } from '../../types';
import { Building2, MapPin, DollarSign, Calendar, ShieldCheck, CheckCircle2, ArrowLeft, Send } from 'lucide-react';

export const PlacementDriveDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [drive, setDrive] = useState<PlacementDrive | null>(null);
  const [loading, setLoading] = useState(true);
  const [isApplying, setIsApplying] = useState(false);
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

  const handleApply = async () => {
    if (!drive) return;
    setIsApplying(true);
    try {
      const res = await driveService.applyToDrive(drive.id);
      setDrive(res.drive);
      addToast('success', 'Application Submitted!', `Successfully registered for ${drive.companyName} - ${drive.roleTitle}.`);
    } catch (err: any) {
      addToast('error', 'Application Failed', err.message);
    } finally {
      setIsApplying(false);
    }
  };

  if (loading) return <LoadingSkeleton type="dashboard" />;
  if (!drive) return <div className="text-slate-500 text-center py-12">Placement Drive not found.</div>;

  return (
    <div className="space-y-6">
      <Link to="/student/drives" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to Placement Drives
      </Link>

      {/* Header Info */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={drive.companyLogo}
            alt={drive.companyName}
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shadow-2xs"
          />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-slate-900">{drive.roleTitle}</h2>
              <Badge variant={drive.isApplied ? 'success' : 'brand'}>
                {drive.isApplied ? 'Application Submitted' : 'Registration Open'}
              </Badge>
            </div>
            <p className="text-sm font-semibold text-brand-600 mt-0.5">{drive.companyName}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Link to={`/student/drives/${drive.id}/skill-gap`} className="w-full md:w-auto">
            <Button variant="outline" className="w-full" leftIcon={<ShieldCheck className="w-4 h-4 text-brand-600" />}>
              Skill-Gap Radar
            </Button>
          </Link>
          <Button
            variant={drive.isApplied ? 'secondary' : 'primary'}
            disabled={drive.isApplied}
            isLoading={isApplying}
            onClick={handleApply}
            leftIcon={drive.isApplied ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Send className="w-4 h-4" />}
            className="w-full md:w-auto"
          >
            {drive.isApplied ? 'Applied' : 'Apply Now'}
          </Button>
        </div>
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card title="Role Overview & Job Description">
            <p className="text-xs md:text-sm text-slate-600 leading-relaxed">{drive.description}</p>

            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mt-6 mb-3">Required Technical Competencies</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {drive.requiredSkills.map((sk) => (
                <div key={sk.name} className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between items-center text-xs">
                  <span className="font-semibold text-slate-800">{sk.name}</span>
                  <Badge variant="neutral">Min {sk.minMasteryPercent}% Mastery</Badge>
                </div>
              ))}
            </div>

            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mt-6 mb-3">Selection Process Workflow</h4>
            <ol className="space-y-2">
              {drive.selectionProcess.map((step, idx) => (
                <li key={idx} className="flex items-center gap-3 text-xs text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                  <span className="w-6 h-6 rounded-full bg-brand-600 text-white font-bold text-[10px] flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Key Drive Parameters">
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-slate-500 flex items-center gap-2"><DollarSign className="w-4 h-4 text-emerald-600" /> Package (CTC)</span>
                <strong className="text-slate-900 text-sm">{drive.ctcLpa} LPA</strong>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-slate-500 flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400" /> Job Location</span>
                <span className="text-slate-800 font-medium">{drive.location}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-slate-500 flex items-center gap-2"><Calendar className="w-4 h-4 text-amber-500" /> Drive Date</span>
                <span className="text-slate-800 font-medium">{drive.driveDate}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-slate-500">Min CGPA Required</span>
                <strong className="text-slate-900">{drive.minCgpa}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Max Active Backlogs</span>
                <strong className="text-slate-900">{drive.maxBacklogs}</strong>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
