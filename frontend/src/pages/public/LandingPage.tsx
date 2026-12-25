import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, ArrowRight, CheckCircle, Target, Brain, Award, Users } from 'lucide-react';
import { Button } from '../../components/common/Button';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans selection:bg-brand-500 selection:text-white">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-sky-400 flex items-center justify-center shadow-lg shadow-brand-500/30">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">
              PlaceWise <span className="text-brand-400">AI</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login">
              <Button variant="ghost" className="text-slate-300 hover:text-white">
                Sign In
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary">Get Started Free</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-24 px-6 text-center max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/10 border border-brand-500/30 text-brand-300 text-xs font-semibold mb-8">
          <Target className="w-4 h-4 text-brand-400" /> AI-POWERED CAMPUS PLACEMENT SUITE
        </div>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight text-white mb-6">
          Master Your Placement Drives with <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 via-sky-300 to-emerald-400">Drive-Specific AI Readiness</span>
        </h1>
        <p className="text-lg sm:text-xl text-slate-400 max-w-3xl mx-auto mb-10 leading-relaxed">
          Pinpoint company-specific skill gaps, complete diagnostic assessments, practice turn-based AI mock interviews, and land top-tier software engineering offers.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/register">
            <Button size="lg" variant="primary" rightIcon={<ArrowRight className="w-5 h-5" />}>
              Start Placement Prep Free
            </Button>
          </Link>
          <Link to="/login">
            <Button size="lg" variant="outline" className="border-slate-700 text-slate-200 hover:bg-slate-800">
              Sign In
            </Button>
          </Link>
        </div>
      </section>

      {/* Feature Cards Grid */}
      <section className="py-16 px-6 max-w-7xl mx-auto border-t border-slate-800">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-8 hover:border-brand-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-brand-500/10 flex items-center justify-center text-brand-400 mb-6">
              <Brain className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-3">AI Text-Based Mock Interviews</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Engage in interactive technical, HR, and system design interviews evaluated by AI algorithms with instant score breakdowns.
            </p>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-8 hover:border-sky-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-sky-500/10 flex items-center justify-center text-sky-400 mb-6">
              <Target className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-3">Drive-Specific Skill Gap Analysis</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Compare your proficiency profile against company requirements to spot critical readiness gaps before the drive date.
            </p>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/60 rounded-2xl p-8 hover:border-emerald-500/50 transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-6">
              <Award className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-3">Diagnostic & Practice Engine</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Take timed diagnostic tests, flag questions for review, and access topic-wise score analytics.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8 px-6 text-center text-xs text-slate-500">
        <p>© 2026 PlaceWise AI Inc. All rights reserved. Polished Campus Placement Suite.</p>
      </footer>
    </div>
  );
};
