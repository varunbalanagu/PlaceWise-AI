import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  User,
  Briefcase,
  Target,
  FileSpreadsheet,
  CheckSquare,
  HelpCircle,
  Video,
  BarChart3,
  Bell,
  Settings,
  ShieldCheck,
  BookOpen,
  Cpu,
  Activity,
  Award,
  Layers,
  GraduationCap
} from 'lucide-react';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { user } = useAuth();
  const role = user?.role || 'student';

  const studentNav = [
    { label: 'Dashboard', path: '/student/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Profile & Skills', path: '/student/profile', icon: <User className="w-4 h-4" /> },
    { label: 'Placement Drives', path: '/student/drives', icon: <Briefcase className="w-4 h-4" /> },
    { label: 'Diagnostic Assessment', path: '/student/assessments/diagnostic', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { label: 'Personalized Study Plan', path: '/student/study-plan', icon: <CheckSquare className="w-4 h-4" /> },
    { label: 'Practice Question Bank', path: '/student/question-bank', icon: <HelpCircle className="w-4 h-4" /> },
    { label: 'AI Mock Interview', path: '/student/interviews/setup', icon: <Video className="w-4 h-4" /> },
    { label: 'Progress Analytics', path: '/student/analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { label: 'Notifications', path: '/student/notifications', icon: <Bell className="w-4 h-4" /> },
    { label: 'Settings', path: '/student/settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const officerNav = [
    { label: 'Officer Dashboard', path: '/officer/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Placement Drives CRUD', path: '/officer/drives', icon: <Briefcase className="w-4 h-4" /> },
    { label: 'Create New Drive', path: '/officer/drives/new', icon: <Target className="w-4 h-4" /> },
    { label: 'Officer Profile', path: '/officer/profile', icon: <User className="w-4 h-4" /> },
  ];

  const adminNav = [
    { label: 'Admin Dashboard', path: '/admin/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'User Management', path: '/admin/users', icon: <ShieldCheck className="w-4 h-4" /> },
    { label: 'Question Bank Setup', path: '/admin/questions', icon: <Layers className="w-4 h-4" /> },
    { label: 'Learning Resources', path: '/admin/resources', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'ML Status & Metrics', path: '/admin/ml-status', icon: <Cpu className="w-4 h-4" /> },
    { label: 'Audit Logs View', path: '/admin/audit-logs', icon: <Activity className="w-4 h-4" /> },
  ];

  const navItems = role === 'admin' ? adminNav : role === 'officer' ? officerNav : studentNav;

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-sky-400 flex items-center justify-center shadow-lg shadow-brand-500/30">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight text-white flex items-center gap-1">
              PlaceWise <span className="text-brand-400 font-semibold text-xs">AI</span>
            </h1>
            <p className="text-[10px] text-slate-400">Campus Placement Suite</p>
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Navigation
          </div>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-brand-600 text-white shadow-sm font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>

        {/* Bottom Banner */}
        <div className="p-4 m-3 bg-slate-800/80 rounded-xl border border-slate-700/60">
          <div className="flex items-center gap-2 mb-1">
            <Award className="w-4 h-4 text-amber-400" />
            <h4 className="text-xs font-semibold text-white">Target 2026 Batch</h4>
          </div>
          <p className="text-[11px] text-slate-400">Average Readiness: 78%</p>
        </div>
      </aside>
    </>
  );
};
