import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { StudentDashboard } from '../pages/student/StudentDashboard';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

// Mock Recharts ResponsiveContainer to avoid jsdom zero width/height issue
vi.mock('recharts', async () => {
  const original = await vi.importActual<any>('recharts');
  return {
    ...original,
    ResponsiveContainer: ({ children }: any) => <div style={{ width: 400, height: 300 }}>{children}</div>,
  };
});

describe('StudentDashboard Component', () => {
  it('renders student readiness metrics and tasks', async () => {
    render(
      <BrowserRouter>
        <AuthProvider>
          <ToastProvider>
            <StudentDashboard />
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Welcome back, Computer Science Student!/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Active Placement Drives/i).length).toBeGreaterThan(0);
    });
  });
});
