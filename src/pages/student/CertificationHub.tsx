
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";

import {
  AlertCircle,
  ArrowUpRight,
  Award,
  Bookmark,
  BookmarkCheck,
  BrainCircuit,
  BookOpen,
  CheckCircle2,
  Clock3,
  Code2,
  ExternalLink,
  Filter,
  GraduationCap,
  Network,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  LoaderCircle,
  FileCheck2,
} from "lucide-react";

import {
  getStudentCertificationData,
  updateCertificationProgress,
  addCertificationBookmark,
  removeCertificationBookmark,
  submitCertificateEvidence,
  type CertificationProgressRecord,
  type CertificationBookmarkRecord,
  type CertificateSubmissionRecord,
  type CertificateReviewStatus,
} from "../../lib/certifications";

// =====================================================
// TYPES
// =====================================================

type CourseCategory =
  | "Cybersecurity"
  | "Software Development"
  | "AI & Data"
  | "Networking";

type CoursePricing =
  | "Free"
  | "Paid"
  | "Free Course / Paid Certificate";

type LearningStatus =
  | "Not started"
  | "In progress"
  | "Completed";

type CredentialType =
  | "Course Completion Certificate"
  | "Professional Course Certificate"
  | "Industry Certification"
  | "Learning Achievement";

interface CertificationCourse {
  id: string;
  title: string;
  provider: string;
  category: CourseCategory;
  pricing: CoursePricing;
  description: string;
  duration: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  prerequisites: string;
  learningMode: string;
  credentialType: CredentialType;
  credentialNote: string;
  providerUrl: string;
  sample: boolean;
}

// =====================================================
// STARTER COURSE CATALOGUE
// =====================================================

const DEMO_COURSES: CertificationCourse[] = [
  {
    id: "cert-001",
    title: "Introduction to Cybersecurity",
    provider: "Cisco Networking Academy",
    category: "Cybersecurity",
    pricing: "Free",
    description:
      "Explore cybersecurity fundamentals, common threats, online safety and basic security concepts.",
    duration: "Self-paced",
    level: "Beginner",
    prerequisites: "No prior cybersecurity experience required.",
    learningMode: "Online",
    credentialType: "Learning Achievement",
    credentialNote:
      "Check the provider's current course page for available completion recognition.",
    providerUrl: "https://www.netacad.com/",
    sample: true,
  },
  {
    id: "cert-002",
    title: "Responsive Web Design",
    provider: "freeCodeCamp",
    category: "Software Development",
    pricing: "Free",
    description:
      "Learn HTML, CSS, responsive layouts and fundamental frontend development through practical projects.",
    duration: "Self-paced",
    level: "Beginner",
    prerequisites: "No previous web development experience required.",
    learningMode: "Online",
    credentialType: "Course Completion Certificate",
    credentialNote:
      "Completion certification is subject to the provider's project and assessment requirements.",
    providerUrl:
      "https://www.freecodecamp.org/learn/2022/responsive-web-design/",
    sample: true,
  },
  {
    id: "cert-003",
    title: "Google Cybersecurity Professional Certificate",
    provider: "Google / Coursera",
    category: "Cybersecurity",
    pricing: "Paid",
    description:
      "A structured cybersecurity learning program covering security operations, Linux, networking, Python and security tools.",
    duration: "Self-paced",
    level: "Beginner",
    prerequisites: "No prior cybersecurity experience required.",
    learningMode: "Online",
    credentialType: "Professional Course Certificate",
    credentialNote:
      "This is a course completion credential, not an exam-based industry certification.",
    providerUrl:
      "https://www.coursera.org/professional-certificates/google-cybersecurity",
    sample: true,
  },
  {
    id: "cert-004",
    title: "Security+ Certification",
    provider: "CompTIA",
    category: "Cybersecurity",
    pricing: "Paid",
    description:
      "Explore the Security+ certification pathway covering security fundamentals, threats, architecture and operational security.",
    duration: "Exam preparation",
    level: "Intermediate",
    prerequisites:
      "Review the provider's recommended experience and exam requirements.",
    learningMode: "Online / Exam-based",
    credentialType: "Industry Certification",
    credentialNote:
      "The official industry certification requires passing the applicable CompTIA examination.",
    providerUrl: "https://www.comptia.org/certifications/security",
    sample: true,
  },
  {
    id: "cert-005",
    title: "Microsoft Security Learning Paths",
    provider: "Microsoft Learn",
    category: "Networking",
    pricing: "Free",
    description:
      "Explore structured learning content covering Microsoft security technologies and security fundamentals.",
    duration: "Self-paced",
    level: "Beginner",
    prerequisites: "Basic computer knowledge is helpful.",
    learningMode: "Online",
    credentialType: "Learning Achievement",
    credentialNote:
      "Learning content and formal certification exams have separate requirements.",
    providerUrl:
      "https://learn.microsoft.com/training/browse/?products=security",
    sample: true,
  },
  {
    id: "cert-006",
    title: "Microsoft AI Learning Resources",
    provider: "Microsoft Learn",
    category: "AI & Data",
    pricing: "Free",
    description:
      "Explore introductory learning resources covering artificial intelligence and its practical applications.",
    duration: "Self-paced",
    level: "Beginner",
    prerequisites:
      "No specific prerequisites for introductory resources.",
    learningMode: "Online",
    credentialType: "Learning Achievement",
    credentialNote:
      "Learning achievements and formal certifications are separate credentials.",
    providerUrl: "https://learn.microsoft.com/training/",
    sample: true,
  },
  {
    id: "cert-007",
    title: "Free Learning, Paid Certificate",
    provider: "Demo catalogue entry",
    category: "AI & Data",
    pricing: "Free Course / Paid Certificate",
    description:
      "Example listing demonstrating the free-learning and separately-paid-certificate classification.",
    duration: "Provider dependent",
    level: "Beginner",
    prerequisites: "Check the selected provider's requirements.",
    learningMode: "Online",
    credentialType: "Professional Course Certificate",
    credentialNote:
      "Illustrative entry only. Replace with a verified provider and course before publishing.",
    providerUrl: "https://www.coursera.org/",
    sample: true,
  },
];

// =====================================================
// FILTER OPTIONS
// =====================================================

const categories = [
  "All",
  "Cybersecurity",
  "Software Development",
  "AI & Data",
  "Networking",
] as const;

const pricingOptions = [
  "All",
  "Free",
  "Paid",
  "Free Course / Paid Certificate",
] as const;

type CategoryFilter = (typeof categories)[number];
type PricingFilter = (typeof pricingOptions)[number];

type ViewFilter = "All" | "Saved" | "My Learning";

// =====================================================
// HELPERS
// =====================================================

function getCourseIcon(category: CourseCategory) {
  switch (category) {
    case "Cybersecurity":
      return ShieldCheck;

    case "Software Development":
      return Code2;

    case "AI & Data":
      return BrainCircuit;

    case "Networking":
      return Network;

    default:
      return BookOpen;
  }
}

function getPricingStyle(pricing: CoursePricing): string {
  switch (pricing) {
    case "Free":
      return "bg-emerald-50 text-emerald-700 border-emerald-100";

    case "Paid":
      return "bg-violet-50 text-violet-700 border-violet-100";

    case "Free Course / Paid Certificate":
      return "bg-amber-50 text-amber-700 border-amber-100";

    default:
      return "bg-slate-100 text-slate-500";
  }
}

function getProgressStyle(status: LearningStatus): string {
  switch (status) {
    case "Completed":
      return "bg-emerald-50 text-emerald-700";

    case "In progress":
      return "bg-blue-50 text-blue-700";

    default:
      return "bg-slate-100 text-slate-500";
  }
}

function getProgress(
  records: CertificationProgressRecord[],
  courseId: string,
): LearningStatus {
  return (
    records.find((item) => item.course_id === courseId)?.status ??
    "Not started"
  );
}

function getSubmissionStyle(
  status: CertificateReviewStatus,
): string {
  switch (status) {
    case "Verified":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";

    case "Pending":
      return "bg-amber-50 text-amber-700 border-amber-200";

    case "Rejected":
      return "bg-rose-50 text-rose-700 border-rose-200";

    default:
      return "bg-slate-100 text-slate-500";
  }
}

function getCourseSubmissions(
  submissions: CertificateSubmissionRecord[],
  courseId: string,
): CertificateSubmissionRecord[] {
  return submissions
    .filter((item) => item.course_id === courseId)
    .sort((a, b) =>
      b.submitted_at.localeCompare(a.submitted_at),
    );
}

// =====================================================
// COURSE CARD
// =====================================================

function CourseCard({
  course,
  bookmarked,
  progress,
  onBookmark,
  onDetails,
}: {
  course: CertificationCourse;
  bookmarked: boolean;
  progress: LearningStatus;
  onBookmark: (id: string) => void;
  onDetails: (course: CertificationCourse) => void;
}) {
  const Icon = getCourseIcon(course.category);

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 transition duration-200 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-slate-200/50 sm:p-6">

      <div className="flex items-start justify-between gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-700">
          <Icon size={23} />
        </div>

        <button
          type="button"
          onClick={() => onBookmark(course.id)}
          aria-label={bookmarked ? "Remove bookmark" : "Save course"}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
            bookmarked
              ? "border-blue-200 bg-blue-50 text-blue-700"
              : "border-slate-200 text-slate-400 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
          }`}
        >
          {bookmarked ? (
            <BookmarkCheck size={17} />
          ) : (
            <Bookmark size={17} />
          )}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-semibold text-blue-700">
          {course.category}
        </span>

        {course.sample && (
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[9px] font-semibold text-slate-500">
            SAMPLE
          </span>
        )}
      </div>

      <h3 className="mt-4 break-words text-base font-bold leading-snug text-slate-900">
        {course.title}
      </h3>

      <p className="mt-1 text-xs font-medium text-slate-500">
        {course.provider}
      </p>

      <p className="mt-3 line-clamp-3 text-xs leading-6 text-slate-500">
        {course.description}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <span
          className={`rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold ${getPricingStyle(course.pricing)}`}
        >
          {course.pricing}
        </span>

        <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[10px] font-medium text-slate-600">
          {course.level}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
        <span className="flex items-center gap-1.5">
          <Clock3 size={13} />
          {course.duration}
        </span>

        <span>•</span>

        <span>{course.learningMode}</span>
      </div>

      <div className="mt-4">
        <span
          className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${getProgressStyle(progress)}`}
        >
          {progress}
        </span>
      </div>

      <div className="mt-auto pt-5">
        <button
          type="button"
          onClick={() => onDetails(course)}
          className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-blue-700"
        >
          View course details
          <ArrowUpRight size={14} />
        </button>
      </div>

    </article>
  );
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function CertificationHub() {
  const [bookmarks, setBookmarks] = useState<
    CertificationBookmarkRecord[]
  >([]);

  const [progress, setProgress] = useState<
    CertificationProgressRecord[]
  >([]);

  const [submissions, setSubmissions] = useState<
    CertificateSubmissionRecord[]
  >([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] =
    useState<CategoryFilter>("All");

  const [pricing, setPricing] =
    useState<PricingFilter>("All");

  const [view, setView] = useState<ViewFilter>("All");

  const [selectedCourse, setSelectedCourse] =
    useState<CertificationCourse | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCertificate, setUploadingCertificate] =
    useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [certificateName, setCertificateName] = useState("");
  const [certificateNumber, setCertificateNumber] = useState("");
  const [issueDate, setIssueDate] = useState("");
  const [certificateFile, setCertificateFile] =
    useState<File | null>(null);

  // ===================================================
  // LOAD STUDENT DATA FROM SUPABASE
  // ===================================================

  useEffect(() => {
    let active = true;

    async function loadStudentData() {
      try {
        setLoading(true);
        setError("");

        const result = await getStudentCertificationData();

        if (!active) return;

        setProgress(result.progress);
        setBookmarks(result.bookmarks);
        setSubmissions(result.submissions);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load Certification Hub.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadStudentData();

    return () => {
      active = false;
    };
  }, []);

  // ===================================================
  // FILTER COURSES
  // ===================================================

  const filteredCourses = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return DEMO_COURSES.filter((course) => {
      const matchesSearch =
        !normalizedSearch ||
        [
          course.title,
          course.provider,
          course.description,
          course.category,
        ].some((value) =>
          value.toLowerCase().includes(normalizedSearch),
        );

      const matchesCategory =
        category === "All" || course.category === category;

      const matchesPricing =
        pricing === "All" || course.pricing === pricing;

      const isSaved = bookmarks.some(
        (item) => item.course_id === course.id,
      );

      const courseProgress = getProgress(progress, course.id);

      const matchesView =
        view === "All" ||
        (view === "Saved" && isSaved) ||
        (view === "My Learning" &&
          courseProgress !== "Not started");

      return (
        matchesSearch &&
        matchesCategory &&
        matchesPricing &&
        matchesView
      );
    });
  }, [
    search,
    category,
    pricing,
    view,
    bookmarks,
    progress,
  ]);

  // ===================================================
  // COUNTS
  // ===================================================

  const freeCount = DEMO_COURSES.filter(
    (course) => course.pricing === "Free",
  ).length;

  const completedCount = progress.filter(
    (item) => item.status === "Completed",
  ).length;

  const verifiedCertificateCount = submissions.filter(
    (item) => item.status === "Verified",
  ).length;

  // ===================================================
  // BOOKMARK MANAGEMENT
  // ===================================================

  async function handleBookmark(courseId: string) {
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const exists = bookmarks.some(
        (item) => item.course_id === courseId,
      );

      if (exists) {
        await removeCertificationBookmark(courseId);

        setBookmarks((current) =>
          current.filter((item) => item.course_id !== courseId),
        );

        setSuccess("Course removed from your saved list.");
      } else {
        const record =
          await addCertificationBookmark(courseId);

        setBookmarks((current) => [
          record,
          ...current.filter(
            (item) => item.course_id !== courseId,
          ),
        ]);

        setSuccess("Course saved successfully.");
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your bookmark.",
      );
    } finally {
      setSaving(false);
    }
  }

  // ===================================================
  // PROGRESS MANAGEMENT
  // ===================================================

  async function handleProgress(
    course: CertificationCourse,
    status: "In progress" | "Completed",
  ) {
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const record = await updateCertificationProgress(
        {
          courseId: course.id,
          courseTitle: course.title,
          provider: course.provider,
        },
        status,
      );

      setProgress((current) => [
        record,
        ...current.filter(
          (item) => item.course_id !== course.id,
        ),
      ]);

      setSuccess(
        status === "Completed"
          ? "Course marked as completed. You can now submit your certificate for verification."
          : "Course added to your learning list.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your learning progress.",
      );
    } finally {
      setSaving(false);
    }
  }

  // ===================================================
  // CERTIFICATE SUBMISSION
  // ===================================================

  async function handleCertificateSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!selectedCourse || !certificateFile) {
      setError("Please select your certificate file.");
      return;
    }

    setUploadingCertificate(true);
    setError("");
    setSuccess("");

    try {
      const submission = await submitCertificateEvidence({
        courseId: selectedCourse.id,
        courseTitle: selectedCourse.title,
        provider: selectedCourse.provider,
        certificateName,
        certificateNumber,
        issueDate,
        file: certificateFile,
      });

      setSubmissions((current) => [
        submission,
        ...current,
      ]);

      setCertificateName("");
      setCertificateNumber("");
      setIssueDate("");
      setCertificateFile(null);

      setSuccess(
        "Certificate submitted successfully. It is now pending Admin verification.",
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit certificate evidence.",
      );
    } finally {
      setUploadingCertificate(false);
    }
  }

  // ===================================================
  // SELECTED COURSE
  // ===================================================

  const selectedProgress = selectedCourse
    ? getProgress(progress, selectedCourse.id)
    : "Not started";

  const selectedBookmarked = selectedCourse
    ? bookmarks.some(
        (item) => item.course_id === selectedCourse.id,
      )
    : false;

  const selectedSubmissions = selectedCourse
    ? getCourseSubmissions(submissions, selectedCourse.id)
    : [];

  const latestSubmission = selectedSubmissions[0] ?? null;

  const hasVerifiedCertificate = selectedSubmissions.some(
    (item) => item.status === "Verified",
  );

  const hasPendingCertificate = selectedSubmissions.some(
    (item) => item.status === "Pending",
  );

  // ===================================================
  // OPEN COURSE DETAILS
  // ===================================================

  function openCourseDetails(course: CertificationCourse) {
    setSelectedCourse(course);

    setCertificateName("");
    setCertificateNumber("");
    setIssueDate("");
    setCertificateFile(null);

    setError("");
    setSuccess("");
  }

  // ===================================================
  // RESET FILTERS
  // ===================================================

  function resetFilters() {
    setSearch("");
    setCategory("All");
    setPricing("All");
    setView("All");
  }

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8">

      {/* PAGE HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
            <GraduationCap size={16} />
            Learning and development
          </div>

          <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Certification Hub
          </h1>

          <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-500 sm:text-sm">
            Discover courses, build new skills and explore professional
            certification pathways.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-3 py-2.5 dark:!border-slate-700 dark:!bg-slate-800">
          <Sparkles size={16} className="text-blue-600 dark:!text-blue-300" />

          <span className="text-[10px] font-semibold text-blue-800 dark:!text-blue-200">
            Invest in your learning
          </span>
        </div>

      </div>

      {/* SUMMARY */}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-blue-600">
            <BookOpen size={16} />
            <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
              Resources
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900">
            {DEMO_COURSES.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-emerald-600">
            <CheckCircle2 size={16} />
            <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
              Free resources
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900">
            {freeCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-violet-600">
            <BookmarkCheck size={16} />
            <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
              Saved
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900">
            {bookmarks.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2 text-amber-600">
            <Award size={16} />
            <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
              Completed
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold text-slate-900">
            {completedCount}
          </p>
        </div>

      </div>

      {/* VERIFIED CERTIFICATE SUMMARY */}

      <div className="flex flex-col gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-emerald-700">
          <FileCheck2 size={18} />

          <span className="text-xs font-semibold">
            Admin-verified certificates
          </span>
        </div>

        <span className="text-lg font-bold text-emerald-800">
          {verifiedCertificateCount}
        </span>
      </div>

      {/* ERROR */}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-xs text-red-700"
        >
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto"
            aria-label="Dismiss error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* SUCCESS */}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-xs text-emerald-700"
        >
          <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
          <span>{success}</span>

          <button
            type="button"
            onClick={() => setSuccess("")}
            className="ml-auto"
            aria-label="Dismiss success message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* SEARCH AND FILTERS */}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">

        <div className="flex flex-col gap-3 sm:flex-row">

          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search courses, providers or skills..."
              className="min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 text-xs outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
            />
          </div>

          <div className="flex items-center gap-2">
            <Filter size={15} className="shrink-0 text-slate-400" />

            <select
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as CategoryFilter)
              }
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-500 sm:w-48"
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item === "All" ? "All categories" : item}
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* PRICING FILTER */}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[10px] font-semibold text-slate-400">
            Pricing
          </span>

          {pricingOptions.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setPricing(item)}
              className={`rounded-lg px-3 py-2 text-[10px] font-semibold transition ${
                pricing === item
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        {/* VIEW FILTER */}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">

          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-50 p-1">
            {(
              [
                { value: "All", label: "Explore all" },
                { value: "Saved", label: "Saved" },
                { value: "My Learning", label: "My learning" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setView(item.value)}
                className={`min-h-9 rounded-lg px-3 text-[10px] font-semibold transition ${
                  view === item.value
                    ? "bg-white text-blue-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[10px] font-medium text-slate-400">
              {filteredCourses.length} results
            </span>

            <button
              type="button"
              onClick={resetFilters}
              className="text-[10px] font-semibold text-blue-600 hover:text-blue-800"
            >
              Reset
            </button>
          </div>

        </div>

      </section>

      {/* COURSE CATALOGUE */}

      <section>

        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Explore learning resources
            </h2>

            <p className="mt-1 text-[11px] text-slate-400">
              Find a course or certification pathway that matches your goals.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 text-xs text-slate-400">
            <LoaderCircle size={24} className="animate-spin text-blue-600" />
            Loading Certification Hub...
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center">

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
              <GraduationCap size={24} />
            </div>

            <h3 className="mt-4 text-sm font-semibold text-slate-800">
              No learning resources found
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed text-slate-400">
              Try changing your search or filters.
            </p>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Clear filters
            </button>

          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                bookmarked={bookmarks.some(
                  (item) => item.course_id === course.id,
                )}
                progress={getProgress(progress, course.id)}
                onBookmark={(id) => void handleBookmark(id)}
                onDetails={openCourseDetails}
              />
            ))}
          </div>
        )}

      </section>

      {/* COURSE DETAILS MODAL */}

      {selectedCourse && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-5"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !uploadingCertificate
            ) {
              setSelectedCourse(null);
            }
          }}
        >

          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="certification-title"
            className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >

            {/* Modal header */}

            <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5">

              <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">
                Learning resource details
              </span>

              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                disabled={uploadingCertificate}
                aria-label="Close course details"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
              >
                <X size={19} />
              </button>

            </div>

            {/* Modal content */}

            <div className="max-h-[78vh] overflow-y-auto p-5 sm:p-7">

              <div className="flex flex-wrap items-center gap-2">

                <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-[10px] font-semibold text-blue-700">
                  {selectedCourse.category}
                </span>

                <span
                  className={`rounded-lg border px-3 py-1.5 text-[10px] font-semibold ${getPricingStyle(selectedCourse.pricing)}`}
                >
                  {selectedCourse.pricing}
                </span>

                {selectedCourse.sample && (
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[9px] font-semibold text-slate-500">
                    SAMPLE LISTING
                  </span>
                )}

              </div>

              <h2
                id="certification-title"
                className="mt-4 break-words text-xl font-bold leading-tight text-slate-900 sm:text-2xl"
              >
                {selectedCourse.title}
              </h2>

              <p className="mt-2 flex items-center gap-2 text-sm font-medium text-slate-500">
                <GraduationCap size={16} />
                {selectedCourse.provider}
              </p>

              {/* Information grid */}

              <div className="mt-5 grid grid-cols-2 gap-3">

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] text-slate-400">
                    Duration
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    {selectedCourse.duration}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] text-slate-400">
                    Difficulty
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    {selectedCourse.level}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] text-slate-400">
                    Learning mode
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    {selectedCourse.learningMode}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] text-slate-400">
                    My progress
                  </p>

                  <p className="mt-1 text-xs font-semibold text-slate-800">
                    {selectedProgress}
                  </p>
                </div>

              </div>

              {/* About */}

              <div className="mt-6">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                  About this resource
                </h3>

                <p className="mt-2 whitespace-pre-line text-xs leading-7 text-slate-600">
                  {selectedCourse.description}
                </p>
              </div>

              {/* Prerequisites */}

              <div className="mt-5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">
                  Prerequisites
                </h3>

                <p className="mt-2 text-xs leading-6 text-slate-500">
                  {selectedCourse.prerequisites}
                </p>
              </div>

              {/* Credential information */}

              <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 dark:!border-slate-700 dark:!bg-slate-800">

                <div className="flex items-center gap-2 text-blue-700 dark:!text-blue-300">
                  <Award size={16} />

                  <h3 className="text-xs font-bold">
                    Credential information
                  </h3>
                </div>

                <p className="mt-2 text-xs font-semibold text-slate-800 dark:!text-white">
                  {selectedCourse.credentialType}
                </p>

                <p className="mt-2 text-[11px] leading-relaxed text-slate-600 dark:!text-slate-300">
                  {selectedCourse.credentialNote}
                </p>

              </div>

              {/* Provider notice */}

              <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 p-3">
                <p className="text-[10px] leading-relaxed text-amber-800">
                  <strong>Provider verification:</strong> This is a starter
                  catalogue entry. Check the official provider website for
                  current pricing, eligibility, enrollment availability and
                  certificate conditions.
                </p>
              </div>

              {/* Learning progress */}

              <div className="mt-6 rounded-xl border border-slate-200 p-4">

                <h3 className="text-xs font-bold text-slate-800">
                  My learning progress
                </h3>

                <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
                  Track your progress in CampusFlow. Course completion is
                  self-reported and does not automatically issue or verify
                  a provider certificate.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2">

                  <button
                    type="button"
                    disabled={
                      saving ||
                      selectedProgress === "In progress" ||
                      selectedProgress === "Completed"
                    }
                    onClick={() =>
                      void handleProgress(
                        selectedCourse,
                        "In progress",
                      )
                    }
                    className="min-h-10 rounded-xl border border-slate-200 px-3 text-[10px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Mark in progress
                  </button>

                  <button
                    type="button"
                    disabled={
                      saving ||
                      selectedProgress === "Completed"
                    }
                    onClick={() =>
                      void handleProgress(
                        selectedCourse,
                        "Completed",
                      )
                    }
                    className="min-h-10 rounded-xl bg-emerald-600 px-3 text-[10px] font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Mark completed
                  </button>

                </div>

                {selectedProgress !== "Not started" && (
                  <p className="mt-3 text-[10px] font-semibold text-blue-600">
                    Current status: {selectedProgress}
                  </p>
                )}

              </div>

              {/* CERTIFICATE VERIFICATION */}

              {selectedProgress === "Completed" && (
                <div className="mt-5 rounded-xl border border-slate-200 p-4">

                  <div className="flex items-center gap-2">
                    <FileCheck2 size={17} className="text-blue-600" />

                    <h3 className="text-xs font-bold text-slate-800">
                      Certificate verification
                    </h3>
                  </div>

                  <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
                    Upload the certificate issued by the course provider.
                    CampusFlow Admin will review the evidence.
                  </p>

                  {/* Existing submission state */}

                  {latestSubmission && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">

                      <div className="flex flex-wrap items-center justify-between gap-2">

                        <p className="text-xs font-semibold text-slate-800">
                          {latestSubmission.certificate_name}
                        </p>

                        <span
                          className={`rounded-full border px-2.5 py-1 text-[9px] font-semibold ${getSubmissionStyle(latestSubmission.status)}`}
                        >
                          {latestSubmission.status}
                        </span>

                      </div>

                      {latestSubmission.certificate_number && (
                        <p className="mt-2 text-[10px] text-slate-500">
                          Certificate number:{" "}
                          {latestSubmission.certificate_number}
                        </p>
                      )}

                      {latestSubmission.issue_date && (
                        <p className="mt-1 text-[10px] text-slate-500">
                          Issue date:{" "}
                          {latestSubmission.issue_date}
                        </p>
                      )}

                      {latestSubmission.status === "Pending" && (
                        <p className="mt-2 text-[10px] leading-relaxed text-amber-700">
                          Your certificate evidence has been submitted.
                          It is waiting for Admin review.
                        </p>
                      )}

                      {latestSubmission.status === "Verified" && (
                        <p className="mt-2 text-[10px] leading-relaxed text-emerald-700">
                          Your certificate evidence has been verified
                          by CampusFlow administration.
                        </p>
                      )}

                      {latestSubmission.status === "Rejected" && (
                        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3">

                          <p className="text-[10px] font-bold text-rose-700">
                            Admin review feedback
                          </p>

                          <p className="mt-1 text-[10px] leading-relaxed text-rose-700">
                            {latestSubmission.review_reason}
                          </p>

                          <p className="mt-2 text-[10px] text-rose-600">
                            You may submit corrected certificate evidence.
                          </p>

                        </div>
                      )}

                    </div>
                  )}

                  {hasVerifiedCertificate && (
                    <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-700">
                      <CheckCircle2 size={17} />

                      <span className="text-[10px] font-semibold">
                        Certificate verified successfully
                      </span>
                    </div>
                  )}

                  {!hasVerifiedCertificate &&
                    !hasPendingCertificate && (
                    <form
                      onSubmit={handleCertificateSubmit}
                      className="mt-4 space-y-3"
                    >

                      <div>
                        <label className="mb-1.5 block text-[10px] font-semibold text-slate-700">
                          Certificate name *
                        </label>

                        <input
                          required
                          maxLength={200}
                          value={certificateName}
                          onChange={(event) =>
                            setCertificateName(event.target.value)
                          }
                          placeholder="Name printed on the certificate"
                          className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[10px] font-semibold text-slate-700">
                          Certificate number (optional)
                        </label>

                        <input
                          maxLength={150}
                          value={certificateNumber}
                          onChange={(event) =>
                            setCertificateNumber(event.target.value)
                          }
                          placeholder="Certificate ID or reference number"
                          className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[10px] font-semibold text-slate-700">
                          Issue date (optional)
                        </label>

                        <input
                          type="date"
                          value={issueDate}
                          onChange={(event) =>
                            setIssueDate(event.target.value)
                          }
                          className="min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-blue-500"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[10px] font-semibold text-slate-700">
                          Certificate file *
                        </label>

                        <input
                          required
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                          onChange={(event) =>
                            setCertificateFile(
                              event.target.files?.[0] ?? null,
                            )
                          }
                          className="block w-full rounded-lg border border-slate-200 bg-white p-2 text-[10px] text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-[10px] file:font-semibold file:text-blue-700"
                        />

                        <p className="mt-1 text-[9px] text-slate-400">
                          PDF, JPEG, PNG or WebP. Maximum 10 MB.
                        </p>
                      </div>

                      {certificateFile && (
                        <p className="text-[10px] text-blue-700">
                          Selected: {certificateFile.name}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={
                          uploadingCertificate ||
                          !certificateFile
                        }
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {uploadingCertificate ? (
                          <>
                            <LoaderCircle
                              size={15}
                              className="animate-spin"
                            />
                            Uploading certificate...
                          </>
                        ) : (
                          <>
                            <Upload size={15} />
                            Submit certificate for verification
                          </>
                        )}
                      </button>

                    </form>
                  )}

                  {hasPendingCertificate && (
                    <p className="mt-3 text-[10px] text-amber-700">
                      Please wait for Admin review before submitting
                      another certificate for this course.
                    </p>
                  )}

                </div>
              )}

              {/* ACTIONS */}

              <div className="mt-5 flex flex-col gap-2 sm:flex-row">

                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void handleBookmark(selectedCourse.id)
                  }
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  {selectedBookmarked ? (
                    <>
                      <BookmarkCheck size={15} />
                      Remove saved course
                    </>
                  ) : (
                    <>
                      <Bookmark size={15} />
                      Save course
                    </>
                  )}
                </button>

                <a
                  href={selectedCourse.providerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    if (selectedProgress === "Not started") {
                      void handleProgress(
                        selectedCourse,
                        "In progress",
                      );
                    }
                  }}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700"
                >
                  Visit provider
                  <ExternalLink size={14} />
                </a>

              </div>

              <p className="mt-3 text-[10px] leading-relaxed text-slate-400">
                Enrollment takes place on the external provider's website.
                CampusFlow does not issue provider certificates or verify
                completion automatically. Admin verification is based on
                the evidence submitted by the student.
              </p>

            </div>

          </section>

        </div>
      )}

      {/* FOOTER */}

      <p className="flex items-center gap-2 text-[10px] leading-relaxed text-slate-400">
        <Award size={13} />
        Course listings and credential terms must be verified with their
        respective providers.
      </p>

    </div>
  );
}
