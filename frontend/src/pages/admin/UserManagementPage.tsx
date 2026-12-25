import React, { useState, useEffect } from 'react';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useToast } from '../../context/ToastContext';
import { adminService } from '../../services/adminService';
import { User } from '../../types';
import { Users, Shield, CheckCircle, Ban } from 'lucide-react';

export const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const { addToast } = useToast();

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await adminService.getUsers();
      setUsers(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleStatus = async (user: User) => {
    const nextStatus = user.status === 'active' ? 'suspended' : 'active';
    const updated = await adminService.updateUserStatus(user.id, nextStatus);
    setUsers(updated);
    addToast('info', 'User Status Updated', `${user.name} is now ${nextStatus}.`);
  };

  if (loading) return <LoadingSkeleton type="table" count={4} />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">User Directory & Permissions</h2>
        <p className="text-xs text-slate-500 mt-1">Manage student, placement officer, and administrative account accesses</p>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4 font-semibold">User</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Department</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-bold text-slate-900 block">{u.name}</span>
                    <span className="text-[10px] text-slate-400">{u.email}</span>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={u.role === 'admin' ? 'danger' : u.role === 'officer' ? 'brand' : 'neutral'}>
                      {u.role.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{u.department || 'N/A'}</td>
                  <td className="py-3 px-4">
                    <Badge variant={u.status === 'active' ? 'success' : 'danger'}>
                      {u.status.toUpperCase()}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <Button
                      variant={u.status === 'active' ? 'danger' : 'outline'}
                      size="sm"
                      onClick={() => handleToggleStatus(u)}
                    >
                      {u.status === 'active' ? 'Suspend' : 'Activate'}
                    </Button>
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
