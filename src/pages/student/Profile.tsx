
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";

import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Camera,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  CreditCard,
  LoaderCircle,
  LockKeyhole,
  Pencil,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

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

function InfoRow({
  label,
  value,
}: {
  label: string;
  value?: string | null;
}) {
  return (
    <div className="grid grid-cols-[minmax(105px,0.8fr)_minmax(0,1.2fr)] items-center gap-3 border-b border-slate-100 py-4 last:border-0 dark:border-[#292D35] sm:grid-cols-[145px_minmax(0,1fr)] sm:gap-5">
      <p className="text-xs font-medium text-slate-400 sm:text-sm">
        {label}
      </p>

      <p className="min-w-0 break-words text-sm font-semibold text-slate-700 dark:text-slate-200">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function SectionHeading({
  title,
  subtitle,
  icon: Icon,
}: {
  title: string;
  subtitle: string;
  icon: typeof UserRound;
}) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#D96A2B] dark:bg-[#302116] dark:text-orange-300">
        <Icon size={19} />
      </div>

      <div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
          {title}
        </h3>

        <p className="mt-0.5 text-[10px] text-slate-400">
          {subtitle}
        </p>
      </div>
    </div>
  );
}

function DocumentRow({
  title,
  description,
  uploaded,
  icon: Icon,
}: {
  title: string;
  description: string;
  uploaded: boolean;
  icon: typeof Camera;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-[#292D35] dark:bg-[#191C22]">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          uploaded
            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300"
            : "bg-slate-100 text-slate-500 dark:bg-[#292D35] dark:text-slate-400"
        }`}
      >
        <Icon size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
          {title}
        </p>

        <p className="mt-1 text-[10px] text-slate-400">
          {description}
        </p>
      </div>

      <span
        className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-bold ${
          uploaded
            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
            : "bg-slate-100 text-slate-500 dark:bg-[#292D35] dark:text-slate-400"
        }`}
      >
        {uploaded ? "Uploaded" : "Missing"}
      </span>
    </div>
  );
}

export default function Profile() {
  const { user, profile, refreshProfile } = useAuth();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [photoUrl, setPhotoUrl] = useState("");
  const [form, setForm] = useState<ProfileForm>(initialForm);

  const [snnCopied, setSnnCopied] = useState(false);

  const isStudent = profile?.role === "student";

  // Initialize editable profile fields.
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

  // Load the private profile photograph.
  useEffect(() => {
    let active = true;

    async function loadProfilePhoto() {
      const path = profile?.profile_photo_path;

      if (!path) {
        setPhotoUrl("");
        return;
      }

      const { data, error: photoError } = await supabase.storage
        .from("student-documents")
        .createSignedUrl(path, 60 * 60);

      if (!active) return;

      if (photoError) {
        console.error(
          "Unable to load profile photograph:",
          photoError,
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

  // Copy the permanent Student Navigation Number.
  async function handleCopySnn() {
    const snn = profile?.student_navigation_number;

    if (!snn) return;

    try {
      await navigator.clipboard.writeText(snn);

      setSnnCopied(true);

      window.setTimeout(() => {
        setSnnCopied(false);
      }, 2000);
    } catch (copyError) {
      console.error(
        "Unable to copy Student Navigation Number:",
        copyError,
      );

      setError(
        "Unable to copy your SNN. Please copy it manually.",
      );
    }
  }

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

  // Save changes to Supabase.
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

    const validName =
      /^[\p{L}\p{M}]+(?:[ '-’][\p{L}\p{M}]+)*$/u;

    if (
      !validName.test(firstName) ||
      !validName.test(lastName) ||
      (middleName && !validName.test(middleName))
    ) {
      setError(
        "Please enter valid names using letters, spaces, hyphens or apostrophes.",
      );
      return;
    }

    if (isStudent && !form.academicYear) {
      setError("Please select your academic year.");
      return;
    }

    if (isStudent && !form.course.trim()) {
      setError("Please select your course.");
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

  // Handle an unavailable profile.
  if (!user || !profile) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center px-4">
        <div className="text-center">
          <UserRound
            size={34}
            className="mx-auto text-slate-400"
          />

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

  // Profile values.
  const fullName = [
    profile.first_name,
    profile.middle_name,
    profile.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  const displayName = fullName || "CampusFlow User";
  const initials = getInitials(displayName);

  const verificationStatus = profile.verification_status || "pending";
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

  const dashboardPath = isStudent
    ? "/student/dashboard"
    : "/admin/overview";

  return (
    <div className="mx-auto w-full max-w-none px-0 pb-5 sm:max-w-[1180px] sm:px-3 lg:px-5 xl:px-8">

      {/* PAGE INTRO */}
      <div className="mb-6 px-2 text-center sm:mb-7 sm:px-0">
        <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#F36B21]">
          CAMPUSFLOW ACCOUNT
        </p>

        <p className="mt-2 text-sm text-slate-500">
          Manage your personal and academic information.
        </p>
      </div>

      {/* ERROR AND SUCCESS MESSAGES */}
      <div className="mx-auto mb-4 w-full space-y-3 px-1 sm:px-0">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300"
          >
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}
      </div>

      {/* MAIN PROFILE CARD */}
      <section className="mx-auto w-full max-w-none overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-[0_12px_45px_rgba(15,23,42,0.05)] dark:border-[#292D35] dark:bg-[#141619] dark:shadow-none sm:max-w-[1180px] sm:rounded-[24px]">

        {/* PREMIUM COVER */}
        <div className="relative h-32 overflow-hidden sm:h-40 lg:h-44">
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(115deg, #101827 0%, #172554 48%, #103344 100%)",
            }}
          />

          {/* Blue glow */}
          <div className="absolute -left-12 -top-28 h-72 w-72 rounded-full border-[32px] border-blue-400/[0.07]" />

          {/* Teal glow */}
          <div className="absolute -right-12 -top-32 h-80 w-80 rounded-full border-[38px] border-cyan-300/[0.07]" />

          {/* Orange accent */}
          <div className="absolute bottom-[-95px] left-[42%] h-56 w-56 rounded-full border-[26px] border-orange-500/[0.10]" />

          {/* Soft light effects */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/[0.08] via-transparent to-cyan-400/[0.08]" />

          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-300/30 to-transparent" />
        </div>

        {/* PROFILE HERO */}
        <div className="relative px-3 pb-6 sm:px-8 sm:pb-7 lg:px-12">

          {/* AVATAR */}
          <div className="relative -mt-[52px] flex justify-center sm:-mt-[58px]">
            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-[5px] border-white bg-[#F36B21] text-2xl font-extrabold text-white shadow-lg dark:border-[#141619] sm:h-32 sm:w-32">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={`${displayName} profile`}
                  className="h-full w-full object-cover"
                  onError={() => setPhotoUrl("")}
                />
              ) : (
                initials
              )}
            </div>
          </div>

          {/* CENTERED IDENTITY */}
          <div className="mt-4 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <h2 className="max-w-full break-words text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {displayName}
              </h2>

              {isStudent && isVerified && (
                <span
                  title="Verified CampusFlow student"
                  aria-label="Verified student"
                  className="inline-flex shrink-0 items-center"
                >
                  <BadgeCheck
                    size={25}
                    className="fill-[#1D9BF0] text-white"
                    strokeWidth={2.4}
                  />
                </span>
              )}
            </div>

            <p className="mt-1 break-all text-sm text-slate-400">
              {user.email}
            </p>

            {/* PROFILE BADGES */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-[10px] font-bold text-slate-600 dark:border-[#383D47] dark:bg-[#20242B] dark:text-slate-300">
                {roleLabel}
              </span>

              {isStudent && profile.academic_year && (
                <span className="rounded-full border border-violet-100 bg-violet-50 px-3 py-1.5 text-[10px] font-bold text-violet-700 dark:border-violet-900/40 dark:bg-violet-950/30 dark:text-violet-300">
                  {profile.academic_year}
                </span>
              )}

              {isStudent && (
                <span
                  className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
                    isVerified
                      ? "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                      : isRejected
                        ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                  }`}
                >
                  {verificationLabel}
                </span>
              )}
            </div>

            {/* STUDENT NAVIGATION NUMBER */}
            {isStudent && (
              <div className="mx-auto mt-5 w-full max-w-none rounded-2xl border border-orange-200 bg-orange-50/70 p-4 dark:border-orange-900/40 dark:bg-orange-950/20 sm:max-w-md">
                <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-orange-600 dark:text-orange-400">
                  Student Navigation Number
                </p>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                  <p className="min-w-0 break-all font-mono text-sm font-bold tracking-wide text-slate-900 dark:text-white sm:text-base">
                    {profile.student_navigation_number || "Not assigned"}
                  </p>

                  {profile.student_navigation_number && (
                    <button
                      type="button"
                      onClick={handleCopySnn}
                      className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl border border-orange-200 bg-white px-3 text-xs font-bold text-orange-700 transition hover:bg-orange-100 dark:border-orange-900/50 dark:bg-[#20242B] dark:text-orange-300 dark:hover:bg-orange-950/40"
                      aria-label="Copy Student Navigation Number"
                    >
                      {snnCopied ? (
                        <>
                          <Check size={14} />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy size={14} />
                          Copy
                        </>
                      )}
                    </button>
                  )}
                </div>

                <p className="mt-2 text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Your permanent CampusFlow student identifier. Keep it for
                  future academic services and student activities.
                </p>
              </div>
            )}

            {/* EDIT PROFILE */}
            <div className="mt-5 flex justify-center">
              {!editing ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(true);
                    setError("");
                    setSuccess("");
                  }}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#F36B21] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#DD5711] focus:outline-none focus:ring-4 focus:ring-orange-500/20"
                >
                  <Pencil size={14} />
                  Edit profile
                </button>
              ) : (
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#383D47] dark:bg-[#20242B] dark:text-slate-300"
                >
                  <X size={14} />
                  Cancel editing
                </button>
              )}
            </div>
          </div>

          {/* SEPARATOR */}
          <div className="my-8 border-t border-slate-100 dark:border-[#292D35]" />

          {/* EXTENDED INFORMATION */}
          <form onSubmit={handleSave}>
            <div className="grid grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2">

              {/* PERSONAL INFORMATION */}
              <section className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/50 p-4 sm:p-6 dark:border-[#292D35] dark:bg-[#191C22]">
                <SectionHeading
                  title="Personal information"
                  subtitle="Your basic account details"
                  icon={UserRound}
                />

                {editing ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                          autoComplete="off"
                          className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#383D47] dark:bg-[#141619] dark:text-white"
                        />
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-[#292D35]">
                    <InfoRow
                      label="First name"
                      value={profile.first_name}
                    />

                    <InfoRow
                      label="Middle name"
                      value={profile.middle_name}
                    />

                    <InfoRow
                      label="Last name"
                      value={profile.last_name}
                    />
                  </div>
                )}

                {/* CONTACT INFORMATION */}
                <div className="mt-5 border-t border-slate-200 pt-5 dark:border-[#292D35]">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-[1.4px] text-slate-400">
                    Contact information
                  </p>

                  <div className="divide-y divide-slate-100 dark:divide-[#292D35]">
                    <InfoRow
                      label="Email address"
                      value={user.email}
                    />

                    <InfoRow
                      label="Phone number"
                      value={profile.phone}
                    />
                  </div>

                  {editing && (
                    <div className="mt-3 flex items-start gap-2 rounded-xl bg-white p-3 dark:bg-[#141619]">
                      <LockKeyhole
                        size={14}
                        className="mt-0.5 shrink-0 text-slate-400"
                      />

                      <p className="text-[10px] leading-relaxed text-slate-500">
                        Email and phone are read-only. Contact changes
                        must go through a verified update process.
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {/* ACADEMIC AND ACCOUNT INFORMATION */}
              <section className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/50 p-4 sm:p-6 dark:border-[#292D35] dark:bg-[#191C22]">
                <SectionHeading
                  title="Academic information"
                  subtitle="Your college and account details"
                  icon={ShieldCheck}
                />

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
                          className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-[#F36B21] dark:border-[#383D47] dark:bg-[#141619] dark:text-white"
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
                          className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-[#F36B21] dark:border-[#383D47] dark:bg-[#141619] dark:text-white"
                        >
                          <option value="">Select course</option>
                          <option value="BMS">BMS</option>
                          <option value="BBA">BBA</option>
                          <option value="BCom">BCom</option>
                          <option value="BSc CS">
                            BSc Computer Science
                          </option>
                          <option value="BSc IT">
                            BSc Information Technology
                          </option>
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
                            maxLength={100}
                            placeholder="Enter your course"
                            className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#F36B21] dark:border-[#383D47] dark:bg-[#141619] dark:text-white"
                          />
                        </label>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-[#292D35]">
                      <InfoRow
                        label="Academic year"
                        value={profile.academic_year}
                      />

                      <InfoRow
                        label="Course / Branch"
                        value={courseDisplay}
                      />

                      <InfoRow
                        label="Account role"
                        value={roleLabel}
                      />

                      <InfoRow
                        label="Member since"
                        value={formatDate(profile.created_at)}
                      />
                    </div>
                  )
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-[#292D35]">
                    <InfoRow
                      label="Account role"
                      value={roleLabel}
                    />

                    <InfoRow
                      label="Member since"
                      value={formatDate(profile.created_at)}
                    />
                  </div>
                )}

                {/* ACCOUNT STATUS */}
                <div className="mt-5 border-t border-slate-200 pt-5 dark:border-[#292D35]">
                  <p className="mb-3 text-[10px] font-bold uppercase tracking-[1.4px] text-slate-400">
                    Account status
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-bold ${
                        accountActive
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      Account {accountStatus}
                    </span>

                    {isStudent && isVerified && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                        <BadgeCheck size={13} />
                        Verified student
                      </span>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* SAVE ACTIONS */}
            {editing && (
              <div className="mt-5 flex flex-col-reverse gap-2 border-t border-slate-100 pt-5 dark:border-[#292D35] sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50 dark:border-[#383D47] dark:text-slate-300 dark:hover:bg-[#20242B]"
                >
                  <X size={15} />
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#F36B21] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#DD5711] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={15} className="animate-spin" />
                  ) : (
                    <Save size={15} />
                  )}

                  {saving ? "Saving changes..." : "Save changes"}
                </button>
              </div>
            )}
          </form>
        </div>
      </section>

      {/* VERIFICATION AND DOCUMENTS */}
      {isStudent && (
        <section className="mx-auto mt-5 w-full max-w-none rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-[#292D35] dark:bg-[#141619] sm:max-w-[1180px] sm:p-7">
          <SectionHeading
            title="Verification & documents"
            subtitle="Your submitted registration documents"
            icon={ShieldCheck}
          />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <DocumentRow
              title="Profile photograph"
              description="Photo submitted during registration"
              icon={Camera}
              uploaded={Boolean(profile.profile_photo_path)}
            />

            <DocumentRow
              title="College identity card"
              description="College ID submitted for review"
              icon={CreditCard}
              uploaded={Boolean(profile.college_id_file_path)}
            />
          </div>

          {/* VERIFICATION RESULT */}
          <div
            className={`mt-4 flex items-start gap-3 rounded-xl p-4 ${
              isVerified
                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                : isRejected
                  ? "bg-red-50 text-red-800 dark:bg-red-950/30 dark:text-red-300"
                  : "bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
            }`}
          >
            {isVerified ? (
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            ) : isRejected ? (
              <AlertCircle size={17} className="mt-0.5 shrink-0" />
            ) : (
              <Clock3 size={17} className="mt-0.5 shrink-0" />
            )}

            <div>
              <p className="text-xs font-bold">
                Verification: {verificationLabel}
              </p>

              <p className="mt-1 text-[10px] leading-relaxed">
                {profile.verification_reason ||
                  (isVerified
                    ? "Your submitted documents have been verified by college administration."
                    : isRejected
                      ? "Your submitted documents were not approved. Please follow the instructions from college administration."
                      : "Your documents are awaiting review by college administration.")}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* ACCOUNT SECURITY */}
      <section className="mx-auto mt-5 flex w-full max-w-none flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-[#292D35] dark:bg-[#141619] sm:max-w-[1180px] sm:flex-row sm:items-center sm:justify-between sm:p-7">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-[#292D35] dark:text-slate-300">
            <LockKeyhole size={18} />
          </div>

          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Account security
            </p>

            <p className="mt-1 text-[10px] text-slate-400">
              Manage your password and account preferences.
            </p>
          </div>
        </div>

        <Link
          to={isStudent ? "/student/settings" : "/admin/settings"}
          className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-[#383D47] dark:text-slate-300 dark:hover:bg-[#20242B]"
        >
          Open Settings
        </Link>
      </section>

      {/* BACK TO DASHBOARD */}
      <div className="mx-auto mt-6 w-full max-w-none pb-3 sm:max-w-[1180px]">
        <Link
          to={dashboardPath}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft size={15} />
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
