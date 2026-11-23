import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  getStudentProfile,
  updateStudentProfile,
  getTeacherProfile,
  updateTeacherProfile,
} from '../../api/lmsApi';
import { StudentProfileDTO, TeacherProfileDTO } from '../../types/lms';
import {
  User,
  Mail,
  Building,
  Edit2,
  Check,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  KeyRound,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const StudentProfilePage: React.FC = () => {
  const { user } = useAuth();
  const isTeacher = user?.role === 'TEACHER';

  // Profile data state
  const [profile, setProfile] = useState<StudentProfileDTO | TeacherProfileDTO | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [isEditing, setIsEditing] = useState<boolean>(false);

  // Form states
  const [firstName, setFirstName] = useState<string>('');
  const [lastName, setLastName] = useState<string>('');
  const [department, setDepartment] = useState<string>('');
  const [enrollmentNumber, setEnrollmentNumber] = useState<string>('');

  // Notification state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      setErrorMessage(null);
      if (isTeacher) {
        const data = await getTeacherProfile();
        setProfile(data);
        setFirstName(data.firstName || '');
        setLastName(data.lastName || '');
        setDepartment(data.department || '');
      } else {
        const data = await getStudentProfile();
        setProfile(data);
        setFirstName(data.firstName || '');
        setLastName(data.lastName || '');
        setDepartment(data.department || '');
        setEnrollmentNumber(data.enrollmentNumber || '');
      }
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Failed to fetch user profile details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, [user]);

  const handleStartEdit = () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    if (profile) {
      setFirstName(profile.firstName || '');
      setLastName(profile.lastName || '');
      setDepartment(profile.department || '');
      if ('enrollmentNumber' in profile) {
        setEnrollmentNumber(profile.enrollmentNumber || '');
      }
    }
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setErrorMessage(null);
    if (profile) {
      setFirstName(profile.firstName || '');
      setLastName(profile.lastName || '');
      setDepartment(profile.department || '');
      if ('enrollmentNumber' in profile) {
        setEnrollmentNumber(profile.enrollmentNumber || '');
      }
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMessage('First name and last name are required fields.');
      return;
    }

    try {
      setSaving(true);
      if (isTeacher) {
        const updated = await updateTeacherProfile({
          userId: profile?.userId || '',
          email: profile?.email || '',
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          department: department.trim() || undefined,
        });
        setProfile(updated);
      } else {
        const updated = await updateStudentProfile({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          department: department.trim() || undefined,
          enrollmentNumber: enrollmentNumber.trim() || undefined,
        });
        setProfile(updated);
      }
      setIsEditing(false);
      setSuccessMessage('Profile information updated successfully.');
    } catch (err: any) {
      setErrorMessage(err?.response?.data?.message || 'Failed to save profile changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
            <User className="w-6 h-6 text-indigo-400" />
            <span>{isTeacher ? 'Teacher Profile' : 'Student Profile'}</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {isTeacher
              ? 'Personal faculty credentials, departmental affiliation, and teaching profile settings'
              : 'Personal account credentials, institutional affiliation, and profile settings'}
          </p>
        </div>

        {!loading && !isEditing && (
          <button
            onClick={handleStartEdit}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all self-start sm:self-auto"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>Edit Profile</span>
          </button>
        )}
      </div>

      {/* Notifications */}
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

      {loading ? (
        <div className="glass-panel p-12 rounded-2xl border border-slate-800 flex flex-col items-center justify-center text-slate-500">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mb-3" />
          <p className="text-xs">Loading profile information...</p>
        </div>
      ) : (
        <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden bg-slate-900/60">
          {/* Header Card */}
          <div className="p-6 md:p-8 border-b border-slate-800 bg-gradient-to-r from-slate-900 via-indigo-950/20 to-slate-900">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-2xl shadow-xl shadow-indigo-500/20 flex-shrink-0">
                {profile?.firstName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold text-white truncate">
                    {profile?.firstName} {profile?.lastName}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase tracking-wide">
                    {user?.role}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-500" />
                  <span>{user?.email}</span>
                </p>
                {profile?.department && (
                  <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                    <Building className="w-3.5 h-3.5 text-slate-500" />
                    <span>{profile.department}</span>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Form / Details Body */}
          <div className="p-6 md:p-8">
            {isEditing ? (
              <form onSubmit={handleSaveProfile} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      First Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Department / Faculty
                    </label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="e.g. Computer Science & Engineering"
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  {!isTeacher && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                        Enrollment / Student ID
                      </label>
                      <input
                        type="text"
                        value={enrollmentNumber}
                        onChange={(e) => setEnrollmentNumber(e.target.value)}
                        placeholder="e.g. STU-2026-001"
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
                      />
                    </div>
                  )}
                </div>

                {/* Read-Only Account Information */}
                <div className="pt-4 border-t border-slate-800/80 space-y-3">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Immutable Account Credentials
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60 flex items-center justify-between">
                      <span className="text-slate-500">Email Address</span>
                      <span className="text-slate-300 font-medium">{user?.email}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60 flex items-center justify-between">
                      <span className="text-slate-500">Platform Role</span>
                      <span className="text-indigo-400 font-semibold">{user?.role}</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={saving}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 transition-colors flex items-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Cancel</span>
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors flex items-center gap-2 shadow-lg shadow-indigo-600/30 disabled:opacity-50"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    <span>Save Changes</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/60 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Full Legal Name
                    </span>
                    <p className="text-sm font-semibold text-white">
                      {profile?.firstName} {profile?.lastName}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/60 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Department / Division
                    </span>
                    <p className="text-sm font-semibold text-white">
                      {profile?.department || <span className="text-slate-500 font-normal italic">Not specified</span>}
                    </p>
                  </div>

                  {!isTeacher && (
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/60 space-y-1">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        Enrollment Number
                      </span>
                      <p className="text-sm font-mono font-semibold text-indigo-300">
                        {('enrollmentNumber' in (profile || {})) && (profile as StudentProfileDTO).enrollmentNumber ? (
                          (profile as StudentProfileDTO).enrollmentNumber
                        ) : (
                          <span className="text-slate-500 font-normal italic font-sans">Not assigned</span>
                        )}
                      </p>
                    </div>
                  )}

                  <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800/60 space-y-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Account Status
                    </span>
                    <p className="text-sm font-semibold text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isTeacher ? 'Active Faculty Account' : 'Active Verified Account'}</span>
                    </p>
                  </div>
                </div>

                {/* Account Security & Password Reset Shortcut */}
                <div className="p-4 rounded-xl bg-slate-950/40 border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-white">Password & Security</h4>
                      <p className="text-[11px] text-slate-400">Change your login credentials or request password recovery</p>
                    </div>
                  </div>
                  <Link
                    to="/forgot-password"
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
                  >
                    Reset Password
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
