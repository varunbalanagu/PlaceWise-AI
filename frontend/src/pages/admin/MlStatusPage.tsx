import React, { useCallback, useEffect, useState } from 'react';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { Button } from '../../components/common/Button';
import { adminService } from '../../services/adminService';
import { MlTrainingStatus } from '../../types';
import { AlertTriangle, CheckCircle2, Cpu, FlaskConical, RefreshCw } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { MlPlaygroundRequest, MlSkillGapReport } from '../../types';

const stageLabel = (stage: string) =>
  stage.replace(/_/g, ' ').replace(/\b\w/g, (letter: string) => letter.toUpperCase());

export const MlStatusPage: React.FC = () => {
  const [training, setTraining] = useState<MlTrainingStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [csvContent, setCsvContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [jobDescription, setJobDescription] = useState(
    'Design a scalable backend service using caches, databases, message queues, and horizontal scaling.'
  );
  const [studentSkills, setStudentSkills] = useState('System Design Primitives,35\nCore CS Fundamentals,55');
  const [requiredMasteryPercent, setRequiredMasteryPercent] = useState(70);
  const [analysis, setAnalysis] = useState<MlSkillGapReport | null>(null);
  const [analysisError, setAnalysisError] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const { addToast } = useToast();

  const refresh = useCallback(async () => {
    setError('');
    try {
      setTraining(await adminService.getMlTrainingStatus());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load model training status.');
    } finally {
      setLoading(false);
    }
  }, []);

  const submitDataset = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const result = await adminService.startMlTraining(csvContent);
      setCsvContent('');
      addToast('success', 'Training queued', result.message);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not start model training.');
    } finally {
      setSubmitting(false);
    }
  };

  const loadDemoDataset = async () => {
    setLoadingDemo(true);
    try {
      const sample = await adminService.getMlDemoDataset();
      setCsvContent(sample.csvContent);
      addToast('success', 'Sample dataset loaded', 'Synthetic examples are marked for demo use.');
    } catch (cause) {
      addToast('error', 'Could not load sample dataset', cause instanceof Error ? cause.message : 'Try again.');
    } finally {
      setLoadingDemo(false);
    }
  };

  const submitAnalysis = async (event: React.FormEvent) => {
    event.preventDefault();
    setAnalysis(null);
    setAnalysisError('');

    const skills: MlPlaygroundRequest['studentSkills'] = [];
    for (const [index, line] of studentSkills.split(/\r?\n/).entries()) {
      if (!line.trim()) continue;
      const parts = line.split(',');
      const name = parts[0]?.trim();
      const mastery = Number(parts[1]?.trim());
      if (parts.length !== 2 || !name || !Number.isInteger(mastery) || mastery < 0 || mastery > 100) {
        setAnalysisError(`Skill row ${index + 1} must be in "Skill name,0-100" format.`);
        return;
      }
      skills.push({ name, masteryPercent: mastery });
    }

    setAnalyzing(true);
    try {
      setAnalysis(await adminService.analyzeMlModel({
        jobDescription,
        requiredMasteryPercent,
        studentSkills: skills,
      }));
    } catch (cause) {
      setAnalysisError(cause instanceof Error ? cause.message : 'The model test could not be completed.');
    } finally {
      setAnalyzing(false);
    }
  };

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (training?.status !== 'training') return;
    const timer = window.setInterval(refresh, 2000);
    return () => window.clearInterval(timer);
  }, [refresh, training?.status]);

  if (loading) return <LoadingSkeleton type="card" count={2} />;

  const statusVariant = training?.status === 'ready'
    ? 'success'
    : training?.status === 'failed'
      ? 'danger'
      : training?.status === 'training'
        ? 'brand'
        : 'warning';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">ML Model Training & Evaluation</h2>
          <p className="mt-1 text-xs text-slate-500">
            Job-description skill extraction, training progress, and measured evaluation.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={refresh} leftIcon={<RefreshCw className="h-4 w-4" />}>
          Refresh status
        </Button>
      </div>

      {error && (
        <Card title="Training status unavailable">
          <p className="text-sm text-rose-700">{error}</p>
          <button type="button" onClick={refresh} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">
            Retry
          </button>
        </Card>
      )}

      {training && (
        <>
        <Card className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Cpu className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-bold text-slate-900">{training.name}</h3>
                <p className="mt-1 text-sm text-slate-600">{training.message}</p>
              </div>
            </div>
            <Badge variant={statusVariant}>{training.status.replace(/_/g, ' ').toUpperCase()}</Badge>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-600">
              <span>{stageLabel(training.stage)}</span>
              <strong>{training.progressPercent}%</strong>
            </div>
            <ProgressBar value={training.progressPercent} color={training.status === 'failed' ? 'amber' : 'brand'} />
          </div>

          <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 md:grid-cols-4">
            <div>
              <span className="block text-xs text-slate-500">Labeled examples</span>
              <strong className="text-lg text-slate-900">{training.trainingExamples}</strong>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Skill labels</span>
              <strong className="text-lg text-slate-900">{training.skillLabels}</strong>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Dataset source</span>
              <strong className="text-sm text-slate-900">{training.datasetSource || 'Not set'}</strong>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Model version</span>
              <strong className="break-all text-sm text-slate-900">{training.modelVersion || 'Not trained'}</strong>
            </div>
          </div>

          {training.evaluation ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h4 className="text-sm font-semibold text-slate-900">Held-out evaluation</h4>
              <p className="mt-1 text-sm text-slate-700">
                {training.evaluation.metric.toUpperCase()}: {(training.evaluation.value * 100).toFixed(1)}%
                {' · '}{training.evaluation.holdoutExamples} held-out examples
              </p>
              <p className="mt-1 text-xs text-slate-500">{training.evaluation.note}</p>
            </div>
          ) : (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              No evaluation score is available yet. Scores are never estimated or filled in with demo values.
            </div>
          )}

          {training.error && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              {training.error}
            </div>
          )}

          <div className="rounded-lg bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
            Training runs from the separate <code>ml/</code> package after a reviewed labeled dataset is provided.
            Job-description predictions and recommended assessment topics stay unavailable until a model artifact exists.
          </div>
        </Card>
        <Card title="Train from reviewed job-description data" subtitle="CSV columns: job_description, required_skills. Separate multiple skill labels with semicolons.">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">Need a quick demo? Load the included synthetic CSV into the editor.</p>
            <Button type="button" variant="outline" isLoading={loadingDemo} disabled={training.status === 'training'} onClick={loadDemoDataset}>
              Load synthetic sample
            </Button>
          </div>
          <form onSubmit={submitDataset} className="space-y-4">
            <label htmlFor="ml-training-csv" className="block text-sm font-medium text-slate-700">
              Labeled dataset CSV
            </label>
            <textarea
              id="ml-training-csv"
              value={csvContent}
              onChange={(event) => setCsvContent(event.target.value)}
              rows={8}
              maxLength={2_000_000}
              placeholder={'job_description,required_skills'}
              className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
              required
              disabled={submitting || training.status === 'training'}
            />
            <p className="text-xs text-slate-500">
              At least 10 labeled examples and two skill labels with at least 3 examples each are required. Examples are stored locally for training.
              Review and remove personal information before submitting. Use <code>data_source=user_supplied</code> for your own reviewed labels.
              The included template is synthetic demonstration data, not a production training dataset. Progress updates here automatically.
            </p>
            <Button type="submit" variant="primary" isLoading={submitting} disabled={training.status === 'training'}>
              Submit dataset and train
            </Button>
          </form>
        </Card>

        <Card
          title="ML model test playground"
          subtitle="Try a job description and example student skills. Tests call the trained backend model; no results are fabricated."
        >
          <form onSubmit={submitAnalysis} className="space-y-4">
            <div>
              <label htmlFor="ml-test-job-description" className="mb-1 block text-sm font-medium text-slate-700">
                Job description
              </label>
              <textarea
                id="ml-test-job-description"
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                rows={4}
                minLength={30}
                maxLength={30000}
                required
                className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
              />
            </div>
            <div className="grid gap-4 md:grid-cols-[1fr_180px]">
              <div>
                <label htmlFor="ml-test-student-skills" className="mb-1 block text-sm font-medium text-slate-700">
                  Example student skills and mastery
                </label>
                <textarea
                  id="ml-test-student-skills"
                  value={studentSkills}
                  onChange={(event) => setStudentSkills(event.target.value)}
                  rows={4}
                  placeholder={'System Design Primitives,35\nCore CS Fundamentals,55'}
                  className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
                <p className="mt-1 text-xs text-slate-500">One per line: canonical skill label, mastery from 0 to 100. Leave blank for no known skills.</p>
              </div>
              <div>
                <label htmlFor="ml-test-mastery-target" className="mb-1 block text-sm font-medium text-slate-700">
                  Mastery target (%)
                </label>
                <input
                  id="ml-test-mastery-target"
                  type="number"
                  min={0}
                  max={100}
                  value={requiredMasteryPercent}
                  onChange={(event) => setRequiredMasteryPercent(Number(event.target.value))}
                  className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
                <p className="mt-1 text-xs text-slate-500">Policy input only—not predicted by ML.</p>
              </div>
            </div>
            {analysisError && (
              <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                {analysisError}
              </div>
            )}
            <Button type="submit" variant="primary" isLoading={analyzing} disabled={training.status === 'training'} leftIcon={<FlaskConical className="h-4 w-4" />}>
              Test trained model
            </Button>
          </form>

          {analysis && (
            <div className="mt-6 space-y-4 border-t border-slate-100 pt-5" aria-live="polite">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="success">Model {analysis.modelVersion}</Badge>
                <Badge variant={analysis.datasetSource === 'synthetic_demo' ? 'warning' : 'neutral'}>
                  Dataset: {analysis.datasetSource}
                </Badge>
              </div>
              {analysis.datasetSource === 'synthetic_demo' && (
                <div role="note" className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Synthetic demo data is only suitable for checking that the pipeline runs, not for judging real-world accuracy.
                </div>
              )}
              {analysis.message && (
                <p role="status" className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{analysis.message}</p>
              )}
              {analysis.skillGaps.length > 0 && (
                <div className="space-y-3">
                  {analysis.skillGaps.map((skill) => (
                    <div key={skill.skillName} className="rounded-lg border border-slate-200 p-3">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-sm text-slate-900">{skill.skillName}</strong>
                        <span className="text-xs text-slate-600">
                          Confidence {(skill.confidence * 100).toFixed(1)}% · {skill.gapPercent}% mastery gap
                        </span>
                      </div>
                      <ProgressBar value={skill.confidence * 100} color="brand" />
                    </div>
                  ))}
                </div>
              )}
              {analysis.recommendedTests.length > 0 && (
                <div className="rounded-lg border border-slate-200 p-4">
                  <h4 className="text-sm font-semibold text-slate-900">Available practice coverage</h4>
                  <ul className="mt-2 space-y-2">
                    {analysis.recommendedTests.map((test) => (
                      <li key={test.topic} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span>{test.topic}</span>
                        <span className={test.available ? 'text-emerald-700' : 'text-slate-500'}>
                          {test.available
                            ? <><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />{test.questionCount} questions available</>
                            : 'No questions configured'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Card>
        </>
      )}
    </div>
  );
};
