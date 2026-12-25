import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ErrorState } from '../../components/common/ErrorState';
import { profileService } from '../../services/profileService';
import { driveService } from '../../services/driveService';
import { studyPlanService } from '../../services/studyPlanService';
import { StudentProfile, PlacementDrive, StudyTask } from '../../types';
import { Target, Award, CheckSquare, Briefcase, Video, ArrowRight, Play, CheckCircle2 } from 'lucide-react';
import { ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

export const StudentDashboard: React.FC = () => {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [drives, setDrives] = useState<PlacementDrive[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(false);
    try {
      const [profData, driveData, taskData] = await Promise.all([
        profileService.getProfile(),
        driveService.getDrives(),
        studyPlanService.getStudyTasks(),
      ]);
      setProfile(profData);
      setDrives(driveData);
      setTasks(taskData);
    } catch (err) {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleTask = async (id: string, current: boolean) => {
    const updated = await studyPlanService.toggleTaskCompletion(id, !current);
    setTasks(updated);
  };

  if (loading) return <LoadingSkeleton type="dashboard" />;
  if (error || !profile) return <ErrorState onRetry={fetchData} />;

  const radarData = profile.skills.map((s) => ({
    subject: s.name,
    A: s.masteryPercent,
    fullMark: 100,
  }));

  const activeDrives = drives.filter((d) => d.status === 'published');
  const completedTasksCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="space-y-6">
      {/* Welcome Hero Bar */}
      <div className="bg-gradient-to-r from-brand-700 via-brand-800 to-slate-900 rounded-2xl p-6 md:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-brand-200 text-xs font-medium mb-3 backdrop-blur-xs">
            <Target className="w-3.5 h-3.5" /> BATCH 2026 PLACEMENT SEASON
          </div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
            Welcome back, {profile.branch} Student!
          </h2>
          <p className="text-xs md:text-sm text-slate-300 mt-1 max-w-xl">
            Your readiness index is currently at <strong className="text-emerald-400">{profile.overallReadinessScore}%</strong>. You have 2 upcoming drive deadlines this week.
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <Link to="/student/assessments/diagnostic">
            <Button variant="primary" leftIcon={<Play className="w-4 h-4" />}>
              Start Diagnostic Test
            </Button>
          </Link>
          <Link to="/student/interviews/setup">
            <Button variant="outline" className="bg-white/10 text-white border-white/20 hover:bg-white/20" leftIcon={<Video className="w-4 h-4" />}>
              AI Mock Interview
            </Button>
          </Link>
        </div>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:border-brand-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Overall Readiness</span>
            <Award className="w-5 h-5 text-brand-600" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{profile.overallReadinessScore}%</span>
            <ProgressBar value={profile.overallReadinessScore} color="brand" height="sm" showPercentage={false} />
          </div>
        </Card>

        <Card className="hover:border-brand-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Placement Drives</span>
            <Briefcase className="w-5 h-5 text-sky-600" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{activeDrives.length}</span>
            <p className="text-[11px] text-slate-500 mt-1">Eligible for 100% drives</p>
          </div>
        </Card>

        <Card className="hover:border-brand-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Daily Tasks Progress</span>
            <CheckSquare className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{completedTasksCount} / {tasks.length}</span>
            <ProgressBar value={(completedTasksCount / (tasks.length || 1)) * 100} color="emerald" height="sm" showPercentage={false} />
          </div>
        </Card>

        <Card className="hover:border-brand-300 transition-colors">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Verified Skills</span>
            <Target className="w-5 h-5 text-amber-600" />
          </div>
          <div className="mt-3">
            <span className="text-2xl font-bold text-slate-900">{profile.skills.length}</span>
            <p className="text-[11px] text-slate-500 mt-1">Target CGPA: {profile.cgpa}</p>
          </div>
        </Card>
      </div>

      {/* Main Grid: Radar Chart + Active Drives & Daily Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Skill Mastery Radar Chart */}
        <Card
          title="Skill Mastery Breakdown"
          subtitle="Real-time multi-dimensional topic proficiency rating"
          className="lg:col-span-1"
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#e2e8f0" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 10 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} />
                <Radar name="Mastery" dataKey="A" stroke="#0c8de9" fill="#0c8de9" fillOpacity={0.4} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex justify-between items-center text-xs">
            <span className="text-slate-500">Strongest: React & TypeScript</span>
            <Link to="/student/profile" className="text-brand-600 font-semibold hover:underline">
              View Profile & Skills
            </Link>
          </div>
        </Card>

        {/* Center/Right Column: Active Drives & Tasks */}
        <div className="lg:col-span-2 space-y-6">
          {/* Active Drives Widget */}
          <Card
            title="Active Placement Drives"
            subtitle="Top upcoming campus recruitment opportunities"
            action={
              <Link to="/student/drives" className="text-xs font-semibold text-brand-600 hover:underline flex items-center gap-1">
                View All Drives <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <div className="divide-y divide-slate-100">
              {activeDrives.slice(0, 2).map((drive) => (
                <div key={drive.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={drive.companyLogo}
                      alt={drive.companyName}
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200"
                    />
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">{drive.roleTitle}</h4>
                      <p className="text-xs text-slate-500">{drive.companyName} • <strong className="text-slate-700">{drive.ctcLpa} LPA</strong></p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={drive.isApplied ? 'success' : 'brand'}>
                      {drive.isApplied ? 'Applied' : 'Eligible'}
                    </Badge>
                    <Link to={`/student/drives/${drive.id}`}>
                      <Button size="sm" variant="outline">
                        View Details
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Daily Study Tasks Widget */}
          <Card
            title="Today's Personalized Study Tasks"
            subtitle="Targeted tasks generated based on your upcoming drive skill-gaps"
            action={
              <Link to="/student/study-plan" className="text-xs font-semibold text-brand-600 hover:underline">
                Full Plan
              </Link>
            }
          >
            <div className="space-y-2">
              {tasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => handleToggleTask(task.id, task.completed)}
                  className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                    task.completed
                      ? 'bg-slate-50 border-slate-200 text-slate-400'
                      : 'bg-white border-slate-200 hover:border-brand-300 text-slate-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button className="text-slate-400 hover:text-brand-600">
                      <CheckCircle2 className={`w-5 h-5 ${task.completed ? 'text-emerald-500' : 'text-slate-300'}`} />
                    </button>
                    <div>
                      <span className={`text-xs font-semibold ${task.completed ? 'line-through' : ''}`}>
                        {task.title}
                      </span>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                        <span>{task.category}</span>
                        <span>•</span>
                        <span>{task.estimatedMinutes} mins</span>
                      </div>
                    </div>
                  </div>
                  <Badge variant={task.priority === 'High' ? 'danger' : 'neutral'} size="sm">
                    {task.priority}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
