import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { driveService } from '../../services/driveService';
import { DriveApplicant } from '../../types';
import { ArrowLeft, Download, CheckCircle2, XCircle } from 'lucide-react';

export const DriveApplicantsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [applicants, setApplicants] = useState<DriveApplicant[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  useEffect(() => {
    const fetchApplicants = async () => {
      setLoading(true);
      try {
        const data = await driveService.getDriveApplicants(id || 'drive-101');
        setApplicants(data);
      } finally {
        setLoading(false);
      }
    };
    fetchApplicants();
  }, [id]);

  const handleExportCsv = () => {
    addToast('success', 'Roster Exported', 'Downloaded applicant readiness CSV file.');
  };

  if (loading) return <LoadingSkeleton type="table" count={4} />;

  return (
    <div className="space-y-6">
      <Link to="/officer/drives" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to Placement Drives
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Drive Registered Applicants</h2>
          <p className="text-xs text-slate-500 mt-1">Review applicant eligibility, diagnostic readiness scores, and recruitment statuses</p>
        </div>
        <Button variant="outline" size="sm" leftIcon={<Download className="w-4 h-4" />} onClick={handleExportCsv}>
          Export Applicant Roster (CSV)
        </Button>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 font-semibold">Student Name</th>
                <th className="py-3 px-4 font-semibold">Branch</th>
                <th className="py-3 px-4 font-semibold">CGPA</th>
                <th className="py-3 px-4 font-semibold">Readiness Score</th>
                <th className="py-3 px-4 font-semibold">Eligibility</th>
                <th className="py-3 px-4 font-semibold">Application Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {applicants.map((app) => (
                <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-900 block">{app.studentName}</span>
                    <span className="text-[10px] text-slate-400">{app.email}</span>
                  </td>
                  <td className="py-3 px-4">{app.branch}</td>
                  <td className="py-3 px-4 font-semibold">{app.cgpa}</td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-brand-600">{app.readinessPercent}%</span>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={app.isEligible ? 'success' : 'danger'}>
                      {app.isEligible ? 'Eligible' : 'Ineligible'}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={app.status === 'Shortlisted' ? 'brand' : 'neutral'}>
                      {app.status}
                    </Badge>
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
