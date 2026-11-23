import React, { useEffect, useState } from 'react';
import { getSubjects, getChapters, uploadDocument, uploadNote } from '../../api/lmsApi';
import { SubjectDTO, ChapterDTO } from '../../types/lms';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  Loader2,
  BookOpen,
  Paperclip,
} from 'lucide-react';

interface MaterialUploadFormProps {
  onSuccess?: () => void;
}

export const MaterialUploadForm: React.FC<MaterialUploadFormProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'DOCUMENT' | 'NOTE'>('DOCUMENT');

  const [subjects, setSubjects] = useState<SubjectDTO[]>([]);
  const [chapters, setChapters] = useState<ChapterDTO[]>([]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedChapterId, setSelectedChapterId] = useState<string>('');

  // Document upload state
  const [file, setFile] = useState<File | null>(null);

  // Lecture note state
  const [noteTitle, setNoteTitle] = useState<string>('');
  const [noteContent, setNoteContent] = useState<string>('');
  const [noteAttachment, setNoteAttachment] = useState<File | null>(null);

  const [loadingSubjects, setLoadingSubjects] = useState<boolean>(true);
  const [loadingChapters, setLoadingChapters] = useState<boolean>(false);
  const [uploading, setUploading] = useState<boolean>(false);
  const [uploadStage, setUploadStage] = useState<number>(1);

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSubjects = async () => {
      try {
        const data = await getSubjects();
        setSubjects(data);
      } catch {
        setError('Failed to load academic subjects.');
      } finally {
        setLoadingSubjects(false);
      }
    };
    loadSubjects();
  }, []);

  useEffect(() => {
    if (!selectedSubjectId) {
      setChapters([]);
      setSelectedChapterId('');
      return;
    }

    const loadChapters = async () => {
      setLoadingChapters(true);
      try {
        const data = await getChapters(selectedSubjectId);
        setChapters(data);
      } catch {
        setError('Failed to load subject chapters.');
      } finally {
        setLoadingChapters(false);
      }
    };

    loadChapters();
  }, [selectedSubjectId]);

  const validateFile = (selectedFile: File): boolean => {
    const maxSizeBytes = 20 * 1024 * 1024; // 20 MB
    const ext = selectedFile.name.split('.').pop()?.toLowerCase();
    if (!ext || !['pdf', 'doc', 'docx'].includes(ext)) {
      setError('Invalid file type. Only PDF, DOC, and DOCX documents are permitted.');
      return false;
    }
    if (selectedFile.size > maxSizeBytes) {
      setError('File size exceeds 20 MB limit.');
      return false;
    }
    return true;
  };

  const handleDocumentFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    setSuccessMessage(null);
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (validateFile(selectedFile)) {
        setFile(selectedFile);
      } else {
        setFile(null);
      }
    }
  };

  const handleNoteAttachmentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      if (validateFile(selectedFile)) {
        setNoteAttachment(selectedFile);
      } else {
        setNoteAttachment(null);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (mode === 'DOCUMENT') {
      if (!file) {
        setError('Please select a valid document file to upload.');
        return;
      }

      setUploading(true);
      setUploadStage(1);

      // Progressive telemetry simulation for realistic asynchronous feedback
      const stageTimer1 = setTimeout(() => setUploadStage(2), 700);
      const stageTimer2 = setTimeout(() => setUploadStage(3), 1600);

      try {
        const formData = new FormData();
        formData.append('file', file);
        if (selectedSubjectId) formData.append('subjectId', selectedSubjectId);
        if (selectedChapterId) formData.append('chapterId', selectedChapterId);

        const uploadedDoc = await uploadDocument(formData);

        setSuccessMessage(`Successfully uploaded and vector-indexed "${uploadedDoc.originalFileName}"! Text chunks stored in pgvector.`);
        setFile(null);
        setSelectedSubjectId('');
        setSelectedChapterId('');
        if (onSuccess) onSuccess();
      } catch (err: any) {
        setError(err.response?.data?.message || err.message || 'File upload failed.');
      } finally {
        clearTimeout(stageTimer1);
        clearTimeout(stageTimer2);
        setUploading(false);
        setUploadStage(1);
      }
    } else {
      // Lecture note submission
      if (!noteTitle.trim()) {
        setError('Lecture note title is required.');
        return;
      }

      setUploading(true);
      try {
        const formData = new FormData();
        formData.append('title', noteTitle.trim());
        if (noteContent.trim()) {
          formData.append('content', noteContent.trim());
        }
        if (selectedSubjectId) formData.append('subjectId', selectedSubjectId);
        if (selectedChapterId) formData.append('chapterId', selectedChapterId);
        if (noteAttachment) {
          formData.append('file', noteAttachment);
        }

        const created = await uploadNote(formData);

        setSuccessMessage(`Successfully published lecture note "${created.title}"!`);
        setNoteTitle('');
        setNoteContent('');
        setNoteAttachment(null);
        setSelectedSubjectId('');
        setSelectedChapterId('');
        if (onSuccess) onSuccess();
      } catch (err: any) {
        setError(err.response?.data?.message || err.message || 'Failed to publish lecture note.');
      } finally {
        setUploading(false);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="flex items-center gap-3 p-1.5 rounded-xl bg-slate-900 border border-slate-800 w-fit">
        <button
          type="button"
          onClick={() => {
            setMode('DOCUMENT');
            setError(null);
            setSuccessMessage(null);
          }}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
            mode === 'DOCUMENT'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload Document File</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('NOTE');
            setError(null);
            setSuccessMessage(null);
          }}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
            mode === 'NOTE'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Create Lecture Note</span>
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {successMessage && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-3 text-emerald-400 text-sm">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center gap-3 text-rose-400 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Note Title (if mode === NOTE) */}
        {mode === 'NOTE' && (
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Lecture Note Title *
            </label>
            <input
              type="text"
              required
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="e.g. Chapter 3: Dynamic Programming Fundamentals"
              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Subject Dropdown */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Select Subject (Optional)
            </label>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              disabled={loadingSubjects || uploading}
              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors"
            >
              <option value="">-- All / General Subject --</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code} - {sub.name}
                </option>
              ))}
            </select>
          </div>

          {/* Chapter Dropdown */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Select Chapter (Optional)
            </label>
            <select
              value={selectedChapterId}
              onChange={(e) => setSelectedChapterId(e.target.value)}
              disabled={!selectedSubjectId || loadingChapters || uploading}
              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500 transition-colors disabled:opacity-50"
            >
              <option value="">-- All / General Chapter --</option>
              {chapters.map((chap) => (
                <option key={chap.id} value={chap.id}>
                  Ch.{chap.chapterNumber}: {chap.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Note Content / Text Area (if mode === NOTE) */}
        {mode === 'NOTE' && (
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Lecture Notes / Markdown Content
            </label>
            <textarea
              rows={6}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Enter comprehensive lecture explanations, key formulas, conceptual breakdowns, or instructions for students..."
              className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 text-white text-sm focus:outline-none focus:border-indigo-500 font-mono resize-y"
            />
          </div>
        )}

        {/* File Dropzone */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
            <span>
              {mode === 'DOCUMENT'
                ? 'Document File (.PDF, .DOC, .DOCX) *'
                : 'Optional Attached Handout / Slide (.PDF, .DOC, .DOCX)'}
            </span>
            {mode === 'NOTE' && noteAttachment && (
              <button
                type="button"
                onClick={() => setNoteAttachment(null)}
                className="text-[11px] text-rose-400 hover:text-white"
              >
                Remove Attachment
              </button>
            )}
          </label>
          <div className="p-8 border-2 border-dashed border-slate-800 hover:border-indigo-500/50 bg-slate-900/40 rounded-2xl text-center space-y-3 transition-colors relative cursor-pointer">
            <input
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={mode === 'DOCUMENT' ? handleDocumentFileChange : handleNoteAttachmentChange}
              disabled={uploading}
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
            />
            {mode === 'DOCUMENT' ? (
              <Upload className="w-10 h-10 text-indigo-400 mx-auto" />
            ) : (
              <Paperclip className="w-10 h-10 text-indigo-400 mx-auto" />
            )}
            <div>
              <p className="text-sm font-bold text-white">
                {mode === 'DOCUMENT'
                  ? file
                    ? file.name
                    : 'Click or Drag & Drop Document File'
                  : noteAttachment
                  ? noteAttachment.name
                  : 'Click or Drag & Drop Optional File Attachment'}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Supports PDF, DOC, DOCX up to 20 MB
              </p>
            </div>
          </div>
        </div>

        {/* Document Ingestion Background Telemetry Indicator (EXT-07) */}
        {uploading && mode === 'DOCUMENT' && (
          <div className="p-4 rounded-xl bg-slate-900 border border-indigo-500/30 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                <span>Ingestion Pipeline In Progress</span>
              </span>
              <span className="text-indigo-400 font-mono text-[11px]">Phase {uploadStage} of 3</span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
              <div className={`p-2 rounded-lg border ${uploadStage >= 1 ? 'bg-indigo-500/20 border-indigo-500 text-white font-semibold' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
                1. Network Upload
              </div>
              <div className={`p-2 rounded-lg border ${uploadStage >= 2 ? 'bg-indigo-500/20 border-indigo-500 text-white font-semibold' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
                2. Text Extraction & Chunks
              </div>
              <div className={`p-2 rounded-lg border ${uploadStage >= 3 ? 'bg-indigo-500/20 border-indigo-500 text-white font-semibold' : 'bg-slate-950 border-slate-800 text-slate-500'}`}>
                3. pgvector Embeddings
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={uploading || (mode === 'DOCUMENT' && !file) || (mode === 'NOTE' && !noteTitle.trim())}
          className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition-all"
        >
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>
                {mode === 'DOCUMENT'
                  ? 'Uploading & Processing Text Extraction...'
                  : 'Publishing Lecture Note...'}
              </span>
            </>
          ) : (
            <>
              {mode === 'DOCUMENT' ? <FileText className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
              <span>
                {mode === 'DOCUMENT' ? 'Upload Educational Material' : 'Publish Lecture Note'}
              </span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};
