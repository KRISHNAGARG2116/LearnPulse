import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getSubjectById, getChapters, getQuizzes, getCourseProgression } from '../../api/lmsApi';
import { SubjectDTO, ChapterDTO, StudentQuizDTO, CourseProgressionDTO } from '../../types/lms';
import {
  BookOpen,
  FileText,
  HelpCircle,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Layers,
  Lock,
  CheckCircle2,
  Award,
  PlayCircle,
  RotateCcw,
} from 'lucide-react';

export const StudentChapterListPage: React.FC = () => {
  const { subjectId } = useParams<{ subjectId: string }>();
  const [subject, setSubject] = useState<SubjectDTO | null>(null);
  const [chapters, setChapters] = useState<ChapterDTO[]>([]);
  const [quizzes, setQuizzes] = useState<StudentQuizDTO[]>([]);
  const [progression, setProgression] = useState<CourseProgressionDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSubjectData = async () => {
    if (!subjectId) return;
    setLoading(true);
    setError(null);
    try {
      const [subData, chapData, quizData, progData] = await Promise.all([
        getSubjectById(subjectId).catch(() => null),
        getChapters(subjectId).catch(() => []),
        getQuizzes(subjectId).catch(() => []),
        getCourseProgression(subjectId).catch((err: any) => {
          if (err.response?.status === 403) {
            setError(err.response?.data?.message || 'Access Denied: You are not actively enrolled in this course.');
          }
          return null;
        }),
      ]);
      setSubject(subData);
      setChapters(chapData);
      setQuizzes(quizData);
      setProgression(progData);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load chapter list.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjectData();
  }, [subjectId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Loader2 className="w-10 h-10 text-indigo-400 animate-spin" />
        <p className="text-slate-400 text-sm font-medium">Loading chapter syllabus & progression...</p>
      </div>
    );
  }

  // Calculate course completion percentage
  const totalChaptersCount = progression?.totalChapters ?? chapters.length;
  const completedChaptersCount = progression?.completedChapters ?? 0;
  const progressPercent = totalChaptersCount > 0
    ? Math.round((completedChaptersCount / totalChaptersCount) * 100)
    : 0;

  return (
    <div className="space-y-8">
      {/* Back Navigation Button */}
      <Link
        to="/student/subjects"
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Subject Catalog</span>
      </Link>

      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 md:p-8 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-mono font-bold">
              {subject?.code || progression?.courseCode || 'SUBJECT'}
            </span>
            {progression?.isCourseCompleted ? (
              <span className="px-3 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5" />
                <span>Course Completed</span>
              </span>
            ) : (
              <span className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 text-xs font-semibold flex items-center gap-1.5">
                <PlayCircle className="w-3.5 h-3.5 text-indigo-400" />
                <span>Chapter {progression?.currentUnlockedChapterNumber || 1} Active</span>
              </span>
            )}
          </div>
        </div>

        <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
          {subject?.name || progression?.courseName || 'Academic Subject'}
        </h1>

        {subject?.description && (
          <p className="text-slate-400 text-sm max-w-2xl">{subject.description}</p>
        )}

        {/* Progress Bar & Mastery Stats */}
        {progression && (
          <div className="pt-2 space-y-2 border-t border-slate-800/60 mt-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium">Course Progression</span>
              <span className="text-white font-bold">
                {completedChaptersCount} of {totalChaptersCount} Chapters Completed ({progressPercent}%)
              </span>
            </div>
            <div className="w-full bg-slate-800/80 rounded-full h-2.5 overflow-hidden border border-slate-700/50">
              <div
                className="bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500 h-2.5 rounded-full transition-all duration-700 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-3 text-rose-400 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Chapters List */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <span>Course Chapters ({chapters.length})</span>
          </h2>
          <span className="text-xs text-slate-500">
            Authoritative sequential unlock (score &ge; 80% to advance)
          </span>
        </div>

        {chapters.length === 0 ? (
          <div className="p-8 text-center border border-dashed border-slate-800 rounded-xl space-y-2">
            <BookOpen className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-slate-400 text-sm font-medium">No chapters available for this subject.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {chapters.map((chap, index) => {
              // Find backend progression data for this chapter
              const chapterProg = progression?.chapters?.find(
                (cp) => cp.chapterId === chap.id || cp.chapterNumber === chap.chapterNumber
              );

              // Backend is the single authoritative source of truth for progression
              const isUnlocked = progression ? Boolean(chapterProg?.isUnlocked) : index === 0;
              const isCompleted = Boolean(chapterProg?.isCompleted);
              const isQuizPassed = Boolean(chapterProg?.isQuizPassed);
              const highestScore = chapterProg?.highestScorePercentage;

              // Find quiz for this chapter if any
              const chapterQuiz = quizzes.find((q) => q.chapterId === chap.id) ||
                (chapterProg?.quizId ? { id: chapterProg.quizId, title: chapterProg.quizTitle || 'Chapter Quiz' } as StudentQuizDTO : null);

              // Determine border and card style based on progression
              let cardStyle = 'border-slate-800 bg-slate-900/60 hover:border-slate-700';
              if (isCompleted) {
                cardStyle = 'border-emerald-500/30 bg-emerald-950/10 hover:border-emerald-500/50';
              } else if (isUnlocked) {
                cardStyle = 'border-indigo-500/40 bg-slate-900/90 shadow-lg shadow-indigo-500/5 hover:border-indigo-500/60';
              } else {
                cardStyle = 'border-slate-800/60 bg-slate-950/40 opacity-75';
              }

              return (
                <div
                  key={chap.id}
                  className={`p-5 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${cardStyle}`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center text-sm font-bold shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                          : isUnlocked
                          ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400'
                          : 'bg-slate-800/60 border-slate-700 text-slate-500'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      ) : isUnlocked ? (
                        <span>Ch.{chap.chapterNumber}</span>
                      ) : (
                        <Lock className="w-4 h-4 text-slate-500" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-white">{chap.title}</h3>

                        {/* Status Badges */}
                        {isCompleted ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Completed
                          </span>
                        ) : isUnlocked ? (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 inline-flex items-center gap-1">
                            <PlayCircle className="w-3 h-3" />
                            Active Chapter
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700 inline-flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            Locked
                          </span>
                        )}

                        {highestScore != null && highestScore > 0 && (
                          <span className="text-[11px] text-slate-400 font-medium">
                            Best Score: <strong className={isQuizPassed ? 'text-emerald-400' : 'text-amber-400'}>{highestScore.toFixed(0)}%</strong>
                          </span>
                        )}
                      </div>

                      {chap.description && (
                        <p className="text-xs text-slate-400 mt-1">{chap.description}</p>
                      )}

                      {!isUnlocked && (
                        <p className="text-[11px] text-amber-400/90 mt-1.5 flex items-center gap-1 font-medium">
                          <Lock className="w-3 h-3 shrink-0" />
                          Prerequisite: Pass Chapter {chap.chapterNumber - 1} quiz (score &ge; 80%) to unlock.
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-3 shrink-0">
                    {/* Study Materials Link */}
                    {isUnlocked ? (
                      <Link
                        to={`/student/chapters/${chap.id}/materials`}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold border border-slate-700 inline-flex items-center gap-2 transition-all shadow-sm"
                      >
                        <FileText className="w-4 h-4 text-indigo-400" />
                        <span>Study Materials</span>
                      </Link>
                    ) : (
                      <button
                        disabled
                        title="Chapter is locked. Pass previous chapter quiz to unlock."
                        className="px-4 py-2 rounded-xl bg-slate-900/60 text-slate-600 text-xs font-semibold border border-slate-800/80 inline-flex items-center gap-2 cursor-not-allowed select-none"
                      >
                        <Lock className="w-3.5 h-3.5 text-slate-600" />
                        <span>Materials Locked</span>
                      </button>
                    )}

                    {/* Quiz Action */}
                    {chapterQuiz && (
                      isUnlocked ? (
                        isCompleted ? (
                          <Link
                            to={`/student/quiz/${chapterQuiz.id}`}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 inline-flex items-center gap-2 transition-all shadow-sm"
                            title="Quiz passed. Click to review or retake quiz."
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Retake Quiz</span>
                          </Link>
                        ) : (
                          <Link
                            to={`/student/quiz/${chapterQuiz.id}`}
                            className="glow-button px-4 py-2 rounded-xl text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-indigo-500/20"
                          >
                            <HelpCircle className="w-4 h-4" />
                            <span>Take Quiz</span>
                          </Link>
                        )
                      ) : (
                        <button
                          disabled
                          title="Quiz is locked until prerequisite chapters are completed."
                          className="px-4 py-2 rounded-xl bg-slate-900/60 text-slate-600 text-xs font-semibold border border-slate-800/80 inline-flex items-center gap-2 cursor-not-allowed select-none"
                        >
                          <Lock className="w-3.5 h-3.5 text-slate-600" />
                          <span>Quiz Locked</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Final Course Quiz Section */}
        {progression?.finalQuizId && (
          <div
            className={`p-6 rounded-2xl border transition-all mt-6 ${
              progression.isFinalQuizPassed
                ? 'border-emerald-500/30 bg-emerald-950/10'
                : progression.isFinalQuizUnlocked
                ? 'border-purple-500/40 bg-purple-950/20 shadow-lg shadow-purple-500/10'
                : 'border-slate-800/70 bg-slate-950/40 opacity-75'
            }`}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${
                    progression.isFinalQuizPassed
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400'
                      : progression.isFinalQuizUnlocked
                      ? 'bg-purple-500/20 border-purple-500/40 text-purple-400'
                      : 'bg-slate-800/60 border-slate-700 text-slate-500'
                  }`}
                >
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-white">
                      {progression.finalQuizTitle || 'Comprehensive Final Course Exam'}
                    </h3>
                    {progression.isFinalQuizPassed ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Final Exam Passed
                      </span>
                    ) : progression.isFinalQuizUnlocked ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 inline-flex items-center gap-1">
                        <Award className="w-3 h-3" />
                        Final Exam Ready
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-400 border border-slate-700 inline-flex items-center gap-1">
                        <Lock className="w-3 h-3" />
                        Final Exam Locked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {progression.isFinalQuizUnlocked
                      ? 'All chapter prerequisites completed. You are eligible to take the final course certification exam.'
                      : `Final exam unlocks automatically when all ${totalChaptersCount} chapter quizzes are successfully passed (score ≥ 80%).`}
                  </p>
                </div>
              </div>

              <div className="shrink-0">
                {progression.isFinalQuizUnlocked ? (
                  <Link
                    to={`/student/quiz/${progression.finalQuizId}`}
                    className="glow-button px-5 py-2.5 rounded-xl text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-purple-500/25"
                  >
                    <Award className="w-4 h-4" />
                    <span>{progression.isFinalQuizPassed ? 'Retake Final Exam' : 'Take Final Exam'}</span>
                  </Link>
                ) : (
                  <button
                    disabled
                    title="Complete all chapters to unlock the final exam."
                    className="px-5 py-2.5 rounded-xl bg-slate-900/60 text-slate-600 text-xs font-semibold border border-slate-800/80 inline-flex items-center gap-2 cursor-not-allowed select-none"
                  >
                    <Lock className="w-4 h-4 text-slate-600" />
                    <span>Exam Locked</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
