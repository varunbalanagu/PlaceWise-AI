import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { driveService } from '../../services/driveService';
import { DriveSkillGap, MlSkillGapReport, PlacementDrive } from '../../types';
import { Target, CheckCircle2, AlertTriangle, ArrowLeft, BookOpen, ExternalLink } from 'lucide-react';

export const SkillGapAnalysisPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [gapData, setGapData] = useState<DriveSkillGap | null>(null);
  const [drive, setDrive] = useState<PlacementDrive | null>(null);
  const [mlReport, setMlReport] = useState<MlSkillGapReport | null>(null);
  const [mlUnavailable, setMlUnavailable] = useState('');
  const [creatingAssessment, setCreatingAssessment] = useState(false);
  const [loading, setLoading] = useState(true);

  const createGapAssessment = async () => {
    if (!drive) return;
    setCreatingAssessment(true);
    try {
      const report = await driveService.createGapAssessment(drive.description);
      if (report.generatedAssessment) {
        navigate(`/student/assessments/${report.generatedAssessment.id}`);
      }
    } catch (error) {
      setMlUnavailable(error instanceof Error ? error.message : 'The gap assessment could not be generated.');
    } finally {
      setCreatingAssessment(false);
    }
  };

  useEffect(() => {
    const fetchGap = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const [data, driveData] = await Promise.all([
          driveService.getDriveSkillGap(id),
          driveService.getDriveById(id),
        ]);
        setGapData(data);
        setDrive(driveData);
        setMlReport(null);
        setMlUnavailable('');
        try {
          setMlReport(await driveService.analyzeJobDescription(driveData.description));
        } catch (error) {
          setMlUnavailable(error instanceof Error ? error.message : 'The trained ML model is unavailable.');
        }
      } catch {
        setGapData(null);
      } finally {
        setLoading(false);
      }
    };
    fetchGap();
  }, [id]);

  if (loading) return <LoadingSkeleton type="dashboard" />;
  if (!gapData) return <div className="text-slate-500 text-center py-12">Skill Gap Analysis unavailable.</div>;

  return (
    <div className="space-y-6">
      <Link to={`/student/drives/${id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
        <ArrowLeft className="w-4 h-4" /> Back to Drive Details
      </Link>

      {/* Hero Summary Header */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 md:p-8 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 border border-slate-800">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-medium mb-3">
            <Target className="w-4 h-4 text-brand-400" /> DRIVE ELIGIBILITY & SKILL ANALYSIS
          </div>
          <h2 className="text-2xl font-bold">{gapData.driveTitle}</h2>
          <p className="text-xs text-slate-400 mt-1">{gapData.companyName}</p>
        </div>

        <div className="bg-slate-800 p-4 rounded-xl border border-slate-700 text-center min-w-48">
          <span className="text-xs font-semibold text-slate-400 block mb-1">Target Readiness Score</span>
          <span className="text-3xl font-extrabold text-brand-400">{gapData.readinessPercentage}%</span>
          <div className="mt-2">
            <Badge variant={gapData.isEligible ? 'success' : 'danger'}>
              {gapData.isEligible ? 'Eligible for Drive' : 'Eligibility Action Required'}
            </Badge>
          </div>
        </div>
      </div>

      {/* Skill Gaps Breakdown */}
      <Card title="Required vs Current Skill Comparison" subtitle="Detailed gap percentage analysis for each specified technical topic">
        <div className="space-y-6">
          {gapData.skillGaps.map((item) => (
            <div key={item.skillName} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {item.status === 'proficient' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-500" />
                  )}
                  <h4 className="text-sm font-bold text-slate-900">{item.skillName}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={item.status === 'proficient' ? 'success' : item.status === 'critical_gap' ? 'danger' : 'warning'}>
                    {item.status === 'proficient' ? 'Proficient' : `Gap: -${item.gapPercent}%`}
                  </Badge>
                  <span className="text-xs text-slate-500">Req: {item.requiredPercent}% | Current: {item.currentPercent}%</span>
                </div>
              </div>

              <ProgressBar value={item.currentPercent} color={item.status === 'proficient' ? 'emerald' : 'amber'} />

              {item.recommendedResources.length > 0 && (
                <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center gap-3 text-xs">
                  <span className="text-slate-500 font-semibold flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-brand-600" /> Recommended Study Guide:
                  </span>
                  {item.recommendedResources.map((res, idx) => (
                    <a key={idx} href={res.url} className="text-brand-600 font-medium hover:underline flex items-center gap-1">
                      {res.title} <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card
        title="Job-description ML analysis"
        subtitle={drive ? `${drive.companyName} · ${drive.roleTitle}` : 'Predicted skills, preparation gaps, and matching assessment topics'}
      >
        {mlReport ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="success">Trained model · {mlReport.modelVersion}</Badge>
              <Badge variant={mlReport.datasetSource === 'synthetic_demo' ? 'warning' : 'neutral'}>
                Dataset: {mlReport.datasetSource}
              </Badge>
              <Badge variant="neutral">Mastery target: {mlReport.requiredMasteryPolicyPercent}%</Badge>
              {mlReport.skillGaps.some((skill) => skill.gapPercent > 0) && (
                <Button size="sm" onClick={createGapAssessment} isLoading={creatingAssessment}>
                  Create gap assessment
                </Button>
              )}
            </div>
            {mlReport.datasetSource === 'synthetic_demo' && (
              <p role="note" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                This model was trained on fictional demo examples. Its outputs are for UI testing only and are not reliable hiring or assessment recommendations.
              </p>
            )}
            <p className="text-xs text-slate-600">
              The model predicts which labeled skills occur in the job description. Mastery gaps compare your profile with the stated target; they are not ML-predicted proficiency.
            </p>
            {mlReport.skillGaps.length === 0 ? (
              <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                {mlReport.message || 'No skills were identified above the model confidence threshold.'}
              </p>
            ) : (
              <div className="space-y-3">
                {mlReport.skillGaps.map((skill) => (
                  <div key={skill.skillName} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3">
                    <div>
                      <strong className="text-sm text-slate-900">{skill.skillName}</strong>
                      <p className="text-xs text-slate-500">Model confidence: {(skill.confidence * 100).toFixed(0)}%</p>
                    </div>
                    <Badge variant={skill.status === 'proficient' ? 'success' : skill.status === 'critical_gap' ? 'danger' : 'warning'}>
                      {skill.gapPercent === 0 ? 'Target met' : `${skill.gapPercent}% mastery gap`}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            {mlReport.recommendedTests.length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <h4 className="text-sm font-semibold text-slate-900">Recommended assessments by gap topic</h4>
                <ul className="mt-2 space-y-2">
                  {mlReport.recommendedTests.map((test) => (
                    <li key={test.topic} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-slate-700">{test.topic} · {test.questionCount} practice questions</span>
                      {test.assessments.length > 0 ? (
                        <Link className="font-semibold text-brand-700 hover:underline" to="/student/assessments/diagnostic">
                          Take diagnostic
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-500">No matching assessment configured</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-900">ML analysis is not available yet</p>
            <p className="mt-1 text-xs text-amber-800">{mlUnavailable || 'A trained job-description model is required.'}</p>
            <p className="mt-2 text-xs text-amber-800">
              The configured drive requirement comparison above is separate and does not claim to be an ML prediction.
            </p>
          </div>
        )}
      </Card>
    </div>
  );
};
