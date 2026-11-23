import React from 'react';
import { CurriculumManager } from '../../components/academic/CurriculumManager';
import { Sparkles } from 'lucide-react';

export const AdminCurriculumPage: React.FC = () => {
  return (
    <div className="space-y-8">
      {/* Banner */}
      <div className="glass-panel rounded-2xl p-6 md:p-8 border border-indigo-500/20 relative overflow-hidden bg-slate-900/60">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Academic Curriculum Administration</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Academic Subjects & Chapter Structure
          </h1>
          <p className="text-slate-400 text-sm mt-1 max-w-2xl">
            Manage institutional subjects, course codes, and chapter progression prerequisites across the platform.
          </p>
        </div>
      </div>

      {/* Curriculum Manager Component */}
      <CurriculumManager allowSubjectCreation={true} />
    </div>
  );
};
