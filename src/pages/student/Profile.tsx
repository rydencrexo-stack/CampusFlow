import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import {
  UserRound,
  Mail,
  Phone,
  GraduationCap,
  CalendarDays,
  ShieldCheck,
  Camera,
  CreditCard,
  Pencil,
  Save,
  X,
  CheckCircle2,
  Clock3,
  AlertCircle,
  LoaderCircle,
  ArrowLeft,
  LockKeyhole,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

// =====================================================
// TYPES
// =====================================================

interface ProfileForm {
  firstName: string;
  middleName: string;
  lastName: string;
  academicYear: string;
  course: string;
  customCourse: string;
}

const initialForm: ProfileForm = {
  firstName: "",
  middleName: "",
  lastName: "",
  academicYear: "",
  course: "",
  customCourse: "",
};

// =====================================================
// HELPERS
// =====================================================

function formatDate(value?: string | null) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "CF"
  );
}

function formatStatus(value?: string | null) {
  if (!value) return "Pending";

  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

// =====================================================
// REUSABLE INFO FIELD
// =====================================================

function InfoField({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value?: string | null;
  icon: React.ElementType;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-[#292421] dark:bg-[#171412]">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm dark:bg-[#24201C] dark:text-slate-300">
        <Icon size={17} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          {label}
        </p>

        <p className="mt-1 break-words text-sm font-semibold text-slate-800 dark:text-slate-200">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );
}

// =====================================================
// STATUS CARD
// =====================================================

function StatusCard({
  title,
  description,
  status,
  icon: Icon,
}: {
  title: string;
  description: string;
  status: "complete" | "pending" | "missing";
  icon: React.ElementType;
}) {
  const appearance = {
    complete: {
      icon: "bg-emerald-50 text-emerald-600 dark:bg-[#172B22] dark:text-emerald-300",
      badge: "bg-emerald-50 text-emerald-700 dark:bg-[#172B22] dark:text-emerald-300",
      label: "Uploaded",
    },
    pending: {
      icon: "bg-amber-50 text-amber-600 dark:bg-[#302716] dark:text-amber-300",
      badge: "bg-amber-50 text-amber-700 dark:bg-[#302716] dark:text-amber-300",
      label: "Pending",
    },
    missing: {
      icon: "bg-slate-100 text-slate-500 dark:bg-[#27272A] dark:text-slate-300",
      badge: "bg-slate-100 text-slate-600 dark:bg-[#27272A] dark:text-slate-300",
      label: "Not uploaded",
    },
  }[status];

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 dark:border-[#292421]">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${appearance.icon}`}>
        <Icon size={19} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
          {title}
        </p>

        <p className="mt-1 text-[10px] text-slate-400">
          {description}
        </p>
      </div>

      <span className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold ${appearance.badge}`}>
        {appearance.label}
      </span>
    </div>
  );
}

// =====================================================
// PROFILE PAGE
// =====================================================

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [photoUrl, setPhotoUrl] = useState("");

  const [form, setForm] = useState<ProfileForm>(initialForm);

  const isStudent = profile?.role === "student";

  // ===================================================
  // INITIALIZE FORM FROM SUPABASE PROFILE
  // ===================================================

  useEffect(() => {
    if (!profile) return;

    setForm({
      firstName: profile.first_name ?? "",
      middleName: profile.middle_name ?? "",
      lastName: profile.last_name ?? "",
      academicYear: profile.academic_year ?? "",
      course: profile.course ?? "",
      customCourse: profile.custom_course ?? "",
    });
  }, [profile?.id, profile?.updated_at]);

  // ===================================================
  // LOAD PRIVATE PROFILE PHOTOGRAPH
  // ===================================================

  useEffect(() => {
    let active = true;

    async function loadProfilePhoto() {
      const path = profile?.profile_photo_path;

      if (!path) {
        setPhotoUrl("");
        return;
      }

      const { data, error } = await supabase.storage
        .from("student-documents")
        .createSignedUrl(path, 60 * 60);

      if (!active) return;

      if (error) {
        console.error(
          "Unable to load profile photograph:",
          error,
        );

        setPhotoUrl("");
        return;
      }

      setPhotoUrl(data.signedUrl);
    }

    void loadProfilePhoto();

    return () => {
      active = false;
    };
  }, [profile?.profile_photo_path]);

  // ===================================================
  // FORM HELPERS
  // ===================================================

  function updateField<K extends keyof ProfileForm>(
    field: K,
    value: ProfileForm[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
    setSuccess("");
  }

  function cancelEditing() {
    if (!profile) return;

    setForm({
      firstName: profile.first_name ?? "",
      middleName: profile.middle_name ?? "",
      lastName: profile.last_name ?? "",
      academicYear: profile.academic_year ?? "",
      course: profile.course ?? "",
      customCourse: profile.custom_course ?? "",
    });

    setEditing(false);
    setError("");
    setSuccess("");
  }

  // ===================================================
  // SAVE PROFILE TO SUPABASE
  // ===================================================

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user || !profile) {
      setError("Your profile could not be loaded. Please sign in again.");
      return;
    }

    const firstName = form.firstName.trim();
    const middleName = form.middleName.trim();
    const lastName = form.lastName.trim();

    if (!firstName || !lastName) {
      setError("First name and last name are required.");
      return;
    }

    if (
      !/^[\p{L}\p{M}]+(?:[ '-’][\p{L}\p{M}]+)*$/u.test(firstName) ||
      !/^[\p{L}\p{M}]+(?:[ '-’][\p{L}\p{M}]+)*$/u.test(lastName) ||
      (middleName &&
        !/^[\p{L}\p{M}]+(?:[ '-’][\p{L}\p{M}]+)*$/u.test(middleName))
    ) {
      setError("Please enter valid names using letters, spaces, hyphens or apostrophes.");
      return;
    }

    if (isStudent && !form.academicYear) {
      setError("Please select your academic year.");
      return;
    }

    if (isStudent && !form.course.trim()) {
      setError("Please enter your course.");
      return;
    }

    if (
      isStudent &&
      form.course === "Other" &&
      !form.customCourse.trim()
    ) {
      setError("Please enter your custom course name.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updates: Record<string, string | null> = {
        first_name: firstName,
        middle_name: middleName || null,
        last_name: lastName,
        updated_at: new Date().toISOString(),
      };

      if (isStudent) {
        updates.academic_year = form.academicYear;
        updates.course = form.course.trim();

        updates.custom_course =
          form.course === "Other"
            ? form.customCourse.trim()
            : null;
      }

      const { data, error: updateError } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", user.id)
        .select("id")
        .single();

      if (updateError || !data) {
        throw new Error(
          updateError?.message || "Your profile could not be updated.",
        );
      }

      await refreshProfile();

      setEditing(false);
      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      console.error("CampusFlow profile update error:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  // ===================================================
  // LOADING / MISSING PROFILE
  // ===================================================

  if (!user || !profile) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center">
        <div className="text-center">
          <UserRound size={32} className="mx-auto text-slate-400" />

          <h2 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
            Profile unavailable
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Sign in again to view your CampusFlow profile.
          </p>
        </div>
      </div>
    );
  }

  // ===================================================
  // DERIVED PROFILE VALUES
  // ===================================================

  const fullName = [
    profile.first_name,
    profile.middle_name,
    profile.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  const displayName = fullName || "CampusFlow User";

  const initials = getInitials(displayName);

  const verificationStatus =
    profile.verification_status || "pending";

  const verificationLabel = formatStatus(verificationStatus);

  const isVerified = [
    "verified",
    "approved",
    "complete",
    "completed",
  ].includes(verificationStatus.toLowerCase());

  const isRejected = [
    "rejected",
    "declined",
  ].includes(verificationStatus.toLowerCase());

  const accountActive = profile.account_status === "active";

  const accountStatus = accountActive
    ? "Active"
    : formatStatus(profile.account_status);

  const roleLabel = profile.role
    .replaceAll("-", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

  const courseDisplay =
    profile.custom_course ||
    profile.course ||
    "Not provided";

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Link
              to={isStudent ? "/student/dashboard" : "/admin/overview"}
              className="transition hover:text-slate-700 dark:hover:text-white"
            >
              Dashboard
            </Link>

            <span>/</span>

            <span>My Profile</span>
          </div>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            My Profile
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            View and manage your CampusFlow account information.
          </p>
        </div>

        {!editing ? (
          <button
            type="button"
            onClick={() => {
              setEditing(true);
              setError("");
              setSuccess("");
            }}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#F36B21] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#DD5711]"
          >
            <Pencil size={15} />
            Edit profile
          </button>
        ) : (
          <button
            type="button"
            onClick={cancelEditing}
            disabled={saving}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#38302A] dark:bg-[#191613] dark:text-slate-300"
          >
            <X size={15} />
            Cancel editing
          </button>
        )}
      </div>

      {/* PROFILE HERO */}

      <section className="relative overflow-hidden rounded-3xl border border-[#F1DCCE] bg-gradient-to-br from-[#FFF0E5] via-[#FFF9F5] to-[#FFE7D7] p-6 dark:border-[#493020] dark:from-[#21160F] dark:via-[#191411] dark:to-[#2B1B11] sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-orange-500/[0.06]" />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#F36B21] text-2xl font-extrabold text-white shadow-lg dark:border-[#38302A]">
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={`${displayName} profile`}
                className="h-full w-full object-cover"
              />
            ) : (
              initials
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[1.6px] text-[#A84916] dark:text-orange-300">
              CAMPUSFLOW ACCOUNT
            </p>

            <h2 className="mt-1 break-words text-2xl font-extrabold tracking-tight text-[#29211D] dark:text-white">
              {displayName}
            </h2>

            <p className="mt-1 break-all text-sm text-[#80685B] dark:text-zinc-300">
              {user.email}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full border border-white/70 bg-white/70 px-3 py-1 text-[10px] font-bold text-[#79513A] dark:border-white/10 dark:bg-white/5 dark:text-zinc-200">
                {roleLabel}
              </span>

              {isStudent && profile.academic_year && (
                <span className="rounded-full border border-white/70 bg-white/70 px-3 py-1 text-[10px] font-bold text-[#79513A] dark:border-white/10 dark:bg-white/5 dark:text-zinc-200">
                  {profile.academic_year}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:items-end">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                isVerified
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  : isRejected
                    ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
              }`}
            >
              {isVerified ? (
                <CheckCircle2 size={13} />
              ) : isRejected ? (
                <AlertCircle size={13} />
              ) : (
                <Clock3 size={13} />
              )}

              {verificationLabel}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                accountActive
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              Account {accountStatus}
            </span>
          </div>
        </div>
      </section>

      {/* MESSAGES */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* PROFILE DETAILS */}

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-5 lg:grid-cols-[1.2fr_0.8fr]">

        {/* PERSONAL INFORMATION */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#292421] dark:bg-[#141416] sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF1E7] text-[#C95B1D] dark:bg-[#302014] dark:text-orange-300">
              <UserRound size={19} />
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Personal information
              </h3>

              <p className="text-[10px] text-slate-400">
                Your basic account details
              </p>
            </div>
          </div>

          {editing ? (
            <div className="space-y-4">
              {[
                {
                  key: "firstName" as const,
                  label: "First name",
                  required: true,
                },
                {
                  key: "middleName" as const,
                  label: "Middle name",
                  required: false,
                },
                {
                  key: "lastName" as const,
                  label: "Last name",
                  required: true,
                },
              ].map((field) => (
                <label key={field.key} className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {field.label}
                    {field.required && (
                      <span className="text-red-500"> *</span>
                    )}
                  </span>

                  <input
                    value={form[field.key]}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                    required={field.required}
                    maxLength={60}
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                  />
                </label>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoField
                label="First name"
                value={profile.first_name}
                icon={UserRound}
              />

              <InfoField
                label="Middle name"
                value={profile.middle_name}
                icon={UserRound}
              />

              <InfoField
                label="Last name"
                value={profile.last_name}
                icon={UserRound}
              />

              <InfoField
                label="Account role"
                value={roleLabel}
                icon={ShieldCheck}
              />
            </div>
          )}

          <div className="mt-5 border-t border-slate-100 pt-5 dark:border-[#292421]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <InfoField
                label="Email address"
                value={user.email}
                icon={Mail}
              />

              <InfoField
                label="Phone number"
                value={profile.phone}
                icon={Phone}
              />
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-50 p-3 dark:bg-[#171412]">
              <LockKeyhole
                size={15}
                className="mt-0.5 shrink-0 text-slate-400"
              />

              <p className="text-[10px] leading-relaxed text-slate-500">
                Email and phone are read-only here. Contact changes
                should be made through a verified update process.
              </p>
            </div>
          </div>
        </section>

        {/* ACADEMIC INFORMATION */}

        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#292421] dark:bg-[#141416] sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-[#251D32] dark:text-violet-300">
              <GraduationCap size={20} />
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Academic information
              </h3>

              <p className="text-[10px] text-slate-400">
                Your college details
              </p>
            </div>
          </div>

          {isStudent ? (
            editing ? (
              <div className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Academic year
                  </span>

                  <select
                    value={form.academicYear}
                    onChange={(event) =>
                      updateField("academicYear", event.target.value)
                    }
                    required
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                  >
                    <option value="">Select year</option>
                    <option value="FY">First Year (FY)</option>
                    <option value="SY">Second Year (SY)</option>
                    <option value="TY">Third Year (TY)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Course / Branch
                  </span>

                  <select
                    value={form.course}
                    onChange={(event) =>
                      updateField("course", event.target.value)
                    }
                    required
                    className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                  >
                    <option value="">Select course</option>
                    <option value="BMS">BMS</option>
                    <option value="BBA">BBA</option>
                    <option value="BCom">BCom</option>
                    <option value="BSc CS">BSc Computer Science</option>
                    <option value="BSc IT">BSc Information Technology</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                {form.course === "Other" && (
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Custom course name
                    </span>

                    <input
                      value={form.customCourse}
                      onChange={(event) =>
                        updateField("customCourse", event.target.value)
                      }
                      required
                      placeholder="Enter your course"
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#F36B21] dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <InfoField
                  label="Academic year"
                  value={profile.academic_year}
                  icon={CalendarDays}
                />

                <InfoField
                  label="Course / Branch"
                  value={courseDisplay}
                  icon={GraduationCap}
                />
              </div>
            )
          ) : (
            <div className="rounded-xl bg-slate-50 p-4 dark:bg-[#171412]">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Administrator account
              </p>

              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Academic information is not required for this account.
              </p>
            </div>
          )}

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-[#292421]">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Member since
            </p>

            <p className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {formatDate(profile.created_at)}
            </p>
          </div>
        </section>

        {/* SAVE ACTION */}

        {editing && (
          <div className="flex flex-wrap justify-end gap-2 lg:col-span-2">
            <button
              type="button"
              onClick={cancelEditing}
              disabled={saving}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#38302A] dark:bg-[#191613] dark:text-slate-300"
            >
              <X size={15} />
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#F36B21] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#DD5711] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}

              {saving ? "Saving changes..." : "Save changes"}
            </button>
          </div>
        )}
      </form>

      {/* VERIFICATION AND DOCUMENTS */}

      {isStudent && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#292421] dark:bg-[#141416] sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-[#172B22] dark:text-emerald-300">
              <ShieldCheck size={20} />
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Verification & documents
              </h3>

              <p className="text-[10px] text-slate-400">
                Your submitted registration documents
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <StatusCard
              title="Profile photograph"
              description="Photo submitted during registration"
              icon={Camera}
              status={
                profile.profile_photo_path
                  ? "complete"
                  : "missing"
              }
            />

            <StatusCard
              title="College identity card"
              description="College ID submitted for review"
              icon={CreditCard}
              status={
                profile.college_id_file_path
                  ? "complete"
                  : "missing"
              }
            />
          </div>

          <div
            className={`mt-4 flex items-start gap-2 rounded-xl p-3 ${
              isVerified
                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                : isRejected
                  ? "bg-red-50 text-red-800 dark:bg-red-950/30 dark:text-red-300"
                  : "bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
            }`}
          >
            {isVerified ? (
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            ) : isRejected ? (
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
            ) : (
              <Clock3 size={16} className="mt-0.5 shrink-0" />
            )}

            <div>
              <p className="text-xs font-bold">
                Verification: {verificationLabel}
              </p>

              <p className="mt-1 text-[10px] leading-relaxed">
                {profile.verification_reason ||
                  (isVerified
                    ? "Your submitted documents have been marked as verified."
                    : isRejected
                      ? "Please contact college administration for details about your verification."
                      : "Your documents are awaiting review by college administration.")}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ACCOUNT SECURITY */}

      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-[#292421] dark:bg-[#141416] sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-[#27272A] dark:text-slate-300">
            <LockKeyhole size={19} />
          </div>

          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Account security
            </p>

            <p className="mt-1 text-[10px] text-slate-400">
              Manage your account preferences and sign-in settings.
            </p>
          </div>
        </div>

        <Link
          to={isStudent ? "/student/settings" : "/admin/settings"}
          className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-[#38302A] dark:text-slate-300 dark:hover:bg-[#24201C]"
        >
          Open Settings
        </Link>
      </section>

      {/* BACK TO DASHBOARD */}

      <div className="pb-2">
        <Link
          to={isStudent ? "/student/dashboard" : "/admin/overview"}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft size={15} />
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}