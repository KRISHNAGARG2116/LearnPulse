import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../../api/axios';
import { StudentProgressDTO } from '../../types/lms';
import {
  Award,
  CheckCircle2,
  TrendingUp,
  RotateCw,
  BookOpen,
  ArrowRight,
  Loader2,
  Target,
  Sparkles,
  BarChart3
} from 'lucide-react';

export const StudentResultsPage: React.FC = () => {
  const [progress, setProgress] = useState<StudentProgressDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchProgress = async () => {
    setLoading(true);
    try {
      const res = await apiClient.get('/student/progress');
      if (res.data?.data) {
        setProgress(res.data.data);
      }
    } catch (e) {
      console.warn('Failed to fetch student assessment results:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProgress();
  }, []);

  const totalAttempts = progress?.totalQuizzesAttempted || 0;
  const avgScore = progress?.averageScore || '0.0';
  const avgPercent = progress?.averagePercentage || '0.0';
  const totalCorrect = progress?.totalCorrectAnswers || 0;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 md:p-8 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-semibold mb-2">
            <Award className="w-3.5 h-3.5" />
            <span>Academic Performance Record</span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            My Assessment & Quiz Results
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Track your historical assessment attempts, server-verified scores, accuracy trends, and curriculum mastery.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchProgress}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-2 transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <Link
            to="/student/practice"
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 transition-colors shadow-lg shadow-indigo-600/20"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Practice Mode</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="glass-panel rounded-2xl p-12 text-center border border-slate-800 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
          <p className="text-xs text-slate-400">Loading your assessment analytics...</p>
        </div>
      ) : (
        <>
          {/* Key Metric KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Total Attempts</span>
                <Target className="w-4 h-4 text-indigo-400" />
              </div>
              <p className="text-2xl font-black text-white">{totalAttempts}</p>
              <p className="text-[11px] text-slate-500">Graded quiz submissions</p>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Average Score</span>
                <BarChart3 className="w-4 h-4 text-purple-400" />
              </div>
              <p className="text-2xl font-black text-purple-300">{avgScore}</p>
              <p className="text-[11px] text-slate-500">Points per assessment</p>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Average Accuracy</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-black text-emerald-400">{avgPercent}%</p>
              <p className="text-[11px] text-slate-500">Overall success rate</p>
            </div>

            <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-1">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span className="font-semibold uppercase tracking-wider text-[10px]">Correct Answers</span>
                <CheckCircle2 className="w-4 h-4 text-cyan-400" />
              </div>
              <p className="text-2xl font-black text-cyan-300">{totalCorrect}</p>
              <p className="text-[11px] text-slate-500">Questions solved correctly</p>
            </div>
          </div>

          {/* Action Callout */}
          <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950/20 to-slate-900">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>Ready to strengthen your course mastery?</span>
              </h3>
              <p className="text-xs text-slate-400">
                Practice chapter questions with instant single-question answer reveals and detailed explanations.
              </p>
            </div>
            <Link
              to="/student/practice"
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors shadow-lg shadow-indigo-600/25 shrink-0 self-start sm:self-auto"
            >
              <span>Launch Practice Mode</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
};
