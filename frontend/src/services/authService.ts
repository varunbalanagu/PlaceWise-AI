import { apiRequest, clearAuthTokens, saveAuthTokens, USE_MOCK_API } from './apiClient';
import { mockStorage } from '../mock/mockStorage';
import { User, UserRole } from '../types';

export const authService = {
  login: async (email: string, password: string, role: UserRole): Promise<{ user: User; token: string; refreshToken?: string }> => {
    const result = await apiRequest<{ user: User; token: string; refreshToken?: string }>('POST', '/auth/login', { email, password, role }, () => {
      const users = mockStorage.getUsers();
      let user = users.find((u) => u.role === role);
      if (!user) {
        user = {
          id: `user-${role}-${Date.now()}`,
          email,
          name: email.split('@')[0],
          role,
          createdAt: new Date().toISOString(),
          status: 'active',
        };
        mockStorage.setUsers([...users, user]);
      }
      mockStorage.setCurrentUserId(user.id);
      return { user, token: `mock-token-${user.id}` };
    });
    saveAuthTokens(result.token, result.refreshToken);
    return result;
  },

  register: async (data: { email: string; name: string; password: string; role: UserRole; branch?: string; graduationYear?: number }): Promise<{ user: User; token: string; refreshToken?: string }> => {
    const result = await apiRequest<{ user: User; token: string; refreshToken?: string }>('POST', '/auth/register', data, () => {
      const users = mockStorage.getUsers();
      const newUser: User = {
        id: `user-${data.role}-${Date.now()}`,
        email: data.email,
        name: data.name,
        role: data.role,
        department: data.branch || 'Computer Science',
        targetGradYear: data.graduationYear || 2026,
        onboarded: false,
        createdAt: new Date().toISOString(),
        status: 'active',
      };
      mockStorage.setUsers([...users, newUser]);
      mockStorage.setCurrentUserId(newUser.id);
      return { user: newUser, token: `mock-token-${newUser.id}` };
    });
    saveAuthTokens(result.token, result.refreshToken);
    return result;
  },

  getCurrentUser: async (): Promise<User | null> => {
    if (!USE_MOCK_API && !localStorage.getItem('prepmate_auth_token')) return null;
    return apiRequest('GET', '/auth/me', null, () => {
      const currentId = mockStorage.getCurrentUserId();
      const users = mockStorage.getUsers();
      return users.find((u) => u.id === currentId) || null;
    });
  },

  updateOnboardingStatus: async (onboarded: boolean): Promise<User> => {
    return apiRequest('PATCH', '/auth/onboarding', { onboarded }, () => {
      const currentId = mockStorage.getCurrentUserId();
      const users = mockStorage.getUsers();
      const index = users.findIndex((u) => u.id === currentId);
      if (index !== -1) {
        users[index].onboarded = onboarded;
        mockStorage.setUsers(users);
        return users[index];
      }
      throw new Error('User not found');
    });
  },

  logout: async (): Promise<void> => {
    const refreshToken = localStorage.getItem('prepmate_refresh_token');
    try {
      if (!USE_MOCK_API && refreshToken) {
        await apiRequest('POST', '/auth/logout', { refreshToken });
      }
    } finally {
      clearAuthTokens();
    }
  },
};
