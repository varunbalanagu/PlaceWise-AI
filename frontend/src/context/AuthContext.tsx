import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '../types';
import { authService } from '../services/authService';
import { mockStorage } from '../mock/mockStorage';
import { USE_MOCK_API } from '../services/apiClient';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, role: UserRole) => Promise<void>;
  register: (data: { email: string; name: string; password: string; role: UserRole; branch?: string; graduationYear?: number }) => Promise<void>;
  logout: () => Promise<void>;
  switchRole: (role: UserRole) => Promise<void>;
  updateOnboarded: (status: boolean) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const currentUser = await authService.getCurrentUser();
        setUser(currentUser);
      } catch (err) {
        console.error('Failed to restore auth state', err);
      } finally {
        setLoading(false);
      }
    };
    initAuth();

    const handleExpired = () => {
      setUser(null);
    };
    window.addEventListener('prepmate:session-expired', handleExpired);
    return () => window.removeEventListener('prepmate:session-expired', handleExpired);
  }, []);

  const login = async (email: string, password: string, role: UserRole) => {
    setLoading(true);
    try {
      const res = await authService.login(email, password, role);
      setUser(res.user);
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: { email: string; name: string; password: string; role: UserRole; branch?: string; graduationYear?: number }) => {
    setLoading(true);
    try {
      const res = await authService.register(data);
      setUser(res.user);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await authService.logout();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const switchRole = async (targetRole: UserRole) => {
    if (!USE_MOCK_API) throw new Error('Role switching is only available in clearly labelled demo mode.');
    setLoading(true);
    try {
      const users = mockStorage.getUsers();
      let targetUser = users.find((u) => u.role === targetRole);
      if (!targetUser) {
        targetUser = {
          id: `user-${targetRole}-demo`,
          email: `${targetRole}@prepmate.ai`,
          name: targetRole === 'student' ? 'Alex Rivera' : targetRole === 'officer' ? 'Prof. Sarah Jenkins' : 'Dr. Michael Chen',
          role: targetRole,
          createdAt: new Date().toISOString(),
          status: 'active',
          onboarded: true,
        };
      }
      mockStorage.setCurrentUserId(targetUser.id);
      setUser(targetUser);
    } finally {
      setLoading(false);
    }
  };

  const updateOnboarded = async (status: boolean) => {
    const updated = await authService.updateOnboardingStatus(status);
    setUser(updated);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, switchRole, updateOnboarded }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
