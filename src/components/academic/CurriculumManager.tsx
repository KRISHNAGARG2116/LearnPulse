import React, { useEffect, useState } from 'react';
import {
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
  getChapters,
  createChapter,
  updateChapter,
  deleteChapter,
} from '../../api/lmsApi';
import {
  SubjectDTO,
  CreateSubjectRequest,
  ChapterDTO,
  CreateChapterRequest,
} from '../../types/lms';
import {
  BookOpen,
  Layers,
  Plus,
  Edit2,
  Trash2,
  Search,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
  ChevronRight,
} from 'lucide-react';

interface CurriculumManagerProps {
  allowSubjectCreation?: boolean;
}

export const CurriculumManager: React.FC<CurriculumManagerProps> = ({
  allowSubjectCreation = true,
}) => {
  // State for Subjects
  const [subjects, setSubjects] = useState<SubjectDTO[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<SubjectDTO | null>(null);
  const [subjectSearch, setSubjectSearch] = useState<string>('');
  const [loadingSubjects, setLoadingSubjects] = useState<boolean>(true);

  // State for Chapters
  const [chapters, setChapters] = useState<ChapterDTO[]>([]);
  const [loadingChapters, setLoadingChapters] = useState<boolean>(false);

  // Modals state
  const [showSubjectModal, setShowSubjectModal] = useState<boolean>(false);
  const [editingSubject, setEditingSubject] = useState<SubjectDTO | null>(null);
  const [subjectForm, setSubjectForm] = useState<CreateSubjectRequest>({
    name: '',
    code: '',
    description: '',
  });

  const [showChapterModal, setShowChapterModal] = useState<boolean>(false);
  const [editingChapter, setEditingChapter] = useState<ChapterDTO | null>(null);
  const [chapterForm, setChapterForm] = useState<CreateChapterRequest>({
    title: '',
    chapterNumber: 1,
    description: '',
  });

  // Action status
  const [actionLoading, setActionLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Fetch subjects
  const fetchSubjects = async () => {
    try {
      setLoadingSubjects(true);
      const data = await getSubjects();
      setSubjects(data);
      if (data.length > 0 && !selectedSubject) {
        setSelectedSubject(data[0]);
      } else if (selectedSubject) {
        // Refresh selected subject reference
        const current = data.find((s) => s.id === selectedSubject.id);
        setSelectedSubject(current || data[0] || null);
      }
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Failed to load subjects.');
    } finally {
      setLoadingSubjects(false);
    }
  };

  // Fetch chapters for selected subject
  const fetchChapters = async (subjectId: string) => {
    try {
      setLoadingChapters(true);
      const data = await getChapters(subjectId);
      // Sort chapters by chapterNumber ascending
      const sorted = [...data].sort((a, b) => a.chapterNumber - b.chapterNumber);
      setChapters(sorted);
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Failed to load chapters.');
      setChapters([]);
    } finally {
      setLoadingChapters(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, []);

  useEffect(() => {
    if (selectedSubject) {
      fetchChapters(selectedSubject.id);
    } else {
      setChapters([]);
    }
  }, [selectedSubject]);

  const clearNotifications = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  // --- Subject Actions ---
  const handleOpenCreateSubject = () => {
    clearNotifications();
    setEditingSubject(null);
    setSubjectForm({ name: '', code: '', description: '' });
    setShowSubjectModal(true);
  };

  const handleOpenEditSubject = (subject: SubjectDTO, e: React.MouseEvent) => {
    e.stopPropagation();
    clearNotifications();
    setEditingSubject(subject);
    setSubjectForm({
      name: subject.name,
      code: subject.code,
      description: subject.description || '',
    });
    setShowSubjectModal(true);
  };

  const handleSaveSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNotifications();
    if (!subjectForm.name.trim() || !subjectForm.code.trim()) {
      setErrorMessage('Subject name and code are required.');
      return;
    }

    try {
      setActionLoading(true);
      const payload: CreateSubjectRequest = {
        name: subjectForm.name.trim(),
        code: subjectForm.code.trim().toUpperCase(),
        description: subjectForm.description?.trim() || undefined,
      };

      if (editingSubject) {
        const updated = await updateSubject(editingSubject.id, payload);
        setSuccessMessage(`Subject "${updated.name}" updated successfully.`);
        setSelectedSubject(updated);
      } else {
        const created = await createSubject(payload);
        setSuccessMessage(`Subject "${created.name}" created successfully.`);
        setSelectedSubject(created);
      }
      setShowSubjectModal(false);
      await fetchSubjects();
    } catch (err: any) {
      setErrorMessage(
        err?.response?.data?.message ||
          (editingSubject ? 'Failed to update subject.' : 'Failed to create subject.')
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteSubject = async (subject: SubjectDTO, e: React.MouseEvent) => {
    e.stopPropagation();
    clearNotifications();
    if (
      !window.confirm(
        `Are you sure you want to delete subject "${subject.name}" (${subject.code})? All associated chapters and notes will also be deleted.`
      )
    ) {
      return;
    }

    try {
      setActionLoading(true);
      await deleteSubject(subject.id);
      setSuccessMessage(`Subject "${subject.name}" deleted successfully.`);
      if (selectedSubject?.id === subject.id) {
        setSelectedSubject(null);
      }
      await fetchSubjects();
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Failed to delete subject.');
    } finally {
      setActionLoading(false);
    }
  };

  // --- Chapter Actions ---
  const handleOpenCreateChapter = () => {
    if (!selectedSubject) return;
    clearNotifications();
    setEditingChapter(null);
    const nextNum = chapters.length > 0 ? Math.max(...chapters.map((c) => c.chapterNumber)) + 1 : 1;
    setChapterForm({
      title: '',
      chapterNumber: nextNum,
      description: '',
    });
    setShowChapterModal(true);
  };

  const handleOpenEditChapter = (chapter: ChapterDTO) => {
    clearNotifications();
    setEditingChapter(chapter);
    setChapterForm({
      title: chapter.title,
      chapterNumber: chapter.chapterNumber,
      description: chapter.description || '',
    });
    setShowChapterModal(true);
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubject) return;
    clearNotifications();

    if (!chapterForm.title.trim() || chapterForm.chapterNumber < 1) {
      setErrorMessage('Valid chapter title and positive chapter number are required.');
      return;
    }

    try {
      setActionLoading(true);
      const payload: CreateChapterRequest = {
        title: chapterForm.title.trim(),
        chapterNumber: Number(chapterForm.chapterNumber),
        description: chapterForm.description?.trim() || undefined,
      };

      if (editingChapter) {
        await updateChapter(editingChapter.id, payload);
        setSuccessMessage(`Chapter ${payload.chapterNumber} updated successfully.`);
      } else {
        await createChapter(selectedSubject.id, payload);
        setSuccessMessage(`Chapter ${payload.chapterNumber} created successfully.`);
      }
      setShowChapterModal(false);
      await fetchChapters(selectedSubject.id);
    } catch (err: any) {
      setErrorMessage(
        err?.response?.data?.message ||
          (editingChapter ? 'Failed to update chapter.' : 'Failed to create chapter.')
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteChapter = async (chapter: ChapterDTO) => {
    if (!selectedSubject) return;
    clearNotifications();
    if (
      !window.confirm(
        `Are you sure you want to delete Chapter ${chapter.chapterNumber}: "${chapter.title}"?`
      )
    ) {
      return;
    }

    try {
      setActionLoading(true);
      await deleteChapter(chapter.id);
      setSuccessMessage(`Chapter ${chapter.chapterNumber} deleted successfully.`);
      await fetchChapters(selectedSubject.id);
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Failed to delete chapter.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredSubjects = subjects.filter(
    (s) =>
      s.name.toLowerCase().includes(subjectSearch.toLowerCase()) ||
      s.code.toLowerCase().includes(subjectSearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header & Notifications */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            <span>Academic Curriculum Management</span>
          </h2>
          <p className="text-sm text-slate-400">
            Create, update, and organize subjects and their chapter progression hierarchy.
          </p>
        </div>
        {allowSubjectCreation && (
          <button
            onClick={handleOpenCreateSubject}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Subject</span>
          </button>
        )}
      </div>

      {/* Status Messages */}
      {errorMessage && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center justify-between text-rose-400 text-sm">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage(null)} className="text-rose-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between text-emerald-400 text-sm">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Grid: Subjects on Left, Chapters on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Subjects */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <span className="text-sm font-bold text-slate-200 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              Subjects ({subjects.length})
            </span>
            <div className="relative w-40">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search..."
                value={subjectSearch}
                onChange={(e) => setSubjectSearch(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2 py-1 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {loadingSubjects ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
              <span className="text-xs">Loading subjects...</span>
            </div>
          ) : filteredSubjects.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-xs">
              No subjects found matching your search.
            </div>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {filteredSubjects.map((sub) => {
                const isSelected = selectedSubject?.id === sub.id;
                return (
                  <div
                    key={sub.id}
                    onClick={() => setSelectedSubject(sub)}
                    className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between group ${
                      isSelected
                        ? 'bg-indigo-600/10 border-indigo-500/50 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-indigo-300 border border-slate-700">
                          {sub.code}
                        </span>
                        <h4 className="font-semibold text-sm truncate text-white">
                          {sub.name}
                        </h4>
                      </div>
                      {sub.description && (
                        <p className="text-xs text-slate-400 mt-1 line-clamp-1">
                          {sub.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 opacity-90">
                      <button
                        title="Edit Subject"
                        onClick={(e) => handleOpenEditSubject(sub, e)}
                        className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        title="Delete Subject"
                        onClick={(e) => handleDeleteSubject(sub, e)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <ChevronRight
                        className={`w-4 h-4 ml-1 transition-transform ${
                          isSelected ? 'text-indigo-400 translate-x-1' : 'text-slate-600'
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Chapters for Selected Subject */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          {selectedSubject ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                      {selectedSubject.code}
                    </span>
                    <h3 className="font-bold text-lg text-white">
                      {selectedSubject.name}
                    </h3>
                  </div>
                  {selectedSubject.description && (
                    <p className="text-xs text-slate-400 mt-1">
                      {selectedSubject.description}
                    </p>
                  )}
                </div>

                <button
                  onClick={handleOpenCreateChapter}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all self-start sm:self-auto"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Chapter</span>
                </button>
              </div>

              {/* Chapters List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-1">
                  <span>CHAPTER CURRICULUM ({chapters.length} CHAPTERS)</span>
                  <span>STATUS: SEQUENTIAL PROGRESSION</span>
                </div>

                {loadingChapters ? (
                  <div className="flex flex-col items-center justify-center py-16 text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-500 mb-2" />
                    <span className="text-xs">Loading chapters...</span>
                  </div>
                ) : chapters.length === 0 ? (
                  <div className="text-center py-16 border border-dashed border-slate-800 rounded-2xl p-8 bg-slate-950/40">
                    <Layers className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                    <h4 className="text-slate-300 font-semibold text-sm">No chapters added yet</h4>
                    <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
                      Click the "Add Chapter" button above to create Chapter 1 for {selectedSubject.name}.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                    {chapters.map((ch) => (
                      <div
                        key={ch.id}
                        className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80 hover:border-slate-700/80 transition-all flex items-start justify-between gap-4"
                      >
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                            #{ch.chapterNumber}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-semibold text-white">
                              {ch.title}
                            </h4>
                            {ch.description && (
                              <p className="text-xs text-slate-400 mt-1 whitespace-pre-wrap">
                                {ch.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            title="Edit Chapter"
                            onClick={() => handleOpenEditChapter(ch)}
                            className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            title="Delete Chapter"
                            onClick={() => handleDeleteChapter(ch)}
                            className="p-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="text-center py-20 text-slate-500">
              <BookOpen className="w-12 h-12 text-slate-700 mx-auto mb-3" />
              <p className="text-sm">Select a subject on the left to view and manage its chapters.</p>
            </div>
          )}
        </div>
      </div>

      {/* --- Subject Modal (Create / Edit) --- */}
      {showSubjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              onClick={() => setShowSubjectModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-400" />
              <span>{editingSubject ? 'Edit Subject' : 'Create New Subject'}</span>
            </h3>

            <form onSubmit={handleSaveSubject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Subject Code * (e.g. CS101, MATH201)
                </label>
                <input
                  type="text"
                  required
                  value={subjectForm.code}
                  onChange={(e) =>
                    setSubjectForm({ ...subjectForm, code: e.target.value.toUpperCase() })
                  }
                  placeholder="CS101"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Subject Name *
                </label>
                <input
                  type="text"
                  required
                  value={subjectForm.name}
                  onChange={(e) =>
                    setSubjectForm({ ...subjectForm, name: e.target.value })
                  }
                  placeholder="Data Structures & Algorithms"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={subjectForm.description}
                  onChange={(e) =>
                    setSubjectForm({ ...subjectForm, description: e.target.value })
                  }
                  placeholder="Overview of algorithms, algorithmic complexity and data structures..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSubjectModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors flex items-center gap-2 shadow-lg shadow-indigo-600/30 disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{editingSubject ? 'Update Subject' : 'Create Subject'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- Chapter Modal (Create / Edit) --- */}
      {showChapterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button
              onClick={() => setShowChapterModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Layers className="w-5 h-5 text-indigo-400" />
              <span>{editingChapter ? 'Edit Chapter' : 'Add New Chapter'}</span>
            </h3>

            <p className="text-xs text-indigo-300 mb-4 bg-indigo-950/40 border border-indigo-900/60 p-2.5 rounded-xl">
              Subject: <span className="font-bold">{selectedSubject?.name}</span> ({selectedSubject?.code})
            </p>

            <form onSubmit={handleSaveChapter} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Chapter Number * (Sequence order)
                </label>
                <div className="relative">
                  <span className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold">#</span>
                  <input
                    type="number"
                    min={1}
                    required
                    value={chapterForm.chapterNumber}
                    onChange={(e) =>
                      setChapterForm({ ...chapterForm, chapterNumber: parseInt(e.target.value) || 1 })
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Chapter Title *
                </label>
                <input
                  type="text"
                  required
                  value={chapterForm.title}
                  onChange={(e) =>
                    setChapterForm({ ...chapterForm, title: e.target.value })
                  }
                  placeholder="Arrays and Linked Lists"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Description / Learning Objectives
                </label>
                <textarea
                  rows={3}
                  value={chapterForm.description}
                  onChange={(e) =>
                    setChapterForm({ ...chapterForm, description: e.target.value })
                  }
                  placeholder="Covers contiguous memory allocation, pointer structures and amortized analysis..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowChapterModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors flex items-center gap-2 shadow-lg shadow-indigo-600/30 disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>{editingChapter ? 'Update Chapter' : 'Save Chapter'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
