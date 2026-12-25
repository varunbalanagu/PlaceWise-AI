import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { GraduationCap, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Select } from '../../components/common/Select';
import { profileService } from '../../services/profileService';

export const OnboardingPage: React.FC = () => {
  const { updateOnboarded } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [cgpa, setCgpa] = useState('8.8');
  const [backlogs, setBacklogs] = useState('0');
  const [branch, setBranch] = useState('Computer Science');
  const [targetCompanies, setTargetCompanies] = useState('Google, Microsoft, Amazon');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFinish = async () => {
    setIsSubmitting(true);
    try {
      await profileService.updateProfile({
        cgpa: parseFloat(cgpa),
        backlogs: parseInt(backlogs, 10),
        branch,
        targetCompanies: targetCompanies.split(',').map((s) => s.trim()),
      });
      await updateOnboarded(true);
      addToast('success', 'Onboarding Complete!', 'Your placement readiness dashboard is active.');
      navigate('/student/dashboard');
    } catch (err: any) {
      addToast('error', 'Error saving onboarding profile', err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-xl w-full bg-white rounded-2xl shadow-2xl p-8 border border-slate-100">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-6">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-brand-600" />
            <h2 className="text-lg font-bold text-slate-900">Student Profile Onboarding</h2>
          </div>
          <span className="text-xs font-semibold text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full">
            Step {step} of 3
          </span>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-800">Academic Standing</h3>
            <p className="text-xs text-slate-500">Provide your verified academic details for eligibility matching.</p>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Cumulative CGPA" type="number" step="0.1" value={cgpa} onChange={(e) => setCgpa(e.target.value)} />
              <Input label="Active Backlogs" type="number" value={backlogs} onChange={(e) => setBacklogs(e.target.value)} />
            </div>
            <Select
              label="Engineering Branch"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
              options={[
                { value: 'Computer Science', label: 'Computer Science' },
                { value: 'Information Technology', label: 'Information Tech' },
                { value: 'Electronics & Communication', label: 'Electronics & Comm' },
              ]}
            />
            <Button variant="primary" className="w-full mt-4" rightIcon={<ArrowRight className="w-4 h-4" />} onClick={() => setStep(2)}>
              Continue to Preferences
            </Button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-800">Target Companies & Placement Goals</h3>
            <p className="text-xs text-slate-500">Enter comma-separated target dream companies.</p>
            <Input
              label="Target Companies"
              value={targetCompanies}
              onChange={(e) => setTargetCompanies(e.target.value)}
              placeholder="Google, Microsoft, Adobe"
            />
            <div className="flex gap-3 mt-4">
              <Button variant="outline" leftIcon={<ArrowLeft className="w-4 h-4" />} onClick={() => setStep(1)}>
                Back
              </Button>
              <Button variant="primary" className="flex-1" rightIcon={<ArrowRight className="w-4 h-4" />} onClick={() => setStep(3)}>
                Review & Confirm
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 text-center py-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
            <h3 className="text-lg font-bold text-slate-900">You're All Set!</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Your profile is now calibrated to match placement drive eligibility criteria and generate personalized diagnostic tests.
            </p>
            <div className="pt-4 flex gap-3">
              <Button variant="outline" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button variant="primary" className="flex-1" isLoading={isSubmitting} onClick={handleFinish}>
                Go to Student Dashboard
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
