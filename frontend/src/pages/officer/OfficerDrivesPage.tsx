import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { driveService } from '../../services/driveService';
import { PlacementDrive } from '../../types';
import { Plus, Users, Settings, Trash2, CheckCircle2 } from 'lucide-react';

export const OfficerDrivesPage: React.FC = () => {
  const [drives, setDrives] = useState<PlacementDrive[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const fetchDrives = async () => {
    setLoading(true);
    try {
      const data = await driveService.getDrives();
      setDrives(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrives();
  }, []);

  const handleToggleStatus = async (drive: PlacementDrive) => {
    const nextStatus = drive.status === 'published' ? 'closed' : 'published';
    await driveService.updateDrive(drive.id, { status: nextStatus });
    fetchDrives();
    addToast('info', 'Drive Status Changed', `Drive status updated to ${nextStatus.toUpperCase()}.`);
  };

  if (loading) return <LoadingSkeleton type="table" count={4} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Placement Drives Management</h2>
          <p className="text-xs text-slate-500 mt-1">Publish, edit, and close recruitment drives for college students</p>
        </div>
        <Link to="/officer/drives/new">
          <Button variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
            Create Placement Drive
          </Button>
        </Link>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 font-semibold">Company & Role</th>
                <th className="py-3 px-4 font-semibold">Package</th>
                <th className="py-3 px-4 font-semibold">Min CGPA</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Applicants</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {drives.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">{d.companyName}</div>
                    <div className="text-slate-500">{d.roleTitle}</div>
                  </td>
                  <td className="py-3 px-4 font-semibold">{d.ctcLpa} LPA</td>
                  <td className="py-3 px-4">{d.minCgpa}</td>
                  <td className="py-3 px-4">
                    <Badge variant={d.status === 'published' ? 'success' : 'neutral'}>
                      {d.status.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Link to={`/officer/drives/${d.id}/applicants`} className="font-semibold text-brand-600 hover:underline">
                      {d.totalApplicantsCount} Applicants
                    </Link>
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      onClick={() => handleToggleStatus(d)}
                      className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium"
                    >
                      {d.status === 'published' ? 'Close Drive' : 'Publish'}
                    </button>
                    <Link to={`/officer/drives/${d.id}/config`}>
                      <button className="px-2 py-1 rounded bg-brand-50 hover:bg-brand-100 text-brand-700 text-[11px] font-medium">
                        Configure
                      </button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
