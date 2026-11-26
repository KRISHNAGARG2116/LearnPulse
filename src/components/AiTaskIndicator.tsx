import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAiTask } from '../context/AiTaskContext';
import { CheckCircle2, AlertTriangle, ArrowRight, X, Loader2 } from 'lucide-react';

export const AiTaskIndicator: React.FC = () => {
  const { activeTask, isNotificationVisible, dismissNotification } = useAiTask();
  const navigate = useNavigate();
  const location = useLocation();
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  useEffect(() => {
    if (!activeTask || activeTask.status !== 'running') {
      return;
    }

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - activeTask.startTime) / 1000);
      setElapsedSeconds(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTask]);

  if (!activeTask || !isNotificationVisible) {
    return null;
  }

  const isCurrentPage = location.pathname === activeTask.targetUrl;

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full transition-all duration-300 animate-in slide-in-from-bottom-5">
      <div className="relative overflow-hidden rounded-2xl border p-4 shadow-2xl backdrop-blur-xl bg-slate-900/95 border-slate-800 text-slate-100">
        {/* Glow effect */}
        <div
          className={`absolute -top-12 -right-12 w-28 h-28 rounded-full blur-2xl opacity-40 ${
            activeTask.status === 'running'
              ? 'bg-purple-500 animate-pulse'
              : activeTask.status === 'completed'
              ? 'bg-emerald-500'
              : 'bg-rose-500'
          }`}
        />

        <div className="relative z-10 space-y-3">
          {/* Header Row */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {activeTask.status === 'running' && (
                <div className="w-8 h-8 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                  <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                </div>
              )}
              {activeTask.status === 'completed' && (
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
              )}
              {activeTask.status === 'failed' && (
                <div className="w-8 h-8 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                </div>
              )}

              <div>
                <h4 className="text-xs font-bold text-white tracking-wide">
                  {activeTask.status === 'running' && 'AI Task in Progress'}
                  {activeTask.status === 'completed' && 'AI Task Completed!'}
                  {activeTask.status === 'failed' && 'AI Generation Failed'}
                </h4>
                <p className="text-[11px] text-slate-400 line-clamp-1">{activeTask.title}</p>
              </div>
            </div>

            <button
              onClick={dismissNotification}
              className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Status Details */}
          {activeTask.status === 'running' && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-ping" />
                  Generating via local Ollama...
                </span>
                <span className="font-mono text-purple-300 font-semibold">{elapsedSeconds}s</span>
              </div>
              <p className="text-[10px] text-slate-400 bg-slate-950/60 rounded-lg p-2 border border-slate-800/80">
                💡 <span className="text-slate-300 font-medium">Non-blocking background AI:</span> You can freely browse other courses, dashboards, and materials while this runs.
              </p>
            </div>
          )}

          {activeTask.status === 'completed' && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] text-emerald-300">
                Result is ready and saved. Return to the view to review.
              </p>
              {!isCurrentPage && (
                <button
                  onClick={() => {
                    navigate(activeTask.targetUrl);
                    dismissNotification();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors shadow-lg shadow-emerald-500/20"
                >
                  <span>Open Result Screen</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {activeTask.status === 'failed' && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] text-rose-300 leading-tight">
                {activeTask.error || 'The model was unable to complete this generation.'}
              </p>
              <button
                onClick={dismissNotification}
                className="w-full px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
