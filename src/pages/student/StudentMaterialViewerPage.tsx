import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getChapterById, getDocuments, getNotes, summarizeContent } from '../../api/lmsApi';
import { ChapterDTO, DocumentDTO, NoteDTO, SummarizeResponse } from '../../types/lms';
import { useAiTask } from '../../context/AiTaskContext';
import { PdfViewer } from '../../components/PdfViewer';
import {
  FileText,
  BookOpen,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Download,
  Calendar,
  HardDrive,
  Sparkles,
  X,
  CheckCircle2,
  Tag,
  Paperclip,
  User,
} from 'lucide-react';

export const StudentMaterialViewerPage: React.FC = () => {
  const { chapterId } = useParams<{ chapterId: string }>();
  const [chapter, setChapter] = useState<ChapterDTO | null>(null);

  // Tab State: DOCUMENTS or NOTES
  const [activeTab, setActiveTab] = useState<'DOCUMENTS' | 'NOTES'>('DOCUMENTS');

  // Documents state
  const [documents, setDocuments] = useState<DocumentDTO[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentDTO | null>(null);

  // Lecture notes state
  const [notes, setNotes] = useState<NoteDTO[]>([]);
  const [selectedNote, setSelectedNote] = useState<NoteDTO | null>(null);

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // AI Summarization Modal & State (GAP-09)
  const [summarizing, setSummarizing] = useState<boolean>(false);
  const [summaryResult, setSummaryResult] = useState<SummarizeResponse | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [showSummaryModal, setShowSummaryModal] = useState<boolean>(false);

  // Background Non-Blocking AI Task Hook
  const { startTask, getTask } = useAiTask();
  const summaryTask = getTask('SUMMARIZE');

  // Synchronize with background task across navigation
  useEffect(() => {
    if (summaryTask) {
      if (summaryTask.status === 'running') {
        setSummarizing(true);
        setShowSummaryModal(true);
      } else if (summaryTask.status === 'completed') {
        setSummarizing(false);
        if (summaryTask.result && !summaryResult) {
          setSummaryResult(summaryTask.result);
        }
      } else if (summaryTask.status === 'failed') {
        setSummarizing(false);
        if (summaryTask.error && !summaryError) {
          setSummaryError(summaryTask.error);
        }
      }
    }
  }, [summaryTask]);

  useEffect(() => {
    if (!chapterId) return;

    const fetchMaterials = async () => {
      setLoading(true);
      setError(null);
      try {
        const [chapData, docData, noteData] = await Promise.all([
          getChapterById(chapterId).catch(() => null),
          getDocuments(undefined, chapterId).catch(() => []),
          getNotes(undefined, chapterId).catch(() => []),
        ]);
        setChapter(chapData);
        setDocuments(docData);
        setNotes(noteData);

        if (docData.length > 0) {
          setSelectedDoc(docData[0]);
        }
        if (noteData.length > 0) {
          setSelectedNote(noteData[0]);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load course study materials.');
      } finally {
        setLoading(false);
      }
    };

    fetchMaterials();
  }, [chapterId]);

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // AI Document Summarization Handler (GAP-09)
  const handleSummarizeContent = async () => {
    setSummaryError(null);
    setSummaryResult(null);

    let rawText = '';
    if (activeTab === 'DOCUMENTS' && selectedDoc) {
      rawText =
        selectedDoc.extractedText?.trim() ||
        `Document Title: ${selectedDoc.originalFileName}. Chapter: ${chapter?.title || ''}. ${
          chapter?.description || ''
        }`;
    } else if (activeTab === 'NOTES' && selectedNote) {
      rawText = `${selectedNote.title}\n\n${selectedNote.content || ''}`.trim();
    }

    if (!rawText || rawText.length < 5) {
      setSummaryError('Content is too brief to generate an AI summary.');
      setShowSummaryModal(true);
      return;
    }

    // Bound to optimal demonstration size (3,000 max characters) for rapid CPU summarization
    const sanitizedContent = rawText.slice(0, 3000);
    const docTitle = selectedDoc?.originalFileName || selectedNote?.title || 'Material';
    const taskTitle = `Summarizing ${docTitle}`;

    try {
      setSummarizing(true);
      setShowSummaryModal(true);
      const res = await startTask(
        'SUMMARIZE',
        taskTitle,
        window.location.pathname,
        () => summarizeContent({ content: sanitizedContent }),
        'AI Structured Summary'
      );
      setSummaryResult(res);
    } catch (err: any) {
      setSummaryError(
        err?.response?.data?.message ||
          'Failed to generate summary. The AI summarization service may be temporarily unavailable.'
      );
    } finally {
      setSummarizing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <Loader2 className="w-10 h-10 text-indigo-400 animate-spin" />
        <p className="text-slate-400 text-sm font-medium">Loading chapter materials...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Back Link */}
      {chapter?.subjectId && (
        <Link
          to={`/student/subjects/${chapter.subjectId}/chapters`}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Chapter List</span>
        </Link>
      )}

      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 md:p-8 border border-slate-800 space-y-2 relative overflow-hidden bg-slate-900/60">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-semibold mb-2">
              <FileText className="w-3.5 h-3.5" />
              <span>Chapter Study Materials</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
              {chapter ? `Chapter ${chapter.chapterNumber}: ${chapter.title}` : 'Chapter Materials'}
            </h1>
            {chapter?.description && (
              <p className="text-slate-400 text-sm mt-1 max-w-2xl">{chapter.description}</p>
            )}
          </div>

          {/* AI Summarize Action Button */}
          {((activeTab === 'DOCUMENTS' && selectedDoc) || (activeTab === 'NOTES' && selectedNote)) && (
            <button
              onClick={handleSummarizeContent}
              disabled={summarizing}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold inline-flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all self-start sm:self-auto shrink-0"
            >
              {summarizing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 text-amber-300" />
              )}
              <span>AI Summarize Material</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-3 text-rose-400 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Material Type Switcher Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('DOCUMENTS')}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all ${
            activeTab === 'DOCUMENTS'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Uploaded Documents ({documents.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('NOTES')}
          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all ${
            activeTab === 'NOTES'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Lecture Notes ({notes.length})</span>
        </button>
      </div>

      {/* DOCUMENTS TAB VIEW */}
      {activeTab === 'DOCUMENTS' && (
        <>
          {documents.length === 0 ? (
            <div className="glass-panel rounded-2xl p-12 text-center border border-dashed border-slate-800 space-y-3">
              <FileText className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-lg font-bold text-white">No Documents Uploaded</h3>
              <p className="text-slate-400 text-sm max-w-md mx-auto">
                No educational files have been uploaded for this chapter yet. Check the Lecture Notes tab for teacher notes.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Document List Selector */}
              <div className="space-y-4 lg:col-span-1">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  <span>Available Documents ({documents.length})</span>
                </h2>

                <div className="space-y-3">
                  {documents.map((doc) => {
                    const isSelected = selectedDoc?.id === doc.id;
                    return (
                      <div
                        key={doc.id}
                        onClick={() => setSelectedDoc(doc)}
                        className={`p-4 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-indigo-600/20 border-indigo-500/50 text-white shadow-sm'
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-bold truncate">{doc.originalFileName}</h4>
                        </div>

                        <div className="mt-3 flex items-center gap-4 text-xs text-slate-400">
                          <span className="flex items-center gap-1">
                            <HardDrive className="w-3.5 h-3.5" />
                            {formatFileSize(doc.fileSize)}
                          </span>
                          {doc.createdAt && (
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {new Date(doc.createdAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Embedded Document Viewer Area */}
              <div className="lg:col-span-2 space-y-6">
                {selectedDoc ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-4">
                      <div>
                        <h3 className="text-sm font-bold text-white">{selectedDoc.originalFileName}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Format: {selectedDoc.contentType || 'Document'} • Size: {formatFileSize(selectedDoc.fileSize)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleSummarizeContent}
                          disabled={summarizing}
                          className="px-3 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Summarize</span>
                        </button>
                        <a
                          href={`/api/documents/${selectedDoc.id}/download`}
                          download={selectedDoc.originalFileName}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold inline-flex items-center gap-1.5 transition-all shrink-0"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </a>
                      </div>
                    </div>

                    {selectedDoc.contentType === 'application/pdf' || selectedDoc.originalFileName.endsWith('.pdf') ? (
                      <PdfViewer documentId={selectedDoc.id} title={selectedDoc.originalFileName} />
                    ) : (
                      <div className="p-12 bg-slate-900/60 border border-slate-800 rounded-2xl text-center space-y-3">
                        <FileText className="w-12 h-12 text-indigo-400 mx-auto" />
                        <h4 className="text-base font-bold text-white">Office Document View</h4>
                        <p className="text-xs text-slate-400 max-w-md mx-auto">
                          This is a Microsoft Office document ({selectedDoc.originalFileName}). Click the download button above to view or download the file locally.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-12 text-center text-slate-500">
                    Select a document from the list to view.
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* LECTURE NOTES TAB VIEW (GAP-08) */}
      {activeTab === 'NOTES' && (
        <>
          {notes.length === 0 ? (
            <div className="glass-panel rounded-2xl p-12 text-center border border-dashed border-slate-800 space-y-3">
              <BookOpen className="w-12 h-12 text-slate-600 mx-auto" />
              <h3 className="text-lg font-bold text-white">No Lecture Notes Published</h3>
              <p className="text-slate-400 text-sm max-w-md mx-auto">
                Your instructor has not published any lecture notes for this chapter yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Notes List Selector */}
              <div className="space-y-4 lg:col-span-1">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-indigo-400" />
                  <span>Available Notes ({notes.length})</span>
                </h2>

                <div className="space-y-3">
                  {notes.map((note) => {
                    const isSelected = selectedNote?.id === note.id;
                    return (
                      <div
                        key={note.id}
                        onClick={() => setSelectedNote(note)}
                        className={`p-4 rounded-xl border cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-indigo-600/20 border-indigo-500/50 text-white shadow-sm'
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
                        }`}
                      >
                        <h4 className="text-sm font-bold truncate">{note.title}</h4>
                        {note.content && (
                          <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                            {note.content}
                          </p>
                        )}
                        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-500" />
                            {note.teacherEmail ? note.teacherEmail.split('@')[0] : 'Instructor'}
                          </span>
                          {note.documentFileName && (
                            <span className="flex items-center gap-1 text-indigo-300">
                              <Paperclip className="w-3 h-3" />
                              Attachment
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selected Note Content Display Area */}
              <div className="lg:col-span-2 space-y-6">
                {selectedNote ? (
                  <div className="glass-panel p-6 rounded-2xl border border-slate-800 space-y-5 bg-slate-900/60">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-white">{selectedNote.title}</h3>
                        <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                          <span>Author: {selectedNote.teacherEmail || 'Faculty Member'}</span>
                          <span>•</span>
                          <span>
                            {selectedNote.createdAt
                              ? new Date(selectedNote.createdAt).toLocaleDateString()
                              : 'Recent'}
                          </span>
                        </div>
                      </div>

                      <button
                        onClick={handleSummarizeContent}
                        disabled={summarizing}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto shrink-0"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Summarize</span>
                      </button>
                    </div>

                    {/* Note Text Content */}
                    <div className="prose prose-invert max-w-none text-slate-200 text-sm whitespace-pre-wrap font-sans leading-relaxed bg-slate-950/60 p-5 rounded-xl border border-slate-800/80">
                      {selectedNote.content || <span className="text-slate-500 italic">No text content provided for this note.</span>}
                    </div>

                    {/* Note File Attachment if present */}
                    {selectedNote.documentId && selectedNote.documentFileName && (
                      <div className="p-4 rounded-xl bg-slate-950/80 border border-indigo-500/30 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <Paperclip className="w-5 h-5 text-indigo-400" />
                          <div>
                            <h4 className="text-xs font-bold text-white">
                              Attached File: {selectedNote.documentFileName}
                            </h4>
                            <p className="text-[11px] text-slate-400">Class handout / slides attachment</p>
                          </div>
                        </div>
                        <a
                          href={`/api/documents/${selectedNote.documentId}/download`}
                          download={selectedNote.documentFileName}
                          className="px-3.5 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold inline-flex items-center gap-1.5 transition-all"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download Attachment</span>
                        </a>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-12 text-center text-slate-500">
                    Select a lecture note to read.
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* AI DOCUMENT SUMMARIZATION MODAL (GAP-09) */}
      {showSummaryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 shadow-2xl relative space-y-5">
            <button
              onClick={() => setShowSummaryModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <Sparkles className="w-5 h-5 text-amber-300" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">AI Document Summary</h3>
                <p className="text-xs text-slate-400">
                  Automated executive summary, key takeaways, and core concept keywords
                </p>
              </div>
            </div>

            {/* Loading State */}
            {summarizing && (
              <div className="py-16 text-center space-y-4">
                <Loader2 className="w-10 h-10 animate-spin text-indigo-400 mx-auto" />
                <div className="space-y-1">
                  <h4 className="text-sm font-semibold text-white">Synthesizing Course Material...</h4>
                  <p className="text-xs text-slate-400">
                    Processing text through the local AI intelligence engine...
                  </p>
                </div>
              </div>
            )}

            {/* Error State */}
            {summaryError && !summarizing && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm space-y-2">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>Summarization Error</span>
                </div>
                <p className="text-xs text-rose-300">{summaryError}</p>
              </div>
            )}

            {/* Summary Result Display */}
            {summaryResult && !summarizing && (
              <div className="space-y-5">
                {/* Executive Summary */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Executive Summary
                  </span>
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">
                    {summaryResult.summary}
                  </div>
                </div>

                {/* Key Takeaways */}
                {summaryResult.keyTakeaways && summaryResult.keyTakeaways.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Key Takeaways ({summaryResult.keyTakeaways.length})
                    </span>
                    <ul className="space-y-2">
                      {summaryResult.keyTakeaways.map((item, idx) => (
                        <li
                          key={idx}
                          className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 text-xs text-slate-300 flex items-start gap-2.5"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Concept Keywords */}
                {summaryResult.keywords && summaryResult.keywords.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                      Core Concept Keywords
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {summaryResult.keywords.map((kw, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-medium"
                        >
                          <Tag className="w-3 h-3 text-indigo-400" />
                          <span>{kw}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Footer */}
            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setShowSummaryModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
