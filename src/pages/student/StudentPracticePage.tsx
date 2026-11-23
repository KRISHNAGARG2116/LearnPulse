import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  getQuizById,
  revealAnswer,
  getStudentEnrolledSubjects,
  getQuizzes
} from '../../api/lmsApi';
import {
  StudentQuizDTO,
  StudentQuestionDTO,
  RevealAnswerResponseDTO,
  EnrolledSubjectDTO
} from '../../types/lms';
import {
  BookOpen,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Lightbulb,
  Sparkles,
  Trophy,
  RotateCw,
  Loader2,
  AlertCircle,
  ChevronRight,
  Layers
} from 'lucide-react';

export const StudentPracticePage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const quizIdParam = searchParams.get('quizId');

  // Quiz & Curriculum Selection State
  const [enrolledSubjects, setEnrolledSubjects] = useState<EnrolledSubjectDTO[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [availableQuizzes, setAvailableQuizzes] = useState<StudentQuizDTO[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(false);

  // Active Quiz State
  const [activeQuiz, setActiveQuiz] = useState<StudentQuizDTO | null>(null);
  const [loadingQuiz, setLoadingQuiz] = useState<boolean>(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  // Practice Runner State
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, RevealAnswerResponseDTO>>({});
  const [revealing, setRevealing] = useState<boolean>(false);
  const [revealError, setRevealError] = useState<string | null>(null);
  const [isSessionComplete, setIsSessionComplete] = useState<boolean>(false);

  // Load enrolled subjects on mount
  useEffect(() => {
    const fetchSubjects = async () => {
      setLoadingCatalog(true);
      try {
        const subs = await getStudentEnrolledSubjects();
        setEnrolledSubjects(subs || []);
        if (subs && subs.length > 0 && !selectedSubjectId) {
          setSelectedSubjectId(subs[0].subjectId);
        }
      } catch (err) {
        console.warn('Failed to load enrolled subjects for practice:', err);
      } finally {
        setLoadingCatalog(false);
      }
    };
    fetchSubjects();
  }, []);

  // When subject changes, fetch its quizzes
  useEffect(() => {
    if (!selectedSubjectId) {
      setAvailableQuizzes([]);
      return;
    }
    const fetchSubjectQuizzes = async () => {
      try {
        const list = await getQuizzes(selectedSubjectId);
        setAvailableQuizzes(list || []);
      } catch (err) {
        console.warn('Failed to load quizzes for subject:', err);
      }
    };
    fetchSubjectQuizzes();
  }, [selectedSubjectId]);

  // Load quiz from URL param or selection
  useEffect(() => {
    if (!quizIdParam) {
      setActiveQuiz(null);
      return;
    }

    const loadQuiz = async () => {
      setLoadingQuiz(true);
      setQuizError(null);
      try {
        const data = await getQuizById(quizIdParam);
        setActiveQuiz(data);
        setCurrentIndex(0);
        setSelectedOption('');
        setRevealedAnswers({});
        setIsSessionComplete(false);
      } catch (err: any) {
        setQuizError(err.response?.data?.message || 'Failed to load quiz for practice.');
      } finally {
        setLoadingQuiz(false);
      }
    };

    loadQuiz();
  }, [quizIdParam]);

  // Update selected option when navigating between questions
  const currentQuestion: StudentQuestionDTO | undefined = activeQuiz?.questions?.[currentIndex];
  useEffect(() => {
    if (currentQuestion && revealedAnswers[currentQuestion.id]) {
      setSelectedOption(revealedAnswers[currentQuestion.id].selectedOption);
    } else {
      setSelectedOption('');
    }
    setRevealError(null);
  }, [currentIndex, currentQuestion, revealedAnswers]);

  const handleSelectOption = (letter: string) => {
    if (currentQuestion && revealedAnswers[currentQuestion.id]) {
      return; // Already revealed, immutable
    }
    setSelectedOption(letter);
    setRevealError(null);
  };

  const handleRevealAnswer = async () => {
    if (!activeQuiz || !currentQuestion || !selectedOption || revealing) return;

    setRevealing(true);
    setRevealError(null);

    try {
      const res = await revealAnswer(activeQuiz.id, currentQuestion.id, selectedOption);
      setRevealedAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: res,
      }));
    } catch (err: any) {
      setRevealError(
        err.response?.data?.message ||
        'Failed to reveal the answer. Please ensure you selected an option.'
      );
    } finally {
      setRevealing(false);
    }
  };

  const handleNext = () => {
    if (!activeQuiz?.questions) return;
    if (currentIndex < activeQuiz.questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsSessionComplete(true);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const handleResetSession = () => {
    setCurrentIndex(0);
    setSelectedOption('');
    setRevealedAnswers({});
    setIsSessionComplete(false);
    setRevealError(null);
  };

  // Score calculations
  const totalQuestions = activeQuiz?.questions?.length || 0;
  const answeredCount = Object.keys(revealedAnswers).length;
  const correctCount = Object.values(revealedAnswers).filter((r) => r.isCorrect).length;
  const scorePercent = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  // View: Quiz Selection Mode (when no quiz is selected)
  if (!activeQuiz && !loadingQuiz) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="glass-panel rounded-2xl p-6 md:p-8 border border-slate-800">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Interactive Practice Arena</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Self-Paced Practice Mode
          </h1>
          <p className="text-slate-400 text-xs md:text-sm mt-1 max-w-2xl">
            Test your knowledge with immediate single-question answer reveals. Select your option, reveal the server-verified solution, and read detailed conceptual explanations without time pressure.
          </p>
        </div>

        {quizError && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-3 text-rose-400 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{quizError}</span>
          </div>
        )}

        {/* Subject & Quiz Picker */}
        <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-6">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-400" />
            <span>Select a Course & Quiz</span>
          </h2>

          {loadingCatalog ? (
            <div className="flex items-center gap-2 text-slate-400 text-xs py-4">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
              <span>Loading enrolled courses...</span>
            </div>
          ) : enrolledSubjects.length === 0 ? (
            <div className="text-center py-8 space-y-3">
              <Layers className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-300">You are not enrolled in any subjects yet.</p>
              <Link
                to="/student/subjects"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-2"
              >
                <span>Browse Subject Catalog</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">Academic Subject</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {enrolledSubjects.map((sub) => (
                    <button
                      key={sub.subjectId}
                      onClick={() => setSelectedSubjectId(sub.subjectId)}
                      className={`p-3.5 rounded-xl border text-left transition-all ${
                        selectedSubjectId === sub.subjectId
                          ? 'bg-indigo-600/20 border-indigo-500/40 text-white shadow-md shadow-indigo-500/10'
                          : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="block text-xs font-bold text-indigo-300 font-mono">{sub.subjectCode}</span>
                      <span className="block text-sm font-semibold mt-0.5">{sub.subjectName}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800/80">
                <label className="block text-xs font-semibold text-slate-300 mb-2">Available Practice Quizzes</label>
                {availableQuizzes.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 italic">No quizzes available for this subject yet.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-3">
                    {availableQuizzes.map((q) => (
                      <div
                        key={q.id}
                        className="p-4 rounded-xl bg-slate-900/40 border border-slate-800 hover:border-indigo-500/30 flex items-center justify-between transition-all"
                      >
                        <div>
                          <h4 className="text-sm font-bold text-white">{q.title}</h4>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {q.questions?.length || 0} Questions • Practice Mode Enabled
                          </p>
                        </div>
                        <button
                          onClick={() => setSearchParams({ quizId: q.id })}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-md shadow-indigo-600/20"
                        >
                          <span>Start Practice</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (loadingQuiz) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
        <p className="text-xs text-slate-400">Loading interactive practice quiz...</p>
      </div>
    );
  }

  // View: Session Completed Summary
  if (isSessionComplete) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="glass-panel rounded-2xl p-8 border border-slate-800 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center mx-auto shadow-xl shadow-indigo-500/30">
            <Trophy className="w-8 h-8" />
          </div>

          <h2 className="text-2xl font-black text-white">Practice Session Complete!</h2>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            You completed practice for <strong className="text-white">{activeQuiz?.title}</strong>.
          </p>

          <div className="grid grid-cols-4 gap-3 max-w-lg mx-auto pt-4">
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase font-bold">Total</span>
              <p className="text-xl font-black text-white">{totalQuestions}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase font-bold">Attempted</span>
              <p className="text-xl font-black text-sky-400">{answeredCount}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase font-bold">Correct</span>
              <p className="text-xl font-black text-emerald-400">{correctCount}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
              <span className="text-[10px] text-slate-500 uppercase font-bold">Accuracy</span>
              <p className="text-xl font-black text-indigo-400">{scorePercent}%</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 pt-6">
            <button
              onClick={handleResetSession}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-2 transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Practice Again</span>
            </button>
            <button
              onClick={() => setSearchParams({})}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 transition-colors shadow-lg shadow-indigo-600/30"
            >
              <span>Choose Another Quiz</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeReveal = currentQuestion ? revealedAnswers[currentQuestion.id] : null;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => setSearchParams({})}
          className="px-3 py-1.5 rounded-lg bg-slate-900 text-slate-400 hover:text-white border border-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit Practice</span>
        </button>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
          Question {currentIndex + 1} of {totalQuestions}
        </span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden border border-slate-800">
        <div
          className="bg-indigo-500 h-full transition-all duration-300 ease-out"
          style={{ width: `${((currentIndex + 1) / totalQuestions) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      {currentQuestion ? (
        <div className="glass-panel rounded-2xl p-6 md:p-8 border border-slate-800 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <h3 className="text-lg md:text-xl font-bold text-white leading-relaxed">
              {currentQuestion.questionText}
            </h3>
            <span className="shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-lg bg-slate-800 text-slate-400 border border-slate-700">
              {currentQuestion.marks || 1} mark
            </span>
          </div>

          {/* Options List */}
          <div className="space-y-3">
            {[
              { letter: 'A', text: currentQuestion.optionA },
              { letter: 'B', text: currentQuestion.optionB },
              { letter: 'C', text: currentQuestion.optionC },
              { letter: 'D', text: currentQuestion.optionD },
            ].map(({ letter, text }) => {
              if (!text) return null;

              const isSelected = selectedOption === letter;
              let optionStyle = 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-indigo-500/40';

              if (activeReveal) {
                if (letter === activeReveal.correctAnswer) {
                  optionStyle = 'bg-emerald-500/15 border-emerald-500 text-emerald-200 font-semibold';
                } else if (isSelected && !activeReveal.isCorrect) {
                  optionStyle = 'bg-rose-500/15 border-rose-500 text-rose-200';
                } else {
                  optionStyle = 'bg-slate-950/40 border-slate-900 text-slate-600 opacity-60';
                }
              } else if (isSelected) {
                optionStyle = 'bg-indigo-600/20 border-indigo-500 text-white font-semibold shadow-md shadow-indigo-500/10';
              }

              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => handleSelectOption(letter)}
                  disabled={!!activeReveal}
                  className={`w-full p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-all ${optionStyle}`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-lg bg-slate-800/80 border border-slate-700/60 text-xs font-mono font-bold flex items-center justify-center shrink-0">
                      {letter}
                    </span>
                    <span className="text-sm">{text}</span>
                  </div>

                  {activeReveal && letter === activeReveal.correctAnswer && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  )}
                  {activeReveal && isSelected && !activeReveal.isCorrect && (
                    <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Reveal Button or Error */}
          {revealError && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{revealError}</span>
            </div>
          )}

          {!activeReveal && (
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={handleRevealAnswer}
                disabled={!selectedOption || revealing}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {revealing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <HelpCircle className="w-4 h-4" />
                    <span>Reveal Answer & Explanation</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Explanation Box (Appears after answer reveal) */}
          {activeReveal && (
            <div
              className={`p-5 rounded-xl border space-y-2 transition-all ${
                activeReveal.isCorrect
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                <Lightbulb className="w-4 h-4 shrink-0" />
                <span>
                  {activeReveal.isCorrect
                    ? 'Correct! Option ' + activeReveal.correctAnswer
                    : 'Incorrect — Correct Answer is Option ' + activeReveal.correctAnswer}
                </span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed font-normal">
                {activeReveal.explanation}
              </p>
            </div>
          )}

          {/* Question Navigation Controls */}
          <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-3">
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            {/* Question Jump Dots */}
            <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto max-w-[280px] py-1">
              {activeQuiz?.questions?.map((q, idx) => {
                const rev = revealedAnswers[q.id];
                let dotClass = 'bg-slate-800 text-slate-400 border-slate-700';
                if (idx === currentIndex) {
                  dotClass = 'bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/30';
                } else if (rev) {
                  dotClass = rev.isCorrect
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-400 border-rose-500/30';
                }

                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentIndex(idx)}
                    className={`w-7 h-7 rounded-lg text-xs font-bold border flex items-center justify-center transition-all ${dotClass}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleNext}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-md shadow-indigo-600/20"
            >
              <span>{currentIndex === totalQuestions - 1 ? 'Finish Practice' : 'Next Question'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-slate-500 text-xs">
          No questions found in this quiz.
        </div>
      )}
    </div>
  );
};
