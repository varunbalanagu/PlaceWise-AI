import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { driveService } from '../../services/driveService';
import { PlacementDrive } from '../../types';
import { Briefcase, Users, Plus, Target, CheckCircle2, ArrowRight } from 'lucide-react';

export const OfficerDashboard: React.FC = () => {
  const [drives, setDrives] = useState<PlacementDrive[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDrives = async () => {
      setLoading(true);
      try {
        const data = await driveService.getDrives();
        setDrives(data);
      } finally {
        setLoading(false);
      }
    };
    fetchDrives();
  }, []);

  if (loading) return <LoadingSkeleton type="dashboard" />;

  const totalApplicants = drives.reduce((a, b) => a + b.totalApplicantsCount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Training & Placement Officer Portal</h2>
          <p className="text-xs text-slate-500 mt-1">Campus drive configuration, applicant tracking, and readiness management</p>
        </div>
        <Link to="/officer/drives/new">
          <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
            Create Placement Drive
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
            <span>Total Campus Drives</span>
            <Briefcase className="w-5 h-5 text-brand-600" />
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mt-2">{drives.length}</h3>
        </Card>

        <Card>
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
            <span>Total Student Registrations</span>
            <Users className="w-5 h-5 text-sky-600" />
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mt-2">{totalApplicants}</h3>
        </Card>

        <Card>
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
            <span>Average Batch Readiness</span>
            <Target className="w-5 h-5 text-emerald-600" />
          </div>
          <h3 className="text-3xl font-bold text-emerald-600 mt-2">78%</h3>
        </Card>
      </div>

      <Card
        title="Active Campus Placement Drives"
        subtitle="Manage live hiring drives, configure roles, and inspect applicant readiness"
        action={
          <Link to="/officer/drives" className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1">
            Manage All <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      >
        <div className="divide-y divide-slate-100">
          {drives.map((d) => (
            <div key={d.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src={d.companyLogo}
                  alt={d.companyName}
                  className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                />
                <div>
                  <h4 className="text-sm font-bold text-slate-900">{d.companyName}</h4>
                  <p className="text-xs text-slate-500">{d.roleTitle} • {d.ctcLpa} LPA</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Badge variant={d.status === 'published' ? 'success' : 'neutral'}>
                  {d.status.toUpperCase()}
                </Badge>
                <Link to={`/officer/drives/${d.id}/applicants`}>
                  <Button size="sm" variant="outline" leftIcon={<Users className="w-3.5 h-3.5" />}>
                    {d.totalApplicantsCount} Applicants
                  </Button>
                </Link>
                <Link to={`/officer/drives/${d.id}/config`}>
                  <Button size="sm" variant="primary">
                    Configure
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
