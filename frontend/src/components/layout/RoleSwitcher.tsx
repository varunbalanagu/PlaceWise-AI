import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { Sparkles, User, ShieldCheck, Briefcase } from 'lucide-react';

export const RoleSwitcher: React.FC = () => {
  const { user, switchRole } = useAuth();

  const roles: { role: UserRole; label: string; icon: React.ReactNode }[] = [
    { role: 'student', label: 'Student Portal', icon: <User className="w-3.5 h-3.5" /> },
    { role: 'officer', label: 'Placement Officer', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { role: 'admin', label: 'Admin Portal', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="bg-slate-900 text-white px-4 py-1.5 flex items-center justify-between text-xs border-b border-slate-800">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 bg-amber-500/20 text-amber-300 font-semibold px-2 py-0.5 rounded-full text-[10px]">
          <Sparkles className="w-3 h-3" /> DEMO MODE ENABLED
        </span>
        <span className="text-slate-400 hidden sm:inline">Quick Role Switcher:</span>
      </div>
      <div className="flex items-center gap-1">
        {roles.map((r) => {
          const isActive = user?.role === r.role;
          return (
            <button
              key={r.role}
              onClick={() => switchRole(r.role)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all text-xs font-medium ${
                isActive
                  ? 'bg-brand-600 text-white shadow-xs'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {r.icon}
              <span>{r.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
