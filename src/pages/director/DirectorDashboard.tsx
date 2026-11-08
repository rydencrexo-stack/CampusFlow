import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileCheck2,
  GraduationCap,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../lib/supabase";

// =====================================================
// TYPES
// =====================================================

type AccountFilter =
  | "all"
  | "students"
  | "admins"
  | "active"
  | "attention";

interface DirectorAccount {
  id: string;
  username: string | null;
  email: string | null;

  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;

  phone: string | null;
  roll_number: string | null;

  role: string;
  academic_year: string | null;
  course: string | null;
  custom_course: string | null;

  account_status: string | null;
  verification_status: string | null;
  verification_reason: string | null;

  profile_photo_uploaded: boolean;
  college_id_uploaded: boolean;

  created_at: string | null;
  updated_at: string | null;
  last_seen: string | null;
}

interface DirectoryResponse {
  accounts?: DirectorAccount[];
  total?: number;
  page?: number;
  page_size?: number;
  total_pages?: number;
}

interface DirectorOverview {
  total_accounts: number;
  students: number;
  staff_accounts: number;
  active_accounts: number;
  restricted_accounts: number;
  verified_accounts: number;
  pending_verification: number;
  new_accounts_7d: number;
  seen_last_24h: number;
}

interface AccountDocumentPaths {
  profile_photo_path: string | null;
  college_id_file_path: string | null;
}

interface AccountDocumentPreview {
  profilePhotoUrl: string | null;
  collegeIdUrl: string | null;
}

interface ZoomedDocument {
  title: string;
  url: string;
}

interface Feedback {
  type: "success" | "error";
  message: string;
}

// =====================================================
// CONSTANTS
// =====================================================

const PAGE_SIZE_OPTIONS = [20, 50, 100];

const EMPTY_OVERVIEW: DirectorOverview = {
  total_accounts: 0,
  students: 0,
  staff_accounts: 0,
  active_accounts: 0,
  restricted_accounts: 0,
  verified_accounts: 0,
  pending_verification: 0,
  new_accounts_7d: 0,
  seen_last_24h: 0,
};

// =====================================================
// HELPERS
// =====================================================

function getFullName(account: DirectorAccount): string {
  const name = [
    account.first_name,
    account.middle_name,
    account.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    name ||
    account.username ||
    account.email ||
    "CampusFlow User"
  );
}

function getInitials(account: DirectorAccount): string {
  return (
    getFullName(account)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "CF"
  );
}

function getAvatarColor(id: string): string {
  const colors = [
    "#315C67",
    "#78553D",
    "#66558B",
    "#3D7359",
    "#94613E",
    "#455F91",
    "#8B536B",
  ];

  const index = id
    .split("")
    .reduce(
      (total, character) =>
        total + character.charCodeAt(0),
      0
    );

  return colors[index % colors.length];
}

function formatDate(value: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatRole(role: string): string {
  return role
    .split("-")
    .map(
      (part) =>
        part.charAt(0).toUpperCase() + part.slice(1)
    )
    .join(" ");
}

function isVerified(status: string | null): boolean {
  return [
    "verified",
    "approved",
    "complete",
    "completed",
  ].includes((status || "").toLowerCase());
}

function displayValue(
  value: string | null | undefined
): string {
  return value?.trim() || "Not provided";
}

// =====================================================
// STATUS BADGE
// =====================================================

function StatusBadge({
  status,
}: {
  status: string | null;
}) {
  const active = status?.toLowerCase() === "active";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
        active
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
          : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-red-500"
        }`}
      />

      {status || "Unknown"}
    </span>
  );
}

// =====================================================
// VERIFICATION BADGE
// =====================================================

function VerificationBadge({
  status,
}: {
  status: string | null;
}) {
  const verified = isVerified(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${
        verified
          ? "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
          : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
      }`}
    >
      {verified ? (
        <BadgeCheck size={12} />
      ) : (
        <AlertTriangle size={12} />
      )}

      {status || "Pending"}
    </span>
  );
}

// =====================================================
// STAT CARD
// =====================================================

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: number;
  description: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-[#303036] dark:bg-[#141416]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#85766B] dark:text-slate-400">
            {title}
          </p>

          <p className="mt-3 text-3xl font-extrabold text-[#382A22] dark:text-white">
            {value.toLocaleString("en-IN")}
          </p>

          <p className="mt-1 text-[10px] text-[#9A897C] dark:text-slate-500">
            {description}
          </p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F3E5D7] text-[#A85E32] dark:bg-[#302116] dark:text-orange-300">
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

// =====================================================
// DETAIL ROW
// =====================================================

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-[#E9DBCE] py-3 last:border-0 dark:border-[#303036] sm:flex-row sm:items-start sm:justify-between sm:gap-5">
      <span className="shrink-0 text-xs text-[#85766B] dark:text-slate-400">
        {label}
      </span>

      <span className="break-all text-xs font-semibold text-[#382A22] dark:text-slate-200 sm:text-right">
        {value}
      </span>
    </div>
  );
}

// =====================================================
// DOCUMENT PREVIEW CARD
// =====================================================

function DocumentPreviewCard({
  title,
  url,
  loading,
  onZoom,
}: {
  title: string;
  url: string | null;
  loading: boolean;
  onZoom: (document: ZoomedDocument) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E9DBCE] bg-white/60 dark:border-[#303036] dark:bg-[#202024]">
      <div className="flex items-center justify-between border-b border-[#E9DBCE] p-3 dark:border-[#303036]">
        <span className="text-xs font-bold text-[#382A22] dark:text-white">
          {title}
        </span>

        {loading ? (
          <RefreshCw
            size={14}
            className="animate-spin text-[#A85E32]"
          />
        ) : url ? (
          <BadgeCheck
            size={15}
            className="text-emerald-500"
          />
        ) : (
          <AlertTriangle
            size={15}
            className="text-amber-500"
          />
        )}
      </div>

      <div className="flex aspect-[4/3] items-center justify-center bg-[#F3EAE1] p-3 dark:bg-[#18181B]">
        {loading ? (
          <div className="h-full w-full animate-pulse rounded-lg bg-[#E5D8CC] dark:bg-[#27272A]" />
        ) : url ? (
          <button
            type="button"
            onClick={() =>
              onZoom({
                title,
                url,
              })
            }
            className="group relative flex h-full w-full items-center justify-center"
            aria-label={`Enlarge ${title}`}
          >
            <img
              src={url}
              alt={title}
              className="h-full w-full rounded-lg object-contain"
            />

            <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-black/0 text-xs font-bold text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
              Click to enlarge
            </span>
          </button>
        ) : (
          <div className="px-3 text-center">
            <FileCheck2
              size={30}
              className="mx-auto text-[#A58D7C]"
            />

            <p className="mt-2 text-xs text-[#85766B] dark:text-slate-400">
              Document not uploaded
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// =====================================================
// ACCOUNT CARD
// =====================================================

function AccountCard({
  account,
  onSelect,
}: {
  account: DirectorAccount;
  onSelect: (account: DirectorAccount) => void;
}) {
  function handleKeyDown(
    event: React.KeyboardEvent<HTMLElement>
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(account);
    }
  }

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onSelect(account)}
      onKeyDown={handleKeyDown}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#C9A68D] hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-[#B96F3E] dark:border-[#303036] dark:bg-[#141416] dark:hover:border-[#615044]"
    >
      {/* COVER */}

      <div className="relative h-28 overflow-hidden bg-gradient-to-br from-[#263F56] via-[#315C67] to-[#527A76]">
        <div className="absolute -right-8 -top-12 h-36 w-36 rounded-full border border-white/10" />

        <div className="absolute -right-2 -top-5 h-28 w-28 rounded-full border border-white/10" />

        <div className="absolute left-5 top-4 flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[1.5px] text-white backdrop-blur-sm">
          <ShieldCheck size={12} />
          CampusFlow Account
        </div>

        <span className="absolute bottom-4 right-5 text-[9px] font-bold uppercase tracking-[1.5px] text-white/70">
          {formatRole(account.role)}
        </span>

        <div
          className="absolute -bottom-8 left-5 flex h-[68px] w-[68px] items-center justify-center rounded-2xl border-4 border-[#FFF9F2] text-xl font-extrabold text-white shadow-lg dark:border-[#141416]"
          style={{
            backgroundColor: getAvatarColor(account.id),
          }}
        >
          {getInitials(account)}
        </div>
      </div>

      {/* CARD BODY */}

      <div className="flex flex-1 flex-col px-5 pb-5 pt-12">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words text-base font-extrabold text-[#382A22] dark:text-white">
              {getFullName(account)}
            </h3>

            {isVerified(account.verification_status) && (
              <BadgeCheck
                size={17}
                className="shrink-0 text-blue-500"
              />
            )}
          </div>

          <p className="mt-1 break-all text-xs text-[#85766B] dark:text-slate-400">
            @{account.username || "no-username"}
          </p>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-[#F8F0E8] p-3 dark:bg-[#202024]">
          <Mail
            size={15}
            className="mt-0.5 shrink-0 text-[#A85E32] dark:text-orange-300"
          />

          <p className="break-all text-xs text-[#604735] dark:text-slate-300">
            {account.email || "No email available"}
          </p>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <StatusBadge status={account.account_status} />

          <VerificationBadge
            status={account.verification_status}
          />
        </div>

        <div className="mt-5 space-y-3 border-t border-[#E9DBCE] pt-4 dark:border-[#303036]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#85766B] dark:text-slate-400">
              Role
            </span>

            <span className="text-right text-[11px] font-semibold text-[#382A22] dark:text-white">
              {formatRole(account.role)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#85766B] dark:text-slate-400">
              Course
            </span>

            <span className="text-right text-[11px] font-semibold text-[#382A22] dark:text-white">
              {account.course || "Not provided"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#85766B] dark:text-slate-400">
              Registered
            </span>

            <span className="text-right text-[11px] font-semibold text-[#382A22] dark:text-white">
              {formatDate(account.created_at)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#85766B] dark:text-slate-400">
              Profile photo
            </span>

            <span className="text-[11px] font-semibold text-[#382A22] dark:text-white">
              {account.profile_photo_uploaded
                ? "Uploaded"
                : "Missing"}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#85766B] dark:text-slate-400">
              College ID
            </span>

            <span className="text-[11px] font-semibold text-[#382A22] dark:text-white">
              {account.college_id_uploaded
                ? "Uploaded"
                : "Missing"}
            </span>
          </div>
        </div>

        <div className="mt-auto pt-5">
          <div className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#263F56] px-4 py-3 text-xs font-bold text-white transition group-hover:bg-[#315C67]">
            View Account Details
            <ChevronRight size={15} />
          </div>

          <p className="mt-2 text-center text-[9px] text-[#9A897C] dark:text-slate-500">
            Select to preview full profile and documents
          </p>
        </div>
      </div>
    </article>
  );
}

// =====================================================
// ACCOUNT DETAILS MODAL
// =====================================================

function AccountDetailsModal({
  account,
  onClose,
  onResetPassword,
  resetting,
}: {
  account: DirectorAccount;
  onClose: () => void;
  onResetPassword: (account: DirectorAccount) => void;
  resetting: boolean;
}) {
  // ---------------------------------------------------
  // DOCUMENT STATES
  // ---------------------------------------------------

  const [documents, setDocuments] =
    useState<AccountDocumentPreview>({
      profilePhotoUrl: null,
      collegeIdUrl: null,
    });

  const [documentsLoading, setDocumentsLoading] =
    useState(true);

  const [documentsError, setDocumentsError] =
    useState("");

  const [zoomedDocument, setZoomedDocument] =
    useState<ZoomedDocument | null>(null);

  // ---------------------------------------------------
  // LOAD PRIVATE DOCUMENTS
  // ---------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    async function loadDocuments() {
      setDocumentsLoading(true);
      setDocumentsError("");

      setDocuments({
        profilePhotoUrl: null,
        collegeIdUrl: null,
      });

      try {
        const { data, error } = await supabase.rpc(
          "director_get_account_documents",
          {
            p_user_id: account.id,
          }
        );

        if (error) {
          throw error;
        }

        const paths =
          data as unknown as AccountDocumentPaths | null;

        if (!paths) {
          throw new Error(
            "Document information was not returned."
          );
        }

        async function getSignedUrl(
          path: string | null
        ): Promise<string | null> {
          if (!path) return null;

          const { data: fileData, error: fileError } =
            await supabase.storage
              .from("student-documents")
              .createSignedUrl(path, 600);

          if (fileError) {
            throw fileError;
          }

          return fileData.signedUrl;
        }

        const [
          profilePhotoUrl,
          collegeIdUrl,
        ] = await Promise.all([
          getSignedUrl(paths.profile_photo_path),
          getSignedUrl(paths.college_id_file_path),
        ]);

        if (!cancelled) {
          setDocuments({
            profilePhotoUrl,
            collegeIdUrl,
          });
        }
      } catch (error) {
        console.error(
          "Director document preview error:",
          error
        );

        if (!cancelled) {
          setDocumentsError(
            error instanceof Error
              ? error.message
              : "Unable to load student documents."
          );
        }
      } finally {
        if (!cancelled) {
          setDocumentsLoading(false);
        }
      }
    }

    void loadDocuments();

    return () => {
      cancelled = true;
    };
  }, [account.id]);

  // ---------------------------------------------------
  // ESCAPE KEY HANDLING
  // ---------------------------------------------------

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;

      if (zoomedDocument) {
        setZoomedDocument(null);
      } else {
        onClose();
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [onClose, zoomedDocument]);

  // ===================================================
  // RENDER MODAL
  // ===================================================

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-details-title"
        onClick={(event) => event.stopPropagation()}
        className="my-auto max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-[#E9DBCE] bg-[#FFF9F2] shadow-2xl dark:border-[#303036] dark:bg-[#141416]"
      >
        {/* MODAL HEADER */}

        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#E9DBCE] bg-[#FFF9F2]/95 px-5 py-4 backdrop-blur dark:border-[#303036] dark:bg-[#141416]/95 sm:px-7">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[1.6px] text-[#A85E32] dark:text-orange-300">
              Director Account Preview
            </p>

            <h2
              id="account-details-title"
              className="mt-1 text-lg font-extrabold text-[#382A22] dark:text-white"
            >
              Account Details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close account details"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5D8CC] text-[#604735] transition hover:bg-[#F3EAE1] dark:border-[#303036] dark:text-slate-300 dark:hover:bg-[#202024]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 sm:p-7">

          {/* PROFILE SUMMARY */}

          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl text-2xl font-extrabold text-white shadow-md"
              style={{
                backgroundColor: getAvatarColor(account.id),
              }}
            >
              {getInitials(account)}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="break-words text-xl font-extrabold text-[#382A22] dark:text-white">
                  {getFullName(account)}
                </h3>

                {isVerified(account.verification_status) && (
                  <BadgeCheck
                    size={19}
                    className="text-blue-500"
                  />
                )}
              </div>

              <p className="mt-1 break-all text-sm text-[#85766B] dark:text-slate-400">
                {account.email || "No email"}
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <StatusBadge status={account.account_status} />

                <VerificationBadge
                  status={account.verification_status}
                />
              </div>
            </div>
          </div>

          {/* =================================================
              UPLOADED STUDENT DOCUMENTS
          ================================================= */}

          <section className="mt-8">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-extrabold text-[#382A22] dark:text-white">
                  Uploaded Student Documents
                </h4>

                <p className="mt-1 text-[10px] text-[#85766B] dark:text-slate-400">
                  Original documents submitted during registration.
                </p>
              </div>

              <FileCheck2
                size={19}
                className="text-[#A85E32]"
              />
            </div>

            {documentsError && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                {documentsError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DocumentPreviewCard
                title="Profile Photograph"
                url={documents.profilePhotoUrl}
                loading={documentsLoading}
                onZoom={setZoomedDocument}
              />

              <DocumentPreviewCard
                title="College ID Card"
                url={documents.collegeIdUrl}
                loading={documentsLoading}
                onZoom={setZoomedDocument}
              />
            </div>

            <p className="mt-3 text-[10px] leading-relaxed text-[#9A897C] dark:text-slate-500">
              Select a document to enlarge it. Secure preview links
              expire after 10 minutes.
            </p>
          </section>

          {/* PERSONAL INFORMATION */}

          <section className="mt-8">
            <div className="mb-2 flex items-center gap-2">
              <Users
                size={16}
                className="text-[#A85E32]"
              />

              <h4 className="text-sm font-extrabold text-[#382A22] dark:text-white">
                Personal Information
              </h4>
            </div>

            <div className="rounded-2xl border border-[#E9DBCE] bg-white/50 px-4 dark:border-[#303036] dark:bg-[#202024]/50">
              <DetailRow
                label="First name"
                value={displayValue(account.first_name)}
              />

              <DetailRow
                label="Middle name"
                value={displayValue(account.middle_name)}
              />

              <DetailRow
                label="Last name"
                value={displayValue(account.last_name)}
              />

              <DetailRow
                label="Username"
                value={displayValue(account.username)}
              />

              <DetailRow
                label="Email address"
                value={displayValue(account.email)}
              />

              <DetailRow
                label="Phone number"
                value={displayValue(account.phone)}
              />

              <DetailRow
                label="Account UUID"
                value={account.id}
              />
            </div>
          </section>

          {/* ACADEMIC INFORMATION */}

          <section className="mt-7">
            <div className="mb-2 flex items-center gap-2">
              <GraduationCap
                size={17}
                className="text-[#A85E32]"
              />

              <h4 className="text-sm font-extrabold text-[#382A22] dark:text-white">
                Academic Information
              </h4>
            </div>

            <div className="rounded-2xl border border-[#E9DBCE] bg-white/50 px-4 dark:border-[#303036] dark:bg-[#202024]/50">
              <DetailRow
                label="Roll number"
                value={displayValue(account.roll_number)}
              />

              <DetailRow
                label="Academic year"
                value={displayValue(account.academic_year)}
              />

              <DetailRow
                label="Course"
                value={displayValue(account.course)}
              />

              <DetailRow
                label="Custom course"
                value={displayValue(account.custom_course)}
              />

              <DetailRow
                label="Role"
                value={formatRole(account.role)}
              />
            </div>
          </section>

          {/* VERIFICATION INFORMATION */}

          <section className="mt-7">
            <div className="mb-2 flex items-center gap-2">
              <FileCheck2
                size={17}
                className="text-[#A85E32]"
              />

              <h4 className="text-sm font-extrabold text-[#382A22] dark:text-white">
                Verification Information
              </h4>
            </div>

            <div className="rounded-2xl border border-[#E9DBCE] bg-white/50 px-4 dark:border-[#303036] dark:bg-[#202024]/50">
              <DetailRow
                label="Verification status"
                value={displayValue(account.verification_status)}
              />

              <DetailRow
                label="Profile photograph uploaded"
                value={
                  account.profile_photo_uploaded
                    ? "Yes"
                    : "No"
                }
              />

              <DetailRow
                label="College ID uploaded"
                value={
                  account.college_id_uploaded
                    ? "Yes"
                    : "No"
                }
              />

              <DetailRow
                label="Verification / rejection reason"
                value={displayValue(account.verification_reason)}
              />

              <DetailRow
                label="Account status"
                value={displayValue(account.account_status)}
              />
            </div>
          </section>

          {/* ACCOUNT ACTIVITY */}

          <section className="mt-7">
            <div className="mb-2 flex items-center gap-2">
              <Activity
                size={17}
                className="text-[#A85E32]"
              />

              <h4 className="text-sm font-extrabold text-[#382A22] dark:text-white">
                Account Activity
              </h4>
            </div>

            <div className="rounded-2xl border border-[#E9DBCE] bg-white/50 px-4 dark:border-[#303036] dark:bg-[#202024]/50">
              <DetailRow
                label="Account registered"
                value={formatDateTime(account.created_at)}
              />

              <DetailRow
                label="Last profile update"
                value={formatDateTime(account.updated_at)}
              />

              <DetailRow
                label="Last seen"
                value={formatDateTime(account.last_seen)}
              />
            </div>
          </section>

          {/* ACTIONS */}

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => onResetPassword(account)}
              disabled={resetting || !account.email}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#263F56] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#315C67] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resetting ? (
                <RefreshCw
                  size={15}
                  className="animate-spin"
                />
              ) : (
                <KeyRound size={15} />
              )}

              {resetting
                ? "Sending recovery email..."
                : "Send Password Reset"}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-11 rounded-xl border border-[#E5D8CC] px-5 text-xs font-bold text-[#604735] transition hover:bg-[#F3EAE1] dark:border-[#303036] dark:text-slate-300 dark:hover:bg-[#202024]"
            >
              Close Preview
            </button>
          </div>

          <p className="mt-3 text-center text-[10px] leading-relaxed text-[#9A897C] dark:text-slate-500">
            Password recovery sends an email to the registered
            address. Authentication passwords are not displayed
            in the directory.
          </p>
        </div>
      </div>

      {/* =================================================
          DOCUMENT ZOOM VIEWER
      ================================================= */}

      {zoomedDocument && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4"
          onClick={(event) => {
            event.stopPropagation();
            setZoomedDocument(null);
          }}
        >
          <div className="flex max-h-[95vh] w-full max-w-5xl flex-col">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-white">
                {zoomedDocument.title}
              </h3>

              <button
                type="button"
                onClick={() => setZoomedDocument(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
                aria-label="Close zoom viewer"
              >
                <X size={19} />
              </button>
            </div>

            <div
              className="flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <img
                src={zoomedDocument.url}
                alt={zoomedDocument.title}
                className="max-h-[82vh] max-w-full rounded-lg object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =====================================================
// MAIN DIRECTOR DASHBOARD
// =====================================================

export default function DirectorDashboard() {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  // ---------------------------------------------------
  // DIRECTORY STATE
  // ---------------------------------------------------

  const [accounts, setAccounts] = useState<DirectorAccount[]>([]);

  const [loading, setLoading] = useState(true);
  const [directoryError, setDirectoryError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [filter, setFilter] = useState<AccountFilter>("all");

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [totalAccounts, setTotalAccounts] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const requestId = useRef(0);

  // ---------------------------------------------------
  // ACCOUNT PREVIEW STATE
  // ---------------------------------------------------

  const [selectedAccount, setSelectedAccount] =
    useState<DirectorAccount | null>(null);

  // ---------------------------------------------------
  // OVERVIEW STATE
  // ---------------------------------------------------

  const [overview, setOverview] =
    useState<DirectorOverview>(EMPTY_OVERVIEW);

  const [overviewLoading, setOverviewLoading] =
    useState(true);

  const [overviewError, setOverviewError] = useState("");

  // ---------------------------------------------------
  // GENERAL STATE
  // ---------------------------------------------------

  const [resettingId, setResettingId] =
    useState<string | null>(null);

  const [signingOut, setSigningOut] = useState(false);

  const [feedback, setFeedback] = useState<Feedback | null>(
    null
  );

  // ===================================================
  // DEBOUNCED SEARCH
  // ===================================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // ===================================================
  // LOAD ACCOUNT DIRECTORY
  // ===================================================

  const loadAccounts = useCallback(async () => {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setDirectoryError("");

    try {
      const { data, error } = await supabase.rpc(
        "director_list_accounts",
        {
          p_search: search || null,
          p_filter: filter,
          p_page: page,
          p_page_size: pageSize,
        }
      );

      if (error) throw error;

      const result = data as unknown as DirectoryResponse;

      if (currentRequest !== requestId.current) {
        return;
      }

      setAccounts(
        Array.isArray(result?.accounts)
          ? result.accounts
          : []
      );

      setTotalAccounts(Number(result?.total ?? 0));
      setTotalPages(Number(result?.total_pages ?? 0));
    } catch (error) {
      if (currentRequest !== requestId.current) {
        return;
      }

      console.error("Director directory error:", error);

      setDirectoryError(
        error instanceof Error
          ? error.message
          : "Unable to load the account directory."
      );
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [search, filter, page, pageSize]);

  useEffect(() => {
    void loadAccounts();

    return () => {
      requestId.current += 1;
    };
  }, [loadAccounts]);

  // ===================================================
  // LOAD INSTITUTIONAL OVERVIEW
  // ===================================================

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError("");

    try {
      const { data, error } = await supabase.rpc(
        "director_get_overview"
      );

      if (error) throw error;

      const result =
        data as unknown as Partial<DirectorOverview>;

      setOverview({
        total_accounts: Number(result?.total_accounts ?? 0),
        students: Number(result?.students ?? 0),
        staff_accounts: Number(result?.staff_accounts ?? 0),
        active_accounts: Number(result?.active_accounts ?? 0),
        restricted_accounts: Number(
          result?.restricted_accounts ?? 0
        ),
        verified_accounts: Number(
          result?.verified_accounts ?? 0
        ),
        pending_verification: Number(
          result?.pending_verification ?? 0
        ),
        new_accounts_7d: Number(
          result?.new_accounts_7d ?? 0
        ),
        seen_last_24h: Number(
          result?.seen_last_24h ?? 0
        ),
      });
    } catch (error) {
      console.error("Director overview error:", error);

      setOverviewError(
        error instanceof Error
          ? error.message
          : "Unable to load the institutional overview."
      );
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  // ===================================================
  // REFRESH DASHBOARD
  // ===================================================

  async function refreshDashboard() {
    setFeedback(null);

    await Promise.all([
      loadAccounts(),
      loadOverview(),
    ]);
  }

  // ===================================================
  // PASSWORD RESET
  // ===================================================

  async function handlePasswordReset(
    account: DirectorAccount
  ) {
    if (!account.email || resettingId) return;

    setResettingId(account.id);
    setFeedback(null);

    try {
      const { error } =
        await supabase.auth.resetPasswordForEmail(
          account.email,
          {
            redirectTo:
              `${window.location.origin}/reset-password`,
          }
        );

      if (error) throw error;

      setFeedback({
        type: "success",
        message: `Password recovery email requested for ${account.email}.`,
      });
    } catch (error) {
      console.error("Password recovery error:", error);

      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Unable to request the password recovery email.",
      });
    } finally {
      setResettingId(null);
    }
  }

  // ===================================================
  // SIGN OUT
  // ===================================================

  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await signOut();

      navigate("/director/login", {
        replace: true,
      });
    } catch (error) {
      console.error("Director sign-out failed:", error);

      setFeedback({
        type: "error",
        message: "Unable to sign out. Please try again.",
      });

      setSigningOut(false);
    }
  }

  // ===================================================
  // PAGINATION
  // ===================================================

  const pageNumbers = useMemo(() => {
    if (totalPages <= 0) return [];

    const visibleCount = Math.min(5, totalPages);

    const start = Math.max(
      1,
      Math.min(page - 2, totalPages - visibleCount + 1)
    );

    return Array.from(
      { length: visibleCount },
      (_, index) => start + index
    );
  }, [page, totalPages]);

  const firstRecord =
    totalAccounts === 0 ? 0 : (page - 1) * pageSize + 1;

  const lastRecord = Math.min(
    page * pageSize,
    totalAccounts
  );

  // ===================================================
  // FILTERS
  // ===================================================

  const filters: {
    value: AccountFilter;
    label: string;
  }[] = [
    { value: "all", label: "All Accounts" },
    { value: "students", label: "Students" },
    { value: "admins", label: "Administrators" },
    { value: "active", label: "Active" },
    { value: "attention", label: "Needs Attention" },
  ];

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <main className="min-h-screen bg-[#F3EAE1] px-4 py-6 dark:bg-[#09090B] sm:px-7 sm:py-8 lg:px-12">
      <div className="mx-auto w-full max-w-[1500px]">

        {/* HEADER */}

        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#263F56] text-white shadow-sm">
              <ShieldCheck size={25} />
            </div>

            <div>
              <h1 className="text-lg font-extrabold text-[#382A22] dark:text-white">
                CampusFlow
              </h1>

              <p className="text-[10px] font-bold uppercase tracking-[1.7px] text-[#A85E32] dark:text-orange-300">
                DIRECTOR CONSOLE
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void refreshDashboard()}
              disabled={loading || overviewLoading}
              className="flex min-h-10 items-center gap-2 rounded-xl border border-[#E5D8CC] bg-[#FFF9F2] px-4 text-xs font-semibold text-[#604735] transition hover:bg-[#F8F0E8] disabled:opacity-50 dark:border-[#303036] dark:bg-[#141416] dark:text-slate-300"
            >
              <RefreshCw
                size={14}
                className={
                  loading || overviewLoading
                    ? "animate-spin"
                    : ""
                }
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex min-h-10 items-center gap-2 rounded-xl bg-[#263F56] px-4 text-xs font-semibold text-white transition hover:bg-[#315C67] disabled:opacity-50"
            >
              <LogOut size={14} />

              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </header>

        {/* INTRODUCTION */}

        <section className="mt-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E5D8CC] bg-[#FFF9F2] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[#856047] dark:border-[#303036] dark:bg-[#141416] dark:text-orange-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Authorized Director Session
          </div>

          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight text-[#382A22] dark:text-white sm:text-4xl">
                Institutional Overview
              </h2>

              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#85766B] dark:text-slate-400">
                Central oversight of CampusFlow accounts,
                registration, verification and account activity.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-[#E5D8CC] bg-[#FFF9F2] px-4 py-3 dark:border-[#303036] dark:bg-[#141416]">
              <Activity
                size={16}
                className="text-emerald-600 dark:text-emerald-400"
              />

              <span className="text-xs font-bold text-[#604735] dark:text-slate-300">
                {overview.active_accounts.toLocaleString("en-IN")} Active Accounts
              </span>
            </div>
          </div>
        </section>

        {/* FEEDBACK */}

        {feedback && (
          <div
            className={`mt-6 flex items-start gap-3 rounded-xl border p-4 ${
              feedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
                : "border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2
                size={18}
                className="mt-0.5 shrink-0"
              />
            ) : (
              <XCircle
                size={18}
                className="mt-0.5 shrink-0"
              />
            )}

            <p className="flex-1 text-xs leading-relaxed">
              {feedback.message}
            </p>

            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss message"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* COLLEGE ACCOUNT STATISTICS */}

        <section className="mt-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-extrabold text-[#382A22] dark:text-white">
                College Account Statistics
              </h3>

              <p className="mt-1 text-xs text-[#85766B] dark:text-slate-400">
                Live summary from the CampusFlow profiles database.
              </p>
            </div>

            {overviewLoading && (
              <span className="flex items-center gap-2 text-[10px] text-[#85766B]">
                <RefreshCw size={12} className="animate-spin" />
                Updating metrics
              </span>
            )}
          </div>

          {overviewError && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
              {overviewError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title="Total Accounts"
              value={overview.total_accounts}
              description="All non-director accounts"
              icon={Users}
            />

            <StatCard
              title="Students"
              value={overview.students}
              description="Registered student profiles"
              icon={GraduationCap}
            />

            <StatCard
              title="Staff & Administrators"
              value={overview.staff_accounts}
              description="Non-student accounts"
              icon={ShieldCheck}
            />

            <StatCard
              title="Active Accounts"
              value={overview.active_accounts}
              description="Accounts marked active"
              icon={CheckCircle2}
            />

            <StatCard
              title="Pending Verification"
              value={overview.pending_verification}
              description="Profiles not marked verified"
              icon={FileCheck2}
            />

            <StatCard
              title="Restricted Accounts"
              value={overview.restricted_accounts}
              description="Accounts not marked active"
              icon={AlertTriangle}
            />

            <StatCard
              title="Verified Accounts"
              value={overview.verified_accounts}
              description="Approved or completed verification"
              icon={BadgeCheck}
            />

            <StatCard
              title="New Registrations"
              value={overview.new_accounts_7d}
              description="Created in the last 7 days"
              icon={CalendarDays}
            />

            <StatCard
              title="Seen in Last 24 Hours"
              value={overview.seen_last_24h}
              description="Based on profile last_seen"
              icon={Clock3}
            />
          </div>
        </section>

        {/* COLLEGE OPERATIONS */}

        <section className="mt-10">
          <div>
            <h3 className="text-lg font-extrabold text-[#382A22] dark:text-white">
              College Operations
            </h3>

            <p className="mt-1 text-xs text-[#85766B] dark:text-slate-400">
              Institutional modules managed through CampusFlow.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[
              {
                title: "Issues & Feedback",
                description:
                  "Student complaints, suggestions and issue resolution.",
                icon: FileCheck2,
              },
              {
                title: "Campus Calendar",
                description:
                  "College events, workshops and upcoming activities.",
                icon: CalendarDays,
              },
              {
                title: "Career Hub",
                description:
                  "Internships, placements and career opportunities.",
                icon: BriefcaseBusiness,
              },
              {
                title: "Certification Hub",
                description:
                  "Courses, certificates and student learning resources.",
                icon: BookOpen,
              },
              {
                title: "Cybersecurity Academy",
                description:
                  "CTF challenges, participation and competition activity.",
                icon: ShieldCheck,
              },
              {
                title: "Student Verification",
                description:
                  "Identity documents and registration verification.",
                icon: BadgeCheck,
              },
            ].map((module) => {
              const Icon = module.icon;

              return (
                <div
                  key={module.title}
                  className="flex items-start gap-3 rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] p-5 dark:border-[#303036] dark:bg-[#141416]"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3E5D7] text-[#A85E32] dark:bg-[#302116] dark:text-orange-300">
                    <Icon size={19} />
                  </div>

                  <div>
                    <h4 className="text-sm font-bold text-[#382A22] dark:text-white">
                      {module.title}
                    </h4>

                    <p className="mt-1 text-[11px] leading-relaxed text-[#85766B] dark:text-slate-400">
                      {module.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-3 text-[10px] leading-relaxed text-[#9A897C] dark:text-slate-500">
            These cards identify institutional modules. Their
            module-specific reports and live statistics require
            their corresponding database integrations.
          </p>
        </section>

        {/* ACCOUNT DIRECTORY */}

        <section className="mt-12">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-xl font-extrabold text-[#382A22] dark:text-white">
                Account Directory
              </h3>

              <p className="mt-1 text-xs text-[#85766B] dark:text-slate-400">
                Search, filter and preview registered accounts.
              </p>
            </div>

            <span className="rounded-lg bg-[#EAD8C9] px-3 py-1.5 text-[10px] font-bold text-[#604735] dark:bg-[#302116] dark:text-orange-200">
              {totalAccounts.toLocaleString("en-IN")} Total Results
            </span>
          </div>

          {/* SEARCH */}

          <div className="mt-6">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9A897C]"
              />

              <input
                type="search"
                value={searchInput}
                onChange={(event) =>
                  setSearchInput(event.target.value)
                }
                placeholder="Search name, username, email, phone, roll number, course or UUID..."
                className="min-h-12 w-full rounded-xl border border-[#E5D8CC] bg-[#FFF9F2] pl-11 pr-4 text-sm text-[#382A22] outline-none transition placeholder:text-[#A99B8F] focus:border-[#B96F3E] focus:ring-2 focus:ring-[#B96F3E]/10 dark:border-[#303036] dark:bg-[#141416] dark:text-white dark:placeholder:text-slate-600"
              />
            </div>
          </div>

          {/* FILTERS */}

          <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
            {filters.map((item) => {
              const selected = filter === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setFilter(item.value);
                    setPage(1);
                  }}
                  className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                    selected
                      ? "bg-[#263F56] text-white shadow-sm"
                      : "border border-[#E5D8CC] bg-[#FFF9F2] text-[#604735] hover:bg-[#F8F0E8] dark:border-[#303036] dark:bg-[#141416] dark:text-slate-300 dark:hover:bg-[#202024]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* RESULTS TOOLBAR */}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#85766B] dark:text-slate-400">
              Showing{" "}
              <strong className="text-[#382A22] dark:text-white">
                {firstRecord.toLocaleString("en-IN")}–
                {lastRecord.toLocaleString("en-IN")}
              </strong>{" "}
              of{" "}
              <strong className="text-[#382A22] dark:text-white">
                {totalAccounts.toLocaleString("en-IN")}
              </strong>{" "}
              accounts
            </p>

            <label className="flex items-center gap-2 text-xs text-[#85766B] dark:text-slate-400">
              Cards per page

              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-[#E5D8CC] bg-[#FFF9F2] px-3 py-2 text-xs font-semibold text-[#382A22] outline-none dark:border-[#303036] dark:bg-[#141416] dark:text-white"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* LOADING */}

          {loading && (
            <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="overflow-hidden rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] dark:border-[#303036] dark:bg-[#141416]"
                >
                  <div className="h-28 animate-pulse bg-[#E5D8CC] dark:bg-[#27272A]" />

                  <div className="space-y-4 p-5">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-[#E5D8CC] dark:bg-[#27272A]" />

                    <div className="h-3 w-full animate-pulse rounded bg-[#E5D8CC] dark:bg-[#27272A]" />

                    <div className="h-10 animate-pulse rounded-xl bg-[#E5D8CC] dark:bg-[#27272A]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* DIRECTORY ERROR */}

          {!loading && directoryError && (
            <div className="mt-7 rounded-2xl border border-red-200 bg-red-50 p-7 text-center dark:border-red-900 dark:bg-red-950/30">
              <XCircle
                size={30}
                className="mx-auto text-red-500"
              />

              <h4 className="mt-4 font-bold text-red-800 dark:text-red-300">
                Unable to load accounts
              </h4>

              <p className="mt-2 break-words text-xs text-red-700 dark:text-red-400">
                {directoryError}
              </p>

              <button
                type="button"
                onClick={() => void loadAccounts()}
                className="mt-5 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          )}

          {/* ACCOUNT CARDS */}

          {!loading &&
            !directoryError &&
            accounts.length > 0 && (
              <div className="mt-7 grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {accounts.map((account) => (
                  <AccountCard
                    key={account.id}
                    account={account}
                    onSelect={setSelectedAccount}
                  />
                ))}
              </div>
            )}

          {/* EMPTY STATE */}

          {!loading &&
            !directoryError &&
            accounts.length === 0 && (
              <div className="mt-8 rounded-2xl border border-dashed border-[#D8C8B8] bg-[#FFF9F2] px-5 py-16 text-center dark:border-[#383036] dark:bg-[#141416]">
                <Users
                  size={38}
                  className="mx-auto text-[#A58D7C] dark:text-slate-500"
                />

                <h4 className="mt-4 text-base font-bold text-[#382A22] dark:text-white">
                  No accounts found
                </h4>

                <p className="mt-2 text-xs text-[#85766B] dark:text-slate-400">
                  Try a different search term or filter.
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setSearch("");
                    setFilter("all");
                    setPage(1);
                  }}
                  className="mt-5 text-xs font-bold text-[#A85E32] hover:underline dark:text-orange-300"
                >
                  Clear Search and Filters
                </button>
              </div>
            )}

          {/* PAGINATION */}

          {!loading &&
            !directoryError &&
            totalPages > 1 && (
              <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-[#E9DBCE] bg-[#FFF9F2] p-4 dark:border-[#303036] dark:bg-[#141416] sm:flex-row">
                <p className="text-xs text-[#85766B] dark:text-slate-400">
                  Page{" "}
                  <strong className="text-[#382A22] dark:text-white">
                    {page}
                  </strong>{" "}
                  of{" "}
                  <strong className="text-[#382A22] dark:text-white">
                    {totalPages}
                  </strong>
                </p>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage(1)}
                    disabled={page === 1}
                    className="rounded-lg border border-[#E5D8CC] px-3 py-2 text-xs font-bold text-[#604735] transition hover:bg-[#F3EAE1] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#303036] dark:text-slate-300 dark:hover:bg-[#202024]"
                  >
                    First
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) =>
                        Math.max(1, current - 1)
                      )
                    }
                    disabled={page === 1}
                    aria-label="Previous page"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5D8CC] text-[#604735] transition hover:bg-[#F3EAE1] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#303036] dark:text-slate-300 dark:hover:bg-[#202024]"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {pageNumbers.map((pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      onClick={() => setPage(pageNumber)}
                      className={`h-9 min-w-9 rounded-lg px-2 text-xs font-bold transition ${
                        pageNumber === page
                          ? "bg-[#263F56] text-white"
                          : "border border-[#E5D8CC] text-[#604735] hover:bg-[#F3EAE1] dark:border-[#303036] dark:text-slate-300 dark:hover:bg-[#202024]"
                      }`}
                    >
                      {pageNumber}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setPage((current) =>
                        Math.min(totalPages, current + 1)
                      )
                    }
                    disabled={page === totalPages}
                    aria-label="Next page"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5D8CC] text-[#604735] transition hover:bg-[#F3EAE1] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#303036] dark:text-slate-300 dark:hover:bg-[#202024]"
                  >
                    <ChevronRight size={16} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setPage(totalPages)}
                    disabled={page === totalPages}
                    className="rounded-lg border border-[#E5D8CC] px-3 py-2 text-xs font-bold text-[#604735] transition hover:bg-[#F3EAE1] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#303036] dark:text-slate-300 dark:hover:bg-[#202024]"
                  >
                    Last
                  </button>
                </div>
              </div>
            )}
        </section>

        {/* FOOTER */}

        <footer className="mt-12 border-t border-[#E5D8CC] py-6 text-center dark:border-[#303036]">
          <div className="flex items-center justify-center gap-2">
            <ShieldCheck
              size={14}
              className="text-[#A85E32] dark:text-orange-300"
            />

            <p className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#85766B] dark:text-slate-500">
              CampusFlow Director Console
            </p>
          </div>

          <p className="mt-2 text-[10px] text-[#A99B8F] dark:text-slate-600">
            Institutional oversight and account management
          </p>
        </footer>
      </div>

      {/* ACCOUNT PREVIEW */}

      {selectedAccount && (
        <AccountDetailsModal
          account={selectedAccount}
          onClose={() => setSelectedAccount(null)}
          onResetPassword={handlePasswordReset}
          resetting={resettingId === selectedAccount.id}
        />
      )}
    </main>
  );
}