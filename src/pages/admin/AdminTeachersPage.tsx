import React, { useState, useEffect, useCallback } from 'react';
import {
  getAdminTeachers,
  approveTeacher,
  rejectTeacher,
  getSubjects,
  assignTeacherToSubject,
  removeTeacherFromSubject,
  getSubjectTeachers
} from '../../api/lmsApi';
import {
  TeacherVerificationDTO,
  SubjectDTO,
  TeacherProfileDTO
} from '../../types/lms';
import {
  UserCheck,
  UserX,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
  Filter,
  GraduationCap,
  BookOpen,
  UserPlus,
  Trash2,
  ShieldCheck
} from 'lucide-react';

export const AdminTeachersPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'VERIFICATION' | 'ASSIGNMENTS'>('VERIFICATION');

  // Teacher Verification State
  const [teachers, setTeachers] = useState<TeacherVerificationDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Rejection modal
  const [rejectingTeacher, setRejectingTeacher] = useState<TeacherVerificationDTO | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionPending, setActionPending] = useState(false);

  // Faculty-Subject Assignment State
  const [subjects, setSubjects] = useState<SubjectDTO[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [assignedTeachers, setAssignedTeachers] = useState<TeacherProfileDTO[]>([]);
  const [loadingAssigned, setLoadingAssigned] = useState<boolean>(false);
  const [loadingSubjects, setLoadingSubjects] = useState<boolean>(false);
  const [selectedTeacherToAssign, setSelectedTeacherToAssign] = useState<string>('');
  const [assigning, setAssigning] = useState<boolean>(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const [assignmentSuccess, setAssignmentSuccess] = useState<string | null>(null);

  const fetchTeachers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const filter = statusFilter !== 'ALL' ? statusFilter : undefined;
      const data = await getAdminTeachers(filter);
      setTeachers(data || []);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load teacher verification directory');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchTeachers();
  }, [fetchTeachers]);

  // Fetch subjects list for assignments tab
  const fetchSubjectsList = useCallback(async () => {
    try {
      setLoadingSubjects(true);
      const subs = await getSubjects();
      setSubjects(subs || []);
      if (subs && subs.length > 0 && !selectedSubjectId) {
        setSelectedSubjectId(subs[0].id);
      }
    } catch (err: any) {
      console.warn('Failed to load subjects:', err);
    } finally {
      setLoadingSubjects(false);
    }
  }, [selectedSubjectId]);

  useEffect(() => {
    fetchSubjectsList();
  }, [fetchSubjectsList]);

  // Fetch assigned teachers when selected subject changes
  const fetchAssignedTeachers = useCallback(async (subjectId: string) => {
    if (!subjectId) return;
    try {
      setLoadingAssigned(true);
      const data = await getSubjectTeachers(subjectId);
      setAssignedTeachers(data || []);
    } catch (err: any) {
      console.warn('Failed to load assigned teachers for subject:', err);
      setAssignedTeachers([]);
    } finally {
      setLoadingAssigned(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSubjectId) {
      fetchAssignedTeachers(selectedSubjectId);
    }
  }, [selectedSubjectId, fetchAssignedTeachers]);

  const handleApprove = async (teacher: TeacherVerificationDTO) => {
    try {
      setActionPending(true);
      setError(null);
      await approveTeacher(teacher.userId);
      setSuccessMsg(`Faculty credentials for ${teacher.email} approved successfully.`);
      fetchTeachers();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to approve teacher verification');
    } finally {
      setActionPending(false);
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectingTeacher) return;
    try {
      setActionPending(true);
      setError(null);
      await rejectTeacher(rejectingTeacher.userId, rejectReason.trim() || undefined);
      setSuccessMsg(`Faculty verification for ${rejectingTeacher.email} marked as REJECTED.`);
      setRejectingTeacher(null);
      setRejectReason('');
      fetchTeachers();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to reject teacher verification');
    } finally {
      setActionPending(false);
    }
  };

  const handleAssignTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId || !selectedTeacherToAssign || assigning) return;

    setAssigning(true);
    setAssignmentError(null);
    setAssignmentSuccess(null);

    try {
      await assignTeacherToSubject(selectedSubjectId, { teacherId: selectedTeacherToAssign });
      setAssignmentSuccess('Faculty member assigned to subject successfully.');
      setSelectedTeacherToAssign('');
      fetchAssignedTeachers(selectedSubjectId);
    } catch (err: any) {
      console.error('Failed to assign teacher to subject:', err);
      setAssignmentError(
        err.response?.data?.message ||
        err.message ||
        'Failed to assign faculty member to subject.'
      );
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveTeacher = async (teacher: TeacherProfileDTO) => {
    if (!selectedSubjectId) return;
    if (!window.confirm(`Are you sure you want to remove ${teacher.firstName} ${teacher.lastName} (${teacher.email}) from this subject?`)) {
      return;
    }

    setRemovingId(teacher.userId);
    setAssignmentError(null);
    setAssignmentSuccess(null);

    try {
      await removeTeacherFromSubject(selectedSubjectId, teacher.userId);
      setAssignmentSuccess(`Removed ${teacher.email} from subject.`);
      fetchAssignedTeachers(selectedSubjectId);
    } catch (err: any) {
      console.error('Failed to remove teacher from subject:', err);
      setAssignmentError(
        err.response?.data?.message ||
        err.message ||
        'Failed to remove faculty member from subject.'
      );
    } finally {
      setRemovingId(null);
    }
  };

  const pendingCount = teachers.filter((t) => t.status === 'PENDING').length;
  const approvedTeachers = teachers.filter((t) => t.status === 'APPROVED');
  const assignedUserIds = new Set(assignedTeachers.map((at) => at.userId));
  const availableTeachersToAssign = approvedTeachers.filter((t) => !assignedUserIds.has(t.userId));
  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
            <GraduationCap className="w-7 h-7 text-amber-400" />
            Faculty Management & Curriculum Assignments
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Review credential applications, approve faculty authority, and assign teaching staff to academic subjects.
          </p>
        </div>
        {pendingCount > 0 && activeTab === 'VERIFICATION' && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold">
            <Clock className="w-4 h-4 animate-pulse" />
            <span>{pendingCount} Pending Verification{pendingCount > 1 ? 's' : ''}</span>
          </div>
        )}
      </div>

      {/* Dual Tab Navigation */}
      <div className="flex border-b border-slate-800 gap-6">
        <button
          onClick={() => setActiveTab('VERIFICATION')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition ${
            activeTab === 'VERIFICATION'
              ? 'border-amber-400 text-amber-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Faculty Verifications</span>
          {pendingCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('ASSIGNMENTS')}
          className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition ${
            activeTab === 'ASSIGNMENTS'
              ? 'border-indigo-400 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Faculty-Subject Assignments</span>
        </button>
      </div>

      {/* TAB 1: FACULTY VERIFICATIONS */}
      {activeTab === 'VERIFICATION' && (
        <div className="space-y-6">
          {/* Alerts */}
          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
              <button onClick={() => setError(null)} className="text-red-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
              <button onClick={() => setSuccessMsg(null)} className="text-emerald-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Toolbar */}
          <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="text-xs text-slate-400">Filter Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
              >
                <option value="ALL">All Verification States</option>
                <option value="PENDING">Pending Review</option>
                <option value="APPROVED">Approved Faculty</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
            {loading ? (
              <div className="p-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-6 h-6 text-amber-400 animate-spin" />
                <p className="text-xs text-slate-400">Loading faculty verification queue...</p>
              </div>
            ) : teachers.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                No teacher verification records found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/60 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-4">Faculty Member</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Rejection Reason / Notes</th>
                      <th className="py-3 px-4">Registration Date</th>
                      <th className="py-3 px-4 text-right">Moderation Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {teachers.map((t) => {
                      let statusBadge = (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                          <Clock className="w-3 h-3" />
                          Pending Review
                        </span>
                      );
                      if (t.status === 'APPROVED') {
                        statusBadge = (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                            <CheckCircle2 className="w-3 h-3" />
                            Approved
                          </span>
                        );
                      } else if (t.status === 'REJECTED') {
                        statusBadge = (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/30">
                            <UserX className="w-3 h-3" />
                            Rejected
                          </span>
                        );
                      }

                      return (
                        <tr key={t.userId} className="hover:bg-slate-900/40 transition-colors">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-white">{t.firstName} {t.lastName}</p>
                            <p className="text-[10px] text-slate-400">{t.email}</p>
                          </td>
                          <td className="py-3 px-4 text-slate-300">
                            {t.department || 'General Faculty'}
                          </td>
                          <td className="py-3 px-4">{statusBadge}</td>
                          <td className="py-3 px-4 text-slate-400 max-w-xs truncate" title={t.rejectionReason || ''}>
                            {t.rejectionReason || '—'}
                          </td>
                          <td className="py-3 px-4 text-slate-400">
                            {t.registeredAt ? new Date(t.registeredAt).toLocaleDateString() : '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              {t.status !== 'APPROVED' && (
                                <button
                                  disabled={actionPending}
                                  onClick={() => handleApprove(t)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-[11px] flex items-center gap-1 transition-colors"
                                >
                                  <UserCheck className="w-3 h-3" />
                                  Approve
                                </button>
                              )}
                              {t.status !== 'REJECTED' && (
                                <button
                                  disabled={actionPending}
                                  onClick={() => {
                                    setRejectingTeacher(t);
                                    setRejectReason('');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-red-600/20 text-red-400 hover:bg-red-600 hover:text-white border border-red-500/30 font-semibold text-[11px] flex items-center gap-1 transition-colors"
                                >
                                  <UserX className="w-3 h-3" />
                                  Reject
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: FACULTY-SUBJECT ASSIGNMENTS */}
      {activeTab === 'ASSIGNMENTS' && (
        <div className="space-y-6">
          {/* Assignment Alerts */}
          {assignmentError && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{assignmentError}</span>
              </div>
              <button onClick={() => setAssignmentError(null)} className="text-red-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {assignmentSuccess && (
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{assignmentSuccess}</span>
              </div>
              <button onClick={() => setAssignmentSuccess(null)} className="text-emerald-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Subject Selector & Quick Stats */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Select Curriculum Subject:</label>
                {loadingSubjects ? (
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                    <span>Loading subjects...</span>
                  </div>
                ) : (
                  <select
                    value={selectedSubjectId}
                    onChange={(e) => setSelectedSubjectId(e.target.value)}
                    className="w-full sm:w-80 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    {subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.name} ({sub.code})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {selectedSubject && (
                <div className="text-xs text-slate-400">
                  <span>Subject Code: <strong className="text-indigo-400 font-mono">{selectedSubject.code}</strong></span>
                  <span className="mx-2">•</span>
                  <span>Currently Assigned: <strong className="text-white">{assignedTeachers.length}</strong></span>
                </div>
              )}
            </div>
          </div>

          {/* Assign Faculty Form */}
          <div className="glass-panel p-5 rounded-2xl border border-slate-800 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-indigo-400" />
              Assign Faculty Member to Subject
            </h2>

            <form onSubmit={handleAssignTeacher} className="flex flex-col sm:flex-row items-end gap-3">
              <div className="flex-1 space-y-1 w-full">
                <label className="text-xs font-semibold text-slate-300">Select Approved Faculty:</label>
                <select
                  value={selectedTeacherToAssign}
                  onChange={(e) => setSelectedTeacherToAssign(e.target.value)}
                  disabled={availableTeachersToAssign.length === 0 || assigning}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                >
                  {availableTeachersToAssign.length === 0 ? (
                    <option value="">No additional approved teachers available</option>
                  ) : (
                    <>
                      <option value="">-- Choose faculty member to assign --</option>
                      {availableTeachersToAssign.map((t) => (
                        <option key={t.userId} value={t.userId}>
                          {t.firstName} {t.lastName} ({t.email}) - {t.department || 'General'}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>

              <button
                type="submit"
                disabled={!selectedTeacherToAssign || assigning}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25 transition disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                {assigning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Assigning...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Assign to Subject</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Assigned Faculty Table */}
          <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden">
            <div className="p-4 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">
                Assigned Teaching Faculty ({assignedTeachers.length})
              </h3>
            </div>

            {loadingAssigned ? (
              <div className="p-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                <p className="text-xs text-slate-400">Loading assigned faculty...</p>
              </div>
            ) : assignedTeachers.length === 0 ? (
              <div className="p-12 text-center text-slate-500 text-xs">
                No faculty are currently assigned to this subject. Use the form above to assign approved teachers.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/40 border-b border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                    <tr>
                      <th className="py-3 px-4">Faculty Member</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {assignedTeachers.map((at) => (
                      <tr key={at.userId} className="hover:bg-slate-900/40 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-white">{at.firstName} {at.lastName}</p>
                        </td>
                        <td className="py-3 px-4 text-slate-300 font-mono text-[11px]">
                          {at.email}
                        </td>
                        <td className="py-3 px-4 text-slate-400">
                          {at.department || 'General Faculty'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => handleRemoveTeacher(at)}
                            disabled={removingId === at.userId}
                            className="px-2.5 py-1 rounded-lg bg-red-600/20 text-red-400 hover:bg-red-600 hover:text-white border border-red-500/30 font-semibold text-[11px] inline-flex items-center gap-1 transition-colors disabled:opacity-40"
                          >
                            {removingId === at.userId ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Trash2 className="w-3 h-3" />
                            )}
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectingTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="glass-card max-w-md w-full p-6 rounded-2xl border border-red-500/30 bg-slate-900 shadow-2xl space-y-4">
            <h2 className="text-sm font-bold text-red-400 flex items-center gap-2">
              <UserX className="w-4 h-4" />
              Reject Faculty Verification
            </h2>
            <p className="text-xs text-slate-300">
              Provide a rationale for rejecting <strong className="text-white">{rejectingTeacher.email}</strong>:
            </p>

            <textarea
              rows={3}
              placeholder="e.g. Incomplete institutional documentation or unverified department affiliation..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                disabled={actionPending}
                onClick={() => setRejectingTeacher(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs"
              >
                Cancel
              </button>
              <button
                disabled={actionPending}
                onClick={handleRejectConfirm}
                className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs flex items-center gap-1.5"
              >
                {actionPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
