import React, { useState, useEffect, useRef } from 'react';
import {
  generateStudyPlan,
  getStudentEnrolledSubjects,
  getSavedStudyPlans,
  saveStudyPlan,
  deleteStudyPlan
} from '../../api/lmsApi';
import { StudyPlanResponse, EnrolledSubjectDTO, StudentStudyPlanDTO } from '../../types/lms';
import { useAiTask } from '../../context/AiTaskContext';
import {
  Calendar,
  Clock,
  BookOpen,
  Sparkles,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ListTodo,
  Printer,
  Plus,
  X,
  History,
  Trash2
} from 'lucide-react';

const formatLocalDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getTomorrowLocalDate = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return formatLocalDate(d);
};

export const StudentStudyPlannerPage: React.FC = () => {
  const [enrolledSubjects, setEnrolledSubjects] = useState<EnrolledSubjectDTO[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [customSubjectInput, setCustomSubjectInput] = useState<string>('');
  const [examDate, setExamDate] = useState<string>(() => {
    // Default to 14 days in future (local date)
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return formatLocalDate(d);
  });
  const [hoursPerDay, setHoursPerDay] = useState<number>(4);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [planResult, setPlanResult] = useState<StudyPlanResponse | null>(null);

  // Global non-blocking AI task hook
  const { startTask, getTask } = useAiTask();
  const planTask = getTask('PLAN');
  const lastSyncedTaskIdRef = useRef<string | null>(null);
  const roadmapRef = useRef<HTMLDivElement | null>(null);

  // PostgreSQL Persistence State (EXT-05)
  const [savedPlans, setSavedPlans] = useState<StudentStudyPlanDTO[]>([]);
  const [loadingPlans, setLoadingPlans] = useState<boolean>(false);
  const [activeSavedPlanId, setActiveSavedPlanId] = useState<string | null>(null);

  const fetchSavedPlans = async () => {
    setLoadingPlans(true);
    try {
      const data = await getSavedStudyPlans();
      setSavedPlans(data || []);
    } catch (e) {
      console.warn('Failed to load study plans from database:', e);
    } finally {
      setLoadingPlans(false);
    }
  };

  const handleLoadSavedPlan = (plan: StudentStudyPlanDTO) => {
    try {
      const raw = JSON.parse(plan.planJson);
      const normalized: StudyPlanResponse = {
        examDate: raw.examDate || plan.examDate || examDate,
        daysRemaining: raw.daysRemaining ?? raw.totalDays ?? (raw.plan?.length || 0),
        availableHoursPerDay: raw.availableHoursPerDay ?? plan.dailyHours ?? hoursPerDay,
        plan: Array.isArray(raw.plan) ? raw.plan : [],
      };
      setPlanResult(normalized);
      setActiveSavedPlanId(plan.id);
      if (plan.examDate) setExamDate(plan.examDate);
      if (plan.dailyHours) setHoursPerDay(plan.dailyHours);
      if (plan.subjects) {
        setSelectedSubjects(plan.subjects.split(',').map((s) => s.trim()).filter(Boolean));
      }
      setError(null);
      setTimeout(() => {
        roadmapRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 50);
    } catch {
      setError('Failed to parse saved plan content.');
    }
  };

  const handleDeleteSavedPlan = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteStudyPlan(id);
      setSavedPlans((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.warn('Failed to delete study plan:', err);
    }
  };

  // Synchronize with background AI task across route navigation (once per completed task ID)
  useEffect(() => {
    if (!planTask) return;
    if (planTask.status === 'running') {
      setLoading(true);
    } else if (planTask.status === 'completed') {
      setLoading(false);
      if (planTask.result && lastSyncedTaskIdRef.current !== planTask.id) {
        lastSyncedTaskIdRef.current = planTask.id;
        setPlanResult(planTask.result);
        setActiveSavedPlanId(null);
        fetchSavedPlans();
      }
    } else if (planTask.status === 'failed') {
      setLoading(false);
      if (planTask.error && lastSyncedTaskIdRef.current !== planTask.id) {
        lastSyncedTaskIdRef.current = planTask.id;
        setError(planTask.error);
      }
    }
  }, [planTask]);

  // Fetch student enrolled subjects & saved plans on mount
  useEffect(() => {
    const fetchInitial = async () => {
      try {
        const subs = await getStudentEnrolledSubjects();
        setEnrolledSubjects(subs || []);
        if (subs && subs.length > 0) {
          setSelectedSubjects(subs.slice(0, 3).map((s) => s.subjectName));
        } else {
          setSelectedSubjects(['Data Structures', 'Operating Systems']);
        }
      } catch (e) {
        console.warn('Failed to load enrolled subjects for planner:', e);
        setSelectedSubjects(['Data Structures', 'Operating Systems']);
      }
      fetchSavedPlans();
    };
    fetchInitial();
  }, []);

  const toggleSubject = (subName: string) => {
    if (selectedSubjects.includes(subName)) {
      setSelectedSubjects((prev) => prev.filter((s) => s !== subName));
    } else {
      setSelectedSubjects((prev) => [...prev, subName]);
    }
  };

  const handleAddCustomSubject = () => {
    const trimmed = customSubjectInput.trim();
    if (trimmed && !selectedSubjects.includes(trimmed)) {
      setSelectedSubjects((prev) => [...prev, trimmed]);
      setCustomSubjectInput('');
    }
  };

  const handleRemoveSubject = (subName: string) => {
    setSelectedSubjects((prev) => prev.filter((s) => s !== subName));
  };

  const handleGeneratePlan = async () => {
    if (selectedSubjects.length === 0) {
      setError('Please select at least one subject to plan.');
      return;
    }

    // Validate exam date using local YYYY-MM-DD comparison
    const todayStr = formatLocalDate(new Date());
    if (!examDate || examDate <= todayStr) {
      setError('Target exam date must be at least tomorrow.');
      return;
    }

    setLoading(true);
    setError(null);

    const targetExamDate = examDate;
    const targetHours = hoursPerDay;
    const targetSubjects = [...selectedSubjects];

    try {
      const response = await startTask<StudyPlanResponse>(
        'PLAN',
        `Study Plan (${targetExamDate})`,
        '/student/study-plan',
        async () => {
          const generated = await generateStudyPlan({
            examDate: targetExamDate,
            subjects: targetSubjects,
            availableHoursPerDay: targetHours,
          });

          // Persist to PostgreSQL database even if user navigated away during generation
          try {
            await saveStudyPlan({
              title: `Exam Revision (${targetExamDate})`,
              examDate: targetExamDate,
              dailyHours: targetHours,
              subjects: targetSubjects.join(', '),
              planJson: JSON.stringify(generated),
            });
          } catch (saveErr) {
            console.warn('Could not persist study plan:', saveErr);
          }

          return generated;
        },
        `${targetSubjects.length} subject(s) • ${targetHours} hrs/day`
      );

      setPlanResult(response);
      fetchSavedPlans();
    } catch (err: any) {
      console.error('Study plan generation error:', err);
      setError(
        err.response?.data?.message ||
        err.message ||
        'Failed to generate study plan. Please verify the date and inputs.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-slate-900/60 border border-slate-800 p-4 rounded-2xl backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Calendar className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white">AI Personalized Study Planner</h1>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                Exam Preparation
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Generate a realistic day-by-day revision schedule bounded by your target exam date and daily hours.
            </p>
          </div>
        </div>

        {planResult && (
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700 transition self-start md:self-auto"
          >
            <Printer className="w-3.5 h-3.5 text-indigo-400" /> Print Plan
          </button>
        )}
      </div>

      {/* Configuration Form Card */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-5 space-y-5 shadow-lg">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          Configure Revision Parameters
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Target Exam Date */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" /> Target Exam Date:
            </label>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              min={getTomorrowLocalDate()}
              className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-slate-100 focus:outline-none"
            />
            <p className="text-[11px] text-slate-400">
              AI distributes topics across the available preparation window.
            </p>
          </div>

          {/* Daily Available Hours */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-400" /> Daily Study Commitment:
              </span>
              <span className="text-emerald-400 font-bold">{hoursPerDay} hours/day</span>
            </label>
            <input
              type="range"
              min={1}
              max={12}
              step={1}
              value={hoursPerDay}
              onChange={(e) => setHoursPerDay(Number(e.target.value))}
              className="w-full accent-emerald-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400">
              <span>1 hr (Light review)</span>
              <span>4 hrs (Balanced)</span>
              <span>12 hrs (Intensive sprint)</span>
            </div>
          </div>
        </div>

        {/* Subjects Selector */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-purple-400" /> Subjects to Cover:
          </label>

          {/* Enrolled Subjects Clickable Badges */}
          {enrolledSubjects.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {enrolledSubjects.map((sub) => {
                const isSelected = selectedSubjects.includes(sub.subjectName);
                return (
                  <button
                    key={sub.subjectId}
                    type="button"
                    onClick={() => toggleSubject(sub.subjectName)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-600 text-white border-emerald-500 shadow-sm'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {sub.subjectName}
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Selected Tags & Custom Add */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {selectedSubjects.map((sub) => (
              <span
                key={sub}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-slate-800 text-slate-200 border border-slate-700"
              >
                {sub}
                <button
                  onClick={() => handleRemoveSubject(sub)}
                  className="text-slate-400 hover:text-rose-400"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            <div className="flex items-center gap-1">
              <input
                type="text"
                placeholder="Add other subject..."
                value={customSubjectInput}
                onChange={(e) => setCustomSubjectInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSubject();
                  }
                }}
                className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 w-36"
              />
              <button
                type="button"
                onClick={handleAddCustomSubject}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-800/60 text-xs text-rose-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          onClick={handleGeneratePlan}
          disabled={loading || selectedSubjects.length === 0}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-emerald-500/25 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Synthesizing Optimal Schedule with Qwen AI...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Generate Daily Study Schedule
            </>
          )}
        </button>
      </div>

      {/* Generated Plan Agenda Timeline */}
      {planResult && (
        <div ref={roadmapRef} className="space-y-6 pt-2">
          {/* Summary Overview Banner */}
          <div className="bg-gradient-to-r from-slate-900 to-emerald-950/50 border border-emerald-500/30 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white">Your Personalized Study Roadmap</h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Target Exam Date: <strong className="text-emerald-400">{planResult.examDate}</strong> • Days Until Exam:{' '}
                <strong className="text-emerald-400">{planResult.daysRemaining} Days</strong> • Daily Limit:{' '}
                <strong className="text-emerald-400">{planResult.availableHoursPerDay} hrs/day</strong>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                {planResult.plan?.length || 0} Scheduled Days
              </span>
            </div>
          </div>

          {/* Daily Schedule Timeline Cards */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <ListTodo className="w-4 h-4 text-emerald-400" /> Daily Breakdown & Action Checklist
            </h4>

            {planResult.plan && planResult.plan.length > 0 ? (
              planResult.plan.map((dayItem, idx) => {
                const dayNumber = idx + 1;
                const totalDayHours = (dayItem.tasks || []).reduce(
                  (sum, t) => sum + (Number(t.hours) || 0),
                  0
                );
                const uniqueSubjects = Array.from(
                  new Set((dayItem.tasks || []).map((t) => t.subject).filter(Boolean))
                );

                return (
                  <div
                    key={dayItem.date || idx}
                    className="bg-slate-900/60 border border-slate-800 hover:border-slate-700/80 rounded-2xl p-4 sm:p-5 transition space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 font-black text-xs flex items-center justify-center border border-emerald-500/30">
                          D{dayNumber}
                        </span>
                        <div>
                          <h5 className="text-sm font-bold text-white">Day {dayNumber} Agenda</h5>
                          {dayItem.date && <p className="text-[11px] text-slate-400">{dayItem.date}</p>}
                        </div>
                      </div>

                      <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-2.5 py-1 rounded-lg self-start sm:self-auto flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {Number(totalDayHours.toFixed(1))} Hours
                      </span>
                    </div>

                    {/* Subjects Covered */}
                    {uniqueSubjects.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-400 mr-1">Subjects:</span>
                        {uniqueSubjects.map((subj, sIdx) => (
                          <span
                            key={sIdx}
                            className="px-2.5 py-0.5 rounded-md bg-indigo-950/60 border border-indigo-700/40 text-[11px] font-medium text-indigo-200"
                          >
                            {subj}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Tasks Checklist */}
                    {dayItem.tasks && dayItem.tasks.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {dayItem.tasks.map((task, kIdx) => (
                          <div
                            key={kIdx}
                            className="flex items-start justify-between gap-3 text-xs text-slate-200 bg-slate-950/50 border border-slate-800/70 rounded-xl px-3 py-2"
                          >
                            <div className="flex items-start gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              <div>
                                <span className="font-semibold text-emerald-300">{task.subject}: </span>
                                <span className="leading-relaxed text-slate-200">{task.topic}</span>
                              </div>
                            </div>
                            <span className="text-[11px] font-mono text-indigo-300 shrink-0">
                              {task.hours}h
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-500 italic">No daily items generated.</p>
            )}
          </div>
        </div>
      )}

      {/* Saved Study Plans Archive Section (EXT-05) */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Saved Study Plans Archive</h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 font-mono">
              {savedPlans.length} plans
            </span>
          </div>
        </div>

        {loadingPlans ? (
          <div className="p-4 flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
            <span>Loading saved study plans...</span>
          </div>
        ) : savedPlans.length === 0 ? (
          <p className="text-xs text-slate-500 italic py-2">
            No study plans saved yet. Generated revision plans will automatically persist here in PostgreSQL.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
            {savedPlans.map((sp) => {
              const isSelected = activeSavedPlanId === sp.id;
              return (
                <div
                  key={sp.id}
                  onClick={() => handleLoadSavedPlan(sp)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleLoadSavedPlan(sp);
                    }
                  }}
                  className={`p-4 rounded-xl bg-slate-950/80 border cursor-pointer space-y-2 transition-all group ${
                    isSelected
                      ? 'border-emerald-500 ring-1 ring-emerald-500/40'
                      : 'border-slate-800/80 hover:border-emerald-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white group-hover:text-emerald-300">
                      {sp.title || 'Revision Plan'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLoadSavedPlan(sp);
                        }}
                        className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition-colors"
                      >
                        {isSelected ? 'Opened' : 'Open Plan'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteSavedPlan(sp.id, e)}
                        className="p-1 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Delete saved plan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-emerald-400" /> Exam: {sp.examDate}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-indigo-400" /> {sp.dailyHours} hrs/day
                    </span>
                  </div>
                  {sp.subjects && (
                    <p className="text-[10px] text-slate-500 line-clamp-1">Subjects: {sp.subjects}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
