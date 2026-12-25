import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { adminService } from '../../services/adminService';
import { ShieldCheck, Users, Cpu, FileText, Activity } from 'lucide-react';
import { MlTrainingStatus } from '../../types';

export const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [mlStatus, setMlStatus] = useState<MlTrainingStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [userData, trainingStatus] = await Promise.all([
          adminService.getUsers(),
          adminService.getMlTrainingStatus(),
        ]);
        setUsers(userData);
        setMlStatus(trainingStatus);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingSkeleton type="dashboard" />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">System Administration Dashboard</h2>
        <p className="text-xs text-slate-500 mt-1">Platform overview, active users, AI model infrastructure, and audit security</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <Card>
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
            <span>Total Accounts</span>
            <Users className="w-5 h-5 text-brand-600" />
          </div>
          <h3 className="text-3xl font-bold text-slate-900 mt-2">{users.length}</h3>
        </Card>

        <Card>
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
            <span>Job Skill Model</span>
            <Cpu className="w-5 h-5 text-brand-600" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mt-2">{mlStatus?.status.replace(/_/g, ' ') || 'Status unavailable'}</h3>
        </Card>

        <Card>
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
            <span>System Status</span>
            <Activity className="w-5 h-5 text-sky-600" />
          </div>
          <h3 className="text-lg font-bold text-sky-700 mt-2">See service readiness</h3>
        </Card>

        <Card>
          <div className="flex justify-between items-center text-xs font-semibold text-slate-500">
            <span>Security Rating</span>
            <ShieldCheck className="w-5 h-5 text-amber-600" />
          </div>
          <h3 className="text-lg font-bold text-amber-700 mt-2">Role protected</h3>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card title="Job-description model progress">
          <div className="space-y-3">
            {mlStatus ? (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-slate-900">{mlStatus.name}</h4>
                  <Badge variant={mlStatus.status === 'ready' ? 'success' : mlStatus.status === 'failed' ? 'danger' : 'warning'}>
                    {mlStatus.status.replace(/_/g, ' ').toUpperCase()}
                  </Badge>
                </div>
                <p className="mt-2 text-slate-600">{mlStatus.message}</p>
                <span className="mt-1 block text-[10px] text-slate-500">
                  {mlStatus.trainingExamples} labeled examples · {mlStatus.skillLabels} skill labels · {mlStatus.progressPercent}% progress
                </span>
              </div>
            ) : (
              <p className="text-xs text-slate-500">ML training status is unavailable.</p>
            )}
          </div>
        </Card>

        <Card title="Recent Registered Users">
          <div className="space-y-3">
            {users.map((u) => (
              <div key={u.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                <div>
                  <h4 className="font-bold text-slate-900">{u.name}</h4>
                  <span className="text-[10px] text-slate-400">{u.email}</span>
                </div>
                <Badge variant={u.role === 'admin' ? 'danger' : u.role === 'officer' ? 'brand' : 'neutral'}>
                  {u.role.toUpperCase()}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
