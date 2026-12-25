import { apiRequest } from './apiClient';
import { mockStorage } from '../mock/mockStorage';
import { PlacementDrive, DriveSkillGap, SkillGapItem, DriveApplicant, MlSkillGapReport } from '../types';

export const driveService = {
  getDrives: async (): Promise<PlacementDrive[]> => {
    return apiRequest('GET', '/drives', null, () => {
      return mockStorage.getDrives();
    });
  },

  getDriveById: async (id: string): Promise<PlacementDrive> => {
    return apiRequest('GET', `/drives/${id}`, null, () => {
      const drives = mockStorage.getDrives();
      const drive = drives.find((d) => d.id === id);
      if (!drive) throw new Error('Drive not found');
      return drive;
    });
  },

  createDrive: async (data: Omit<PlacementDrive, 'id' | 'totalApplicantsCount'>): Promise<PlacementDrive> => {
    return apiRequest('POST', '/drives', data, () => {
      const drives = mockStorage.getDrives();
      const newDrive: PlacementDrive = {
        ...data,
        id: `drive-${Date.now()}`,
        totalApplicantsCount: 0,
      };
      const updated = [newDrive, ...drives];
      mockStorage.setDrives(updated);
      mockStorage.addAuditLog({
        userId: mockStorage.getCurrentUserId(),
        userName: 'Officer',
        userRole: 'officer',
        action: `CREATED_DRIVE (${newDrive.companyName} - ${newDrive.roleTitle})`,
        ipAddress: '127.0.0.1',
        severity: 'info',
      });
      return newDrive;
    });
  },

  updateDrive: async (id: string, updates: Partial<PlacementDrive>): Promise<PlacementDrive> => {
    return apiRequest('PUT', `/drives/${id}`, updates, () => {
      const drives = mockStorage.getDrives();
      const idx = drives.findIndex((d) => d.id === id);
      if (idx === -1) throw new Error('Drive not found');
      drives[idx] = { ...drives[idx], ...updates };
      mockStorage.setDrives(drives);
      return drives[idx];
    });
  },

  applyToDrive: async (driveId: string): Promise<{ success: boolean; drive: PlacementDrive }> => {
    return apiRequest('POST', `/drives/${driveId}/applications`, null, () => {
      const drives = mockStorage.getDrives();
      const idx = drives.findIndex((d) => d.id === driveId);
      if (idx !== -1) {
        drives[idx].isApplied = true;
        drives[idx].totalApplicantsCount += 1;
        mockStorage.setDrives(drives);
      }
      return { success: true, drive: drives[idx] };
    });
  },

  getDriveSkillGap: async (driveId: string): Promise<DriveSkillGap> => {
    return apiRequest('GET', `/drives/${driveId}/eligibility`, null, () => {
      const drive = mockStorage.getDrives().find((d) => d.id === driveId);
      const profile = mockStorage.getStudentProfile();

      if (!drive) throw new Error('Drive not found');

      const isEligibleBranch = drive.eligibleBranches.includes(profile.branch);
      const isEligibleCgpa = profile.cgpa >= drive.minCgpa;
      const isEligibleBacklogs = profile.backlogs <= drive.maxBacklogs;
      const isEligible = isEligibleBranch && isEligibleCgpa && isEligibleBacklogs;

      const eligibilityReasons: string[] = [];
      if (!isEligibleBranch) eligibilityReasons.push(`Branch '${profile.branch}' is not in eligible branches list.`);
      if (!isEligibleCgpa) eligibilityReasons.push(`CGPA ${profile.cgpa} is below minimum requirement of ${drive.minCgpa}.`);
      if (!isEligibleBacklogs) eligibilityReasons.push(`Active backlogs exceed maximum allowed (${drive.maxBacklogs}).`);

      const skillGaps: SkillGapItem[] = drive.requiredSkills.map((req) => {
        const studentSkill = profile.skills.find((s) => s.name.toLowerCase() === req.name.toLowerCase());
        const currentPercent = studentSkill ? studentSkill.masteryPercent : 45;
        const gapPercent = Math.max(0, req.minMasteryPercent - currentPercent);
        let status: 'proficient' | 'needs_improvement' | 'critical_gap' = 'proficient';
        if (gapPercent > 15) status = 'critical_gap';
        else if (gapPercent > 0) status = 'needs_improvement';

        return {
          skillName: req.name,
          requiredPercent: req.minMasteryPercent,
          currentPercent,
          gapPercent,
          status,
          recommendedResources: [
            { title: `${req.name} Mastery Guide`, type: 'article', url: '#' },
            { title: `Top Interview Problems: ${req.name}`, type: 'practice', url: '#' },
          ],
        };
      });

      const totalRequired = drive.requiredSkills.reduce((acc, curr) => acc + curr.minMasteryPercent, 0);
      const totalCurrent = skillGaps.reduce((acc, curr) => acc + curr.currentPercent, 0);
      const readinessPercentage = Math.round((totalCurrent / totalRequired) * 100);

      return {
        driveId: drive.id,
        driveTitle: drive.roleTitle,
        companyName: drive.companyName,
        readinessPercentage: Math.min(100, readinessPercentage),
        isEligible,
        eligibilityReasons,
        skillGaps,
      };
    });
  },

  getDriveApplicants: async (driveId: string): Promise<DriveApplicant[]> => {
    return apiRequest('GET', `/drives/${driveId}/applications`, null, () => {
      return mockStorage.getApplicants();
    });
  },

  getEligibility: async (driveId: string): Promise<DriveSkillGap> => {
    return driveService.getDriveSkillGap(driveId);
  },

  analyzeJobDescription: async (jobDescription: string): Promise<MlSkillGapReport> => {
    return apiRequest('POST', '/skill-gap/analyze', { jobDescription }, () => {
      throw new Error('The ML skill-gap model is unavailable until it has been trained with a reviewed labeled dataset.');
    });
  },

  createGapAssessment: async (jobDescription: string): Promise<MlSkillGapReport> => {
    return apiRequest('POST', '/skill-gap/create-assessment', { jobDescription }, () => {
      throw new Error('The ML gap assessment could not be generated.');
    });
  },
};
