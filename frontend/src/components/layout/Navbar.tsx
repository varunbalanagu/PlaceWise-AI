import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Bell, Search, Menu, LogOut, Settings, User as UserIcon, CheckCircle } from 'lucide-react';
import { Badge } from '../common/Badge';
import { Link, useNavigate } from 'react-router-dom';

interface NavbarProps {
  onToggleMobileSidebar: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onToggleMobileSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const mockNotifs = [
    { id: '1', title: 'Nexus Tech Drive Published', time: '10m ago' },
    { id: '2', title: 'Diagnostic Assessment Evaluated', time: '1h ago' },
  ];

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileSidebar}
          className="lg:hidden text-slate-500 hover:text-slate-700 p-2 rounded-lg"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative hidden sm:block w-64 md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search drives, skills, tests..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-4 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 text-slate-800"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        {user && (
          <Badge variant={user.role === 'admin' ? 'danger' : user.role === 'officer' ? 'brand' : 'success'}>
            {user.role.toUpperCase()}
          </Badge>
        )}

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-brand-600 rounded-full" />
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-40 animate-in fade-in zoom-in-95 duration-100">
              <div className="px-4 py-2 border-b border-slate-100 flex justify-between items-center">
                <h4 className="text-xs font-semibold text-slate-900">Notifications</h4>
                <Link
                  to="/student/notifications"
                  onClick={() => setShowNotifications(false)}
                  className="text-[11px] text-brand-600 font-medium hover:underline"
                >
                  View All
                </Link>
              </div>
              <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                {mockNotifs.map((n) => (
                  <div key={n.id} className="p-3 hover:bg-slate-50 transition-colors">
                    <div className="flex items-start gap-2">
                      <CheckCircle className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-medium text-slate-800">{n.title}</p>
                        <span className="text-[10px] text-slate-400">{n.time}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <img
              src={user?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
              alt={user?.name}
              className="w-8 h-8 rounded-full object-cover border border-slate-200"
            />
            <div className="text-left hidden md:block">
              <span className="block text-xs font-semibold text-slate-800">{user?.name}</span>
              <span className="block text-[10px] text-slate-400">{user?.email}</span>
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 py-1 z-40 animate-in fade-in zoom-in-95 duration-100">
              <Link
                to={user?.role === 'student' ? '/student/profile' : user?.role === 'officer' ? '/officer/profile' : '/admin/dashboard'}
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
              >
                <UserIcon className="w-4 h-4 text-slate-400" /> My Profile
              </Link>
              <Link
                to="/student/settings"
                onClick={() => setShowUserMenu(false)}
                className="flex items-center gap-2 px-4 py-2 text-xs text-slate-700 hover:bg-slate-50"
              >
                <Settings className="w-4 h-4 text-slate-400" /> Account Settings
              </Link>
              <div className="border-t border-slate-100 my-1" />
              <button
                onClick={() => {
                  setShowUserMenu(false);
                  logout();
                  navigate('/login');
                }}
                className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
