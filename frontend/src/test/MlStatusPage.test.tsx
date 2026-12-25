import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ToastProvider } from '../context/ToastContext';
import { MlStatusPage } from '../pages/admin/MlStatusPage';
import { adminService } from '../services/adminService';
import { MlTrainingStatus } from '../types';

vi.mock('../services/adminService', () => ({
  adminService: {
    getMlTrainingStatus: vi.fn(),
    startMlTraining: vi.fn(),
    getMlDemoDataset: vi.fn(),
    analyzeMlModel: vi.fn(),
  },
}));

const awaitingTraining: MlTrainingStatus = {
  name: 'Job Description Skill Extractor',
  status: 'awaiting_dataset',
  stage: 'waiting_for_labeled_data',
  progressPercent: 0,
  message: 'Provide a reviewed, labeled job-description dataset to train this model.',
  trainingExamples: 0,
  skillLabels: 0,
  datasetSource: null,
  evaluation: null,
  modelVersion: null,
  updatedAt: null,
  error: null,
  artifactAvailable: false,
};

describe('ML training progress page', () => {
  it('states that no model has been trained before a labeled dataset is provided', async () => {
    vi.mocked(adminService.getMlTrainingStatus).mockResolvedValue(awaitingTraining);

    render(
      <ToastProvider>
        <MlStatusPage />
      </ToastProvider>
    );

    expect(await screen.findByText(/AWAITING DATASET/i)).toBeInTheDocument();
    expect(screen.getByText(/No evaluation score is available yet/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Submit dataset and train/i })).toBeInTheDocument();
  });

  it('loads the sample dataset and displays actual playground results', async () => {
    vi.mocked(adminService.getMlTrainingStatus).mockResolvedValue(awaitingTraining);
    vi.mocked(adminService.getMlDemoDataset).mockResolvedValue({
      csvContent: 'job_description,required_skills,data_source\nsample,Backend,synthetic_demo',
      datasetSource: 'synthetic_demo',
    });
    vi.mocked(adminService.analyzeMlModel).mockResolvedValue({
      modelVersion: 'demo-v1',
      analysisSource: 'trained_ml_model',
      datasetSource: 'synthetic_demo',
      requiredMasteryPolicyPercent: 70,
      readinessPercentage: 35,
      skillGaps: [{
        skillName: 'System Design Primitives',
        requiredPercent: 70,
        currentPercent: 35,
        gapPercent: 35,
        confidence: 0.82,
        status: 'critical_gap',
      }],
      recommendedTestTopics: ['System Design Primitives'],
      recommendedTests: [{
        topic: 'System Design Primitives',
        questionCount: 0,
        assessments: [],
        available: false,
      }],
      message: null,
    });

    render(
      <ToastProvider>
        <MlStatusPage />
      </ToastProvider>
    );

    fireEvent.click(await screen.findByRole('button', { name: /Load synthetic sample/i }));
    await waitFor(() => expect(screen.getByLabelText(/Labeled dataset CSV/i)).toHaveValue(
      'job_description,required_skills,data_source\nsample,Backend,synthetic_demo'
    ));

    fireEvent.click(screen.getByRole('button', { name: /Test trained model/i }));
    expect(await screen.findByText(/Confidence 82\.0%/)).toBeInTheDocument();
    expect(screen.getByText(/UI testing only|Synthetic demo data/i)).toBeInTheDocument();
    expect(adminService.analyzeMlModel).toHaveBeenCalledWith(expect.objectContaining({
      requiredMasteryPercent: 70,
      studentSkills: [
        { name: 'System Design Primitives', masteryPercent: 35 },
        { name: 'Core CS Fundamentals', masteryPercent: 55 },
      ],
    }));
  });
});
