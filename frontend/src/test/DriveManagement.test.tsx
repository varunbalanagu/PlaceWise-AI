import { describe, it, expect } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { PlacementDrivesPage } from '../pages/student/PlacementDrivesPage';
import { ToastProvider } from '../context/ToastContext';

describe('PlacementDrivesPage Component', () => {
  it('renders placement drives and filters', async () => {
    render(
      <BrowserRouter>
        <ToastProvider>
          <PlacementDrivesPage />
        </ToastProvider>
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Campus Placement Drives/i)).toBeInTheDocument();
      expect(screen.getByPlaceholderText(/Search company name or role title/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Nexus Tech Global/i).length).toBeGreaterThan(0);
    });
  });
});
