import {
  useEffect,
  useState,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Crop,
  GraduationCap,
  UserRound,
  Smartphone,
  Camera,
  CreditCard,
  BookOpen,
  ShieldCheck,
  UploadCloud,
  ImagePlus,
  LoaderCircle,
  Eye,
  EyeOff,
  LockKeyhole,
  CalendarDays,
  Hash,
  type LucideIcon,
} from "lucide-react";
import {
  verifyDemoOtp,
  isStrongPassword,
} from "../../lib/auth";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";
import "../../styles/auth.css";
// =====================================================
// CONSTANTS AND TYPES
// =====================================================
const DOCUMENT_BUCKET = "student-documents";
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_FILE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
type AcademicYear = "FY" | "SY" | "TY";
type Course =
  | "BMS"
  | "BBA"
  | "BCom"
  | "BSc CS"
  | "BSc IT"
  | "Other";
interface RegistrationForm {
  firstName: string;
  middleName: string;
  lastName: string;
  phone: string;
  email: string;
  otpVerified: boolean;
  password: string;
  academicYear: AcademicYear | "";
  course: Course | "";
  customCourse: string;
  rollNumber: string;
  dateOfBirth: string;
  profilePhotoName: string;
  collegeIdFileName: string;
}
const initialForm: RegistrationForm = {
  firstName: "",
  middleName: "",
  lastName: "",
  phone: "",
  email: "",
  otpVerified: false,
  password: "",
  academicYear: "",
  course: "",
  customCourse: "",
  rollNumber: "",
  dateOfBirth: "",
  profilePhotoName: "",
  collegeIdFileName: "",
};
const steps = [
  { number: 1, label: "Personal", icon: UserRound },
  { number: 2, label: "Verify", icon: Smartphone },
  { number: 3, label: "Password", icon: LockKeyhole },
  { number: 4, label: "Identity", icon: Camera },
  { number: 5, label: "Academic", icon: BookOpen },
];
// =====================================================
// NAME HELPERS
// =====================================================
function sanitizeName(value: string): string {
  return value.replace(/[^\p{L}\p{M}\s'’-]/gu, "");
}
function isValidPersonName(
  value: string,
  required = false,
): boolean {
  const name = value.trim();
  if (!name) {
    return !required;
  }
  return /^[\p{L}\p{M}]+(?:[ '-’][\p{L}\p{M}]+)*$/u.test(name);
}
// =====================================================
// DATE HELPER
// =====================================================
function getTodayDate(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
// =====================================================
// DOCUMENT UPLOAD HELPER
// =====================================================
async function uploadStudentDocument(
  userId: string,
  file: File,
  folder: "profile-photo" | "college-id",
): Promise<string> {
  const safeFileName = file.name.replace(
    /[^a-zA-Z0-9._-]/g,
    "_",
  );
  const filePath = [
    userId,
    folder,
    `${crypto.randomUUID()}-${safeFileName}`,
  ].join("/");
  const { data, error } = await supabase.storage
    .from(DOCUMENT_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });
  if (error) {
    throw new Error(
      `Unable to upload ${
        folder === "profile-photo"
          ? "profile photograph"
          : "college ID"
      }: ${error.message}`,
    );
  }
  return data.path;
}
// =====================================================
// UPLOAD CARD
// =====================================================
interface UploadCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  preview: string;
  fileName: string;
  circularPreview?: boolean;
  onAdjust?: () => void;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}
function UploadCard({
  title,
  description,
  icon: Icon,
  preview,
  fileName,
  circularPreview = false,
  onAdjust,
  onChange,
  onRemove,
}: UploadCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-[#38302A] dark:bg-[#191613]">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-[#FFF1E7] p-2.5 text-[#C95B1D] dark:bg-[#302014] dark:text-orange-300">
          <Icon size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-white">
            {title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            {description}
          </p>
        </div>
      </div>
      {preview ? (
        <div className="mt-4">
          <img
            src={preview}
            alt={title}
            className={
              circularPreview
                ? "mx-auto h-36 w-36 rounded-full border border-slate-200 object-cover dark:border-[#38302A]"
                : "h-36 w-full rounded-xl border border-slate-200 bg-[#FAF7F3] object-contain dark:border-[#38302A] dark:bg-[#100E0C]"
            }
          />
          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="truncate text-xs text-slate-500">
              {fileName}
            </p>
            <div className="flex shrink-0 items-center gap-3">
              {onAdjust && (
                <button
                  type="button"
                  onClick={onAdjust}
                  className="text-xs font-semibold text-[#C95B1D] transition hover:text-[#DD5711] dark:text-orange-300"
                >
                  Adjust crop
                </button>
              )}
              <button
                type="button"
                onClick={onRemove}
                className="text-xs font-semibold text-red-600 transition hover:text-red-800"
              >
                Change
              </button>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 dark:bg-[#172B22]">
            <CheckCircle2
              size={14}
              className="shrink-0 text-emerald-600 dark:text-emerald-300"
            />
            <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
              Cropped photo selected — locked after registration
            </span>
          </div>
        </div>
      ) : (
        <label className="mt-4 flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-[#FAF7F3] px-4 py-5 text-center transition hover:border-orange-400 hover:bg-orange-50/50 dark:border-[#51443A] dark:bg-[#100E0C]">
          <UploadCloud
            size={25}
            className="text-slate-400"
          />
          <span className="mt-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
            Choose image
          </span>
          <span className="mt-1 text-[10px] text-slate-400">
            JPG, PNG or WEBP · Max 5 MB
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onChange}
            className="sr-only"
          />
        </label>
      )}
    </div>
  );
}
// =====================================================
// PROFILE PHOTO CROP EDITOR
// Uses native browser APIs; no additional dependency.
// =====================================================

interface PhotoCropDialogProps {
  imageUrl: string;
  onCancel: () => void;
  onConfirm: (file: File) => void;
}

const PHOTO_CROP_SIZE = 280;
const PHOTO_OUTPUT_SIZE = 512;

function PhotoCropDialog({ imageUrl, onCancel, onConfirm }: PhotoCropDialogProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const dragStart = useRef<{
    pointerId: number;
    pointerX: number;
    pointerY: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [processing, setProcessing] = useState(false);
  const [cropError, setCropError] = useState("");

  const imageLoaded = imageSize.width > 0 && imageSize.height > 0;
  const baseScale = imageLoaded
    ? Math.max(PHOTO_CROP_SIZE / imageSize.width, PHOTO_CROP_SIZE / imageSize.height)
    : 1;
  const renderedWidth = imageSize.width * baseScale * zoom;
  const renderedHeight = imageSize.height * baseScale * zoom;
  const imageLeft = (PHOTO_CROP_SIZE - renderedWidth) / 2 + offset.x;
  const imageTop = (PHOTO_CROP_SIZE - renderedHeight) / 2 + offset.y;

  function clampOffset(x: number, y: number, zoomValue: number) {
    const scale = baseScale * zoomValue;
    const maxX = Math.max(0, (imageSize.width * scale - PHOTO_CROP_SIZE) / 2);
    const maxY = Math.max(0, (imageSize.height * scale - PHOTO_CROP_SIZE) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!imageLoaded || processing) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = {
      pointerId: event.pointerId,
      pointerX: event.clientX,
      pointerY: event.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const start = dragStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    setOffset(
      clampOffset(
        start.offsetX + event.clientX - start.pointerX,
        start.offsetY + event.clientY - start.pointerY,
        zoom,
      ),
    );
  }

  function handlePointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragStart.current?.pointerId === event.pointerId) {
      dragStart.current = null;
    }
  }

  async function confirmCrop() {
    const image = imageRef.current;
    if (!image || !imageLoaded || processing) return;

    setProcessing(true);
    setCropError("");

    try {
      const canvas = document.createElement("canvas");
      canvas.width = PHOTO_OUTPUT_SIZE;
      canvas.height = PHOTO_OUTPUT_SIZE;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Your browser could not prepare the profile photo.");

      const scale = baseScale * zoom;
      const sourceSize = PHOTO_CROP_SIZE / scale;
      const sourceX = Math.max(0, Math.min(image.naturalWidth - sourceSize, -imageLeft / scale));
      const sourceY = Math.max(0, Math.min(image.naturalHeight - sourceSize, -imageTop / scale));

      context.drawImage(
        image,
        sourceX,
        sourceY,
        sourceSize,
        sourceSize,
        0,
        0,
        PHOTO_OUTPUT_SIZE,
        PHOTO_OUTPUT_SIZE,
      );

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => result ? resolve(result) : reject(new Error("Could not create the cropped image.")),
          "image/jpeg",
          0.92,
        );
      });

      const croppedFile = new File(
        [blob],
        `campusflow-profile-${Date.now()}.jpg`,
        { type: "image/jpeg", lastModified: Date.now() },
      );
      onConfirm(croppedFile);
    } catch (error) {
      setCropError(
        error instanceof Error
          ? error.message
          : "Unable to crop this image. Please try another photo.",
      );
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-crop-title"
        className="max-h-[95vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#E9E1DA] bg-white p-5 shadow-2xl dark:border-[#38302A] dark:bg-[#191613] sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 id="photo-crop-title" className="text-lg font-bold text-slate-900 dark:text-white">
              Adjust your profile photo
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Drag to reposition your face and zoom until it fits the circle.
            </p>
          </div>
          <div className="rounded-xl bg-[#FFF1E7] p-2 text-[#C95B1D] dark:bg-[#302014] dark:text-orange-300">
            <Crop size={19} />
          </div>
        </div>

        <div className="mt-5 flex justify-center">
          <div
            className="relative h-[280px] w-[280px] touch-none select-none overflow-hidden rounded-full border-4 border-[#F36B21] bg-slate-100 shadow-inner dark:bg-[#100E0C]"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            style={{ cursor: imageLoaded ? "grab" : "wait" }}
          >
            <img
              ref={imageRef}
              src={imageUrl}
              alt="Profile photo crop source"
              draggable={false}
              onLoad={(event) => {
                setImageSize({
                  width: event.currentTarget.naturalWidth,
                  height: event.currentTarget.naturalHeight,
                });
                setOffset({ x: 0, y: 0 });
                setZoom(1);
                setCropError("");
              }}
              onError={() => setCropError("This image could not be opened. Please choose another photo.")}
              className="pointer-events-none absolute max-w-none"
              style={imageLoaded
                ? { width: renderedWidth, height: renderedHeight, left: imageLeft, top: imageTop }
                : { visibility: "hidden" }}
            />
            {!imageLoaded && !cropError && (
              <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500">
                Loading photograph...
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 rounded-full border border-white/70" />
          </div>
        </div>

        <p className="mt-3 text-center text-[11px] text-slate-400">
          Only the area inside the circle will be used for your profile photo.
        </p>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="profile-photo-zoom" className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Zoom
            </label>
            <span className="text-xs tabular-nums text-slate-500">{zoom.toFixed(2)}×</span>
          </div>
          <input
            id="profile-photo-zoom"
            type="range"
            min="1"
            max="3"
            step="0.05"
            value={zoom}
            disabled={!imageLoaded || processing}
            onChange={(event) => {
              const nextZoom = Number(event.target.value);
              setZoom(nextZoom);
              setOffset((previous) => clampOffset(previous.x, previous.y, nextZoom));
            }}
            className="w-full accent-[#F36B21]"
          />
          <div className="mt-1 flex justify-between text-[10px] text-slate-400">
            <span>Fit</span>
            <span>Zoom in</span>
          </div>
        </div>

        {cropError && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {cropError}
          </p>
        )}

        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={processing}
            className="min-h-12 flex-1 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 disabled:opacity-50 dark:border-[#38302A] dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void confirmCrop()}
            disabled={!imageLoaded || processing}
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#F36B21] px-4 text-sm font-semibold text-white transition hover:bg-[#DD5711] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {processing ? <LoaderCircle size={16} className="animate-spin" /> : <Check size={16} />}
            {processing ? "Preparing photo..." : "Use this photo"}
          </button>
        </div>
      </section>
    </div>
  );
}

// =====================================================
// REGISTRATION COMPONENT
// =====================================================
export default function Register() {
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<RegistrationForm>(
    initialForm,
  );
  const [otp, setOtp] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoSourcePreview, setPhotoSourcePreview] = useState("");
  const [isPhotoCropOpen, setIsPhotoCropOpen] = useState(false);
  const [idPreview, setIdPreview] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [collegeIdFile, setCollegeIdFile] = useState<File | null>(null);
  // Release each temporary image URL independently so changing one
  // preview never revokes another preview that is still being displayed.
  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  useEffect(() => {
    return () => {
      if (photoSourcePreview) URL.revokeObjectURL(photoSourcePreview);
    };
  }, [photoSourcePreview]);

  useEffect(() => {
    return () => {
      if (idPreview) URL.revokeObjectURL(idPreview);
    };
  }, [idPreview]);

  // ===================================================

  // FORM HELPERS
  // ===================================================
  function updateField<K extends keyof RegistrationForm>(
    field: K,
    value: RegistrationForm[K],
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
    setError("");
  }
  function goBack() {
    if (submitting) return;
    setError("");
    setStep((previous) => Math.max(1, previous - 1));
  }
  // ===================================================
  // STEP 1 — PERSONAL INFORMATION
  // ===================================================
  function validatePersonalDetails(): boolean {
    const firstName = form.firstName.trim();
    const middleName = form.middleName.trim();
    const lastName = form.lastName.trim();
    const phone = form.phone.trim();
    const email = form.email.trim().toLowerCase();
    if (!firstName || !lastName || !phone || !email) {
      setError("Please complete all required personal details.");
      return false;
    }
    if (
      !isValidPersonName(firstName, true) ||
      !isValidPersonName(middleName) ||
      !isValidPersonName(lastName, true)
    ) {
      setError(
        "Names can contain letters, spaces, hyphens and apostrophes only.",
      );
      return false;
    }
    if (!/^\d{10}$/.test(phone)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return false;
    }
    if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(email)) {
      setError("Only valid Gmail addresses ending in @gmail.com are accepted.");
      return false;
    }
    return true;
  }
  // ===================================================
  // STEP 2 — DEMO OTP VERIFICATION
  // ===================================================
  function handleOtpVerification(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (!verifyDemoOtp(otp)) {
      setError("Incorrect OTP. Please try again.");
      return;
    }
    updateField("otpVerified", true);
    setOtp("");
    setStep(3);
    setError("");
  }
  // ===================================================
  // STEP 3 — PASSWORD VALIDATION
  // ===================================================
  function handlePasswordContinue() {
    if (!isStrongPassword(form.password)) {
      setError(
        "Use at least 8 characters with uppercase, lowercase, a number and a special character.",
      );
      return;
    }
    if (form.password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }
    setError("");
    setStep(4);
  }
  // ===================================================
  // STEP 4 — FILE VALIDATION
  // ===================================================
  function handleFile(
    event: ChangeEvent<HTMLInputElement>,
    type: "photo" | "collegeId",
  ) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (
      !ALLOWED_FILE_TYPES.includes(
        file.type as (typeof ALLOWED_FILE_TYPES)[number],
      )
    ) {
      setError("Please select a JPG, PNG or WEBP image.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("Image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }
    const preview = URL.createObjectURL(file);
    if (type === "photo") {
      // The original file is only a temporary crop source. The final
      // 512x512 JPEG is the version uploaded to private Storage.
      setPhotoSourcePreview(preview);
      setIsPhotoCropOpen(true);
    } else {
      setIdPreview((previous) => {
        if (previous) URL.revokeObjectURL(previous);
        return preview;
      });
      setCollegeIdFile(file);
      updateField("collegeIdFileName", file.name);
    }
    event.target.value = "";
  }
  function removeSelectedFile(type: "photo" | "collegeId") {
    if (type === "photo") {
      setPhotoPreview("");
      setPhotoSourcePreview("");
      setPhotoFile(null);
      setIsPhotoCropOpen(false);
      updateField("profilePhotoName", "");
    } else {
      setIdPreview("");
      setCollegeIdFile(null);
      updateField("collegeIdFileName", "");
    }
  }
  // ===================================================
  // STEP 5 — VALIDATE ACADEMIC DETAILS
  // ===================================================
  function handleAcademicContinue() {
    if (!form.academicYear || !form.course) {
      setError("Please select your academic year and course.");
      return;
    }
    if (
      form.course === "Other" &&
      !form.customCourse.trim()
    ) {
      setError("Please enter your course or branch.");
      return;
    }
    // Exactly seven numeric digits.
    if (!/^[0-9]{7}$/.test(form.rollNumber)) {
      setError("College roll number must contain exactly 7 digits.");
      return;
    }
    // Required DOB and future-date validation.
    if (!form.dateOfBirth) {
      setError("Please select your date of birth.");
      return;
    }
    const birthDate = new Date(`${form.dateOfBirth}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (
      Number.isNaN(birthDate.getTime()) ||
      birthDate > today
    ) {
      setError("Please enter a valid date of birth. Future dates are not allowed.");
      return;
    }
    if (!photoFile || !collegeIdFile) {
      setError(
        "Please upload both your profile photograph and college ID.",
      );
      return;
    }
    if (!form.otpVerified) {
      setError("Please complete phone verification first.");
      return;
    }
    void completeRegistration();
  }
  // ===================================================
  // STEP 5 — SUPABASE REGISTRATION
  // ===================================================
  async function completeRegistration() {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    const uploadedPaths: string[] = [];
    try {
      const normalizedEmail = form.email.trim().toLowerCase();
      const normalizedPhone = `+91${form.phone.trim()}`;
      // -----------------------------------------------
      // 1. CHECK EXISTING SESSION
      // -----------------------------------------------
      const {
        data: sessionData,
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError) {
        throw new Error(sessionError.message);
      }
      let user = sessionData.session?.user ?? null;
      // -----------------------------------------------
      // 2. CREATE OR RESUME AUTH ACCOUNT
      // -----------------------------------------------
      if (user) {
        if (user.email?.toLowerCase() !== normalizedEmail) {
          throw new Error(
            "Another account is signed in. Sign out before registering this email.",
          );
        }
        const {
          data: existingProfile,
          error: lookupError,
        } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();
        if (lookupError) {
          throw new Error(
            `Unable to check your profile: ${lookupError.message}`,
          );
        }
        if (
          existingProfile &&
          existingProfile.role !== "student"
        ) {
          throw new Error("This account is not a student account.");
        }
      } else {
        const {
          data,
          error: signUpError,
        } = await supabase.auth.signUp({
          email: normalizedEmail,
          password: form.password,
          options: {
            data: {
              first_name: form.firstName.trim(),
              middle_name: form.middleName.trim(),
              last_name: form.lastName.trim(),
              phone: normalizedPhone,
            },
          },
        });
        if (signUpError) {
          throw new Error(
            `Account creation failed: ${signUpError.message}`,
          );
        }
        if (!data.user) {
          throw new Error("Supabase did not return a user account.");
        }
        let activeSession = data.session;
        // Retrieve the persisted session if needed.
        if (!activeSession) {
          const {
            data: refreshedData,
            error: refreshedError,
          } = await supabase.auth.getSession();
          if (refreshedError) {
            throw new Error(refreshedError.message);
          }
          activeSession = refreshedData.session;
        }
        // Final fallback: sign in with the submitted credentials.
        if (!activeSession) {
          const {
            data: loginData,
            error: loginError,
          } = await supabase.auth.signInWithPassword({
            email: normalizedEmail,
            password: form.password,
          });
          if (loginError) {
            throw new Error(
              `Account may have been created, but login failed: ${loginError.message}`,
            );
          }
          activeSession = loginData.session;
        }
        if (!activeSession) {
          throw new Error(
            "Supabase did not create an active session. Check your email confirmation settings.",
          );
        }
        user = activeSession.user;
      }
      if (!user) {
        throw new Error(
          "Unable to establish your Supabase account session.",
        );
      }
      // -----------------------------------------------
      // 3. VERIFY PROFILE
      // -----------------------------------------------
      const {
        data: existingProfile,
        error: profileLookupError,
      } = await supabase
        .from("profiles")
        .select(
          "id, role, profile_photo_path, college_id_file_path",
        )
        .eq("id", user.id)
        .maybeSingle();
      if (profileLookupError) {
        throw new Error(
          `Unable to retrieve your student profile: ${profileLookupError.message}`,
        );
      }
      if (!existingProfile) {
        throw new Error(
          "Your Auth account exists, but its CampusFlow profile was not created. Contact administration before trying another email.",
        );
      }
      if (existingProfile.role !== "student") {
        throw new Error(
          "Only student accounts can use student registration.",
        );
      }
      // -----------------------------------------------
      // 4. UPLOAD PROFILE PHOTOGRAPH
      // -----------------------------------------------
      let profilePhotoPath =
        existingProfile.profile_photo_path as string | null;
      if (!profilePhotoPath) {
        profilePhotoPath = await uploadStudentDocument(
          user.id,
          photoFile!,
          "profile-photo",
        );
        uploadedPaths.push(profilePhotoPath);
      }
      // -----------------------------------------------
      // 5. UPLOAD COLLEGE ID
      // -----------------------------------------------
      let collegeIdPath =
        existingProfile.college_id_file_path as string | null;
      if (!collegeIdPath) {
        collegeIdPath = await uploadStudentDocument(
          user.id,
          collegeIdFile!,
          "college-id",
        );
        uploadedPaths.push(collegeIdPath);
      }
      // -----------------------------------------------
      // 6. SAVE ALL PROFILE DETAILS
      // -----------------------------------------------
      const {
        data: savedProfile,
        error: updateError,
      } = await supabase
        .from("profiles")
        .update({
          first_name: form.firstName.trim(),
          middle_name: form.middleName.trim() || null,
          last_name: form.lastName.trim(),
          phone: normalizedPhone,
          academic_year: form.academicYear,
          course: form.course,
          custom_course:
            form.course === "Other"
              ? form.customCourse.trim()
              : null,
          roll_number: form.rollNumber,
          date_of_birth: form.dateOfBirth,
          profile_photo_path: profilePhotoPath,
          college_id_file_path: collegeIdPath,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id)
        .select("id")
        .single();
      if (updateError || !savedProfile) {
        throw new Error(
          `Your account exists, but your profile could not be saved: ${
            updateError?.message ?? "No profile was updated."
          }`,
        );
      }
      // -----------------------------------------------
      // 7. REFRESH AUTH CONTEXT
      // -----------------------------------------------
      await refreshProfile();
      // -----------------------------------------------
      // 8. SUCCESS
      // -----------------------------------------------
      setForm((previous) => ({
        ...previous,
        password: "",
      }));
      setConfirmPassword("");
      setOtp("");
      setStep(6);
    } catch (err) {
      console.error(
        "CampusFlow registration error:",
        err,
      );
      // Clean up only the files uploaded by this attempt.
      if (uploadedPaths.length > 0) {
        const {
          error: cleanupError,
        } = await supabase.storage
          .from(DOCUMENT_BUCKET)
          .remove(uploadedPaths);
        if (cleanupError) {
          console.error(
            "Document cleanup error:",
            cleanupError,
          );
        }
      }
      setError(
        err instanceof Error
          ? err.message
          : "Registration failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }
  // ===================================================
  // DASHBOARD REDIRECT
  // ===================================================
  async function continueToPortal() {
    if (redirecting) return;
    setError("");
    setRedirecting(true);
    try {
      const {
        data: sessionData,
        error: sessionError,
      } = await supabase.auth.getSession();
      if (sessionError) {
        throw sessionError;
      }
      const session = sessionData.session;
      if (!session) {
        navigate("/login", {
          replace: true,
          state: {
            from: "/student/dashboard",
          },
        });
        return;
      }
      const {
        data: profile,
        error: profileError,
      } = await supabase
        .from("profiles")
        .select("id, role, account_status")
        .eq("id", session.user.id)
        .single();
      if (profileError) {
        throw new Error(
          `Unable to load your student profile: ${profileError.message}`,
        );
      }
      if (profile.role !== "student") {
        throw new Error(
          "This account does not have student access.",
        );
      }
      if (profile.account_status !== "active") {
        throw new Error(
          "Your account is not active. Please contact college administration.",
        );
      }
      await refreshProfile();
      navigate("/student/dashboard", {
        replace: true,
      });
    } catch (err) {
      console.error(
        "CampusFlow dashboard redirect error:",
        err,
      );
      setError(
        err instanceof Error
          ? err.message
          : "Unable to open the student dashboard.",
      );
    } finally {
      setRedirecting(false);
    }
  }
  // ===================================================
  // REGISTRATION SUCCESS SCREEN
  // ===================================================
  if (step === 6) {
    return (
      <main className="auth-form-panel flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4 py-10 dark:bg-[#100E0C]">
        <div className="auth-form-card w-full max-w-md rounded-3xl border border-[#E9E1DA] bg-white p-7 text-center shadow-xl sm:p-9 dark:border-[#38302A] dark:bg-[#191613]">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950">
            <CheckCircle2 size={36} />
          </div>
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Registration successful!
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            Welcome to CampusFlow, {form.firstName}. Your account and
            registration details have been saved successfully.
          </p>
          <div className="mt-6 rounded-xl bg-amber-50 p-4 text-left dark:bg-amber-950">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <ShieldCheck size={17} />
              <span className="text-xs font-semibold">
                Document verification pending
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
              Your uploaded documents will be reviewed by college
              administration. Your profile photograph and college ID
              are now locked and cannot be replaced through CampusFlow.
            </p>
          </div>
          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-700"
            >
              {error}
            </div>
          )}
          <button
            type="button"
            onClick={() => void continueToPortal()}
            disabled={redirecting}
            className="auth-leather-button mt-6 flex min-h-14 w-full items-center justify-center gap-2 px-5 py-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            {redirecting ? (
              <>
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
                Opening student dashboard...
              </>
            ) : (
              <>
                Enter CampusFlow
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </div>
      </main>
    );
  }
  // ===================================================
  // MAIN REGISTRATION PAGE
  // ===================================================
  return (
    <main className="auth-register-root flex min-h-screen bg-[#FAF8F5] dark:bg-[#0B0A09] lg:flex-row-reverse">
      {isPhotoCropOpen && photoSourcePreview && (
        <PhotoCropDialog
          imageUrl={photoSourcePreview}
          onCancel={() => setIsPhotoCropOpen(false)}
          onConfirm={(croppedFile) => {
            setPhotoPreview(URL.createObjectURL(croppedFile));
            setPhotoFile(croppedFile);
            updateField("profilePhotoName", croppedFile.name);
            setIsPhotoCropOpen(false);
          }}
        />
      )}

      {/* RIGHT VISUAL PANEL */}
      <aside className="auth-visual-panel relative hidden w-[46%] flex-col justify-between overflow-hidden p-10 text-white lg:flex">
        <div className="auth-scene-orb" />
        <div className="auth-scene-water" />
        <div className="auth-scene-stone" />
        <Link
          to="/"
          className="relative z-10 inline-flex items-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/30 bg-white/15 backdrop-blur-sm">
            <GraduationCap size={25} />
          </div>
          <div>
            <span className="block text-xl font-bold tracking-tight">
              CampusFlow
            </span>
            <span className="text-[10px] tracking-[1.5px] text-white/75">
              YOUR CAMPUS. CONNECTED.
            </span>
          </div>
        </Link>
        <div className="auth-visual-copy relative z-10 max-w-lg">
          <span className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-semibold tracking-[1.7px] backdrop-blur-sm">
            STUDENT COMMUNITY
          </span>
          <h2 className="mt-6 text-4xl font-bold leading-[1.12] tracking-tight xl:text-5xl">
            Your campus journey,
            <br />
            starts here.
          </h2>
          <p className="mt-5 max-w-sm text-sm leading-7 text-white/85">
            Discover opportunities, learn new skills, connect with your
            campus and build your future — all in one place.
          </p>
          <div className="mt-8 flex items-center gap-3">
            <div className="flex -space-x-2">
              {["A", "S", "M", "R"].map((letter) => (
                <div
                  key={letter}
                  className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white/70 bg-[#6C8F72] text-[10px] font-bold text-white shadow-sm"
                >
                  {letter}
                </div>
              ))}
            </div>
            <span className="text-xs text-white/85">
              Built for your campus community
            </span>
          </div>
        </div>
        <p className="relative z-10 text-[10px] text-white/65">
          © 2026 CampusFlow · Student ecosystem
        </p>
      </aside>
      {/* LEFT REGISTRATION SECTION */}
      <section className="auth-form-panel flex min-h-screen min-w-0 flex-1 flex-col items-center justify-center px-4 py-8 sm:px-8">
        <div className="w-full max-w-[530px]">
          {/* MOBILE BRAND */}
          <div className="mb-7 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F36B21] text-white">
                <GraduationCap size={21} />
              </div>
              <span className="font-bold text-slate-900 dark:text-white">
                CampusFlow
              </span>
            </div>
            <span className="text-[10px] text-slate-400">
              Student registration
            </span>
          </div>
          {/* PAGE HEADING */}
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[1.5px] text-[#C95B1D] dark:text-orange-300">
              CREATE YOUR ACCOUNT
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Join your campus community.
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Complete your profile to access CampusFlow.
            </p>
          </div>
          {/* PROGRESS INDICATOR */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              {steps.map((item, index) => {
                const Icon = item.icon;
                const completed = step > item.number;
                const active = step === item.number;
                return (
                  <div
                    key={item.number}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <div className="flex w-full items-center">
                      {index > 0 && (
                        <div
                          className={`h-0.5 flex-1 ${
                            completed || active
                              ? "bg-[#F36B21]"
                              : "bg-slate-200"
                          }`}
                        />
                      )}
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 transition ${
                          completed
                            ? "border-[#F36B21] bg-[#F36B21] text-white"
                            : active
                              ? "border-[#F36B21] bg-[#FFF1E7] text-[#C95B1D]"
                              : "border-slate-200 bg-white text-slate-400"
                        }`}
                      >
                        {completed ? (
                          <Check size={16} />
                        ) : (
                          <Icon size={16} />
                        )}
                      </div>
                      {index < steps.length - 1 && (
                        <div
                          className={`h-0.5 flex-1 ${
                            completed
                              ? "bg-[#F36B21]"
                              : "bg-slate-200"
                          }`}
                        />
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-semibold ${
                        active || completed
                          ? "text-[#A84916]"
                          : "text-slate-400"
                      }`}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          {/* FORM CARD */}
          <div className="auth-form-card rounded-2xl border border-[#E9E1DA] bg-white p-5 shadow-sm sm:p-7">
            {/* =========================================
                STEP 1 — PERSONAL DETAILS
            ========================================= */}
            {step === 1 && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (validatePersonalDetails()) {
                    setStep(2);
                  }
                }}
                className="space-y-5"
              >
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Personal information
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Tell us a little about yourself.
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    {
                      field: "firstName" as const,
                      label: "First name",
                      placeholder: "First name",
                    },
                    {
                      field: "middleName" as const,
                      label: "Middle name",
                      placeholder: "Middle name",
                    },
                    {
                      field: "lastName" as const,
                      label: "Last name",
                      placeholder: "Last name",
                    },
                  ].map((item) => (
                    <label
                      key={item.field}
                      className="block"
                    >
                      <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {item.label}
                        {item.field !== "middleName" && (
                          <span className="text-red-500"> *</span>
                        )}
                      </span>
                      <input
                        value={form[item.field]}
                        onChange={(event) =>
                          updateField(
                            item.field,
                            sanitizeName(event.target.value),
                          )
                        }
                        placeholder={item.placeholder}
                        required={item.field !== "middleName"}
                        className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-300 focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                      />
                    </label>
                  ))}
                </div>
                {/* PHONE NUMBER */}
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Phone number <span className="text-red-500">*</span>
                  </span>
                  <div className="flex gap-2">
                    <div className="flex min-h-11 items-center rounded-xl border border-slate-200 bg-[#FAF7F3] px-3 text-xs font-semibold text-slate-600 dark:border-[#38302A] dark:bg-[#100E0C] dark:text-slate-300">
                      +91
                    </div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      value={form.phone}
                      onChange={(event) => {
                        const digits = event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 10);
                        setForm((previous) => ({
                          ...previous,
                          phone: digits,
                          otpVerified: false,
                        }));
                        setError("");
                      }}
                      placeholder="10-digit mobile number"
                      maxLength={10}
                      minLength={10}
                      pattern="[0-9]{10}"
                      required
                      className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none transition placeholder:text-slate-300 focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                    />
                  </div>
                  <p className="mt-1.5 text-[10px] text-slate-400">
                    Enter exactly 10 digits. Country code +91 is added automatically.
                  </p>
                </label>
                {/* GMAIL */}
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Gmail address <span className="text-red-500">*</span>
                  </span>
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) =>
                      updateField(
                        "email",
                        event.target.value.toLowerCase(),
                      )
                    }
                    placeholder="you@gmail.com"
                    required
                    className="min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none transition placeholder:text-slate-300 focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                  />
                  <p className="mt-1.5 text-[10px] text-slate-400">
                    Only Gmail addresses ending in @gmail.com are accepted.
                  </p>
                </label>
                <button
                  type="submit"
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F36B21] px-4 text-sm font-semibold text-white shadow-lg shadow-orange-900/10 transition hover:bg-[#DD5711]"
                >
                  Continue
                  <ArrowRight size={17} />
                </button>
              </form>
            )}
            {/* =========================================
                STEP 2 — OTP
            ========================================= */}
            {step === 2 && (
              <form
                onSubmit={handleOtpVerification}
                className="space-y-5"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF1E7] text-[#C95B1D] dark:bg-[#302014] dark:text-orange-300">
                  <Smartphone size={26} />
                </div>
                <div className="text-center">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Verify your phone number
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    Enter the OTP to verify your number ending in{" "}
                    {form.phone.slice(-4)}.
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center dark:border-amber-900 dark:bg-amber-950">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    Prototype demo OTP
                  </p>
                  <p className="mt-1 text-2xl font-bold tracking-[6px] text-amber-900 dark:text-amber-200">
                    123456
                  </p>
                  <p className="mt-1 text-[10px] text-amber-700 dark:text-amber-300">
                    Simulated verification. No SMS is sent.
                  </p>
                </div>
                <label className="block">
                  <span className="mb-2 block text-center text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Enter verification code
                  </span>
                  <input
                    value={otp}
                    onChange={(event) => {
                      setOtp(
                        event.target.value
                          .replace(/\D/g, "")
                          .slice(0, 6),
                      );
                      setError("");
                    }}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    maxLength={6}
                    required
                    className="min-h-14 w-full rounded-xl border border-slate-200 text-center text-2xl font-bold tracking-[10px] text-slate-900 outline-none focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                  />
                </label>
                <button
                  type="submit"
                  disabled={otp.length !== 6}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#F36B21] px-4 text-sm font-semibold text-white transition hover:bg-[#DD5711] disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  Verify and continue
                  <ArrowRight size={17} />
                </button>
                <button
                  type="button"
                  onClick={goBack}
                  className="flex w-full items-center justify-center gap-2 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white"
                >
                  <ArrowLeft size={14} />
                  Change phone number
                </button>
              </form>
            )}
            {/* =========================================
                STEP 3 — PASSWORD
            ========================================= */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF1E7] text-[#C95B1D] dark:bg-[#302014] dark:text-orange-300">
                  <LockKeyhole size={26} />
                </div>
                <div className="text-center">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Create your password
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    Set a password to secure your CampusFlow account.
                  </p>
                </div>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Password
                  </span>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={form.password}
                      onChange={(event) =>
                        updateField("password", event.target.value)
                      }
                      placeholder="Create a strong password"
                      maxLength={64}
                      className="min-h-12 w-full rounded-xl border border-slate-200 px-3 pr-12 text-sm outline-none transition focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword((value) => !value)
                      }
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Confirm password
                  </span>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        setError("");
                      }}
                      placeholder="Re-enter your password"
                      maxLength={64}
                      className="min-h-12 w-full rounded-xl border border-slate-200 px-3 pr-12 text-sm outline-none transition focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword((value) => !value)
                      }
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white"
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={17} />
                      ) : (
                        <Eye size={17} />
                      )}
                    </button>
                  </div>
                </label>
                <div className="rounded-xl bg-[#FAF7F3] p-3 dark:bg-[#100E0C]">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Password requirements
                  </p>
                  <ul className="mt-2 space-y-1 text-[11px] text-slate-500">
                    <li>At least 8 characters</li>
                    <li>One uppercase letter</li>
                    <li>One lowercase letter</li>
                    <li>One number</li>
                    <li>One special character</li>
                  </ul>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={goBack}
                    className="flex min-h-12 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 dark:border-[#38302A] dark:text-slate-300"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={handlePasswordContinue}
                    className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#F36B21] px-4 text-sm font-semibold text-white transition hover:bg-[#DD5711]"
                  >
                    Continue
                    <ArrowRight size={17} />
                  </button>
                </div>
              </div>
            )}
            {/* =========================================
                STEP 4 — IDENTITY DOCUMENTS
            ========================================= */}
            {step === 4 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Identity verification details
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    Upload a photograph and your college ID card.
                    Admin will review these after registration.
                  </p>
                </div>
                <UploadCard
                  title="Profile photograph"
                  description="Upload a photo, then position and zoom your face inside the circular crop."
                  icon={ImagePlus}
                  preview={photoPreview}
                  fileName={form.profilePhotoName}
                  circularPreview
                  onAdjust={() => setIsPhotoCropOpen(true)}
                  onChange={(event) => handleFile(event, "photo")}
                  onRemove={() => removeSelectedFile("photo")}
                />
                <UploadCard
                  title="College ID card — front side"
                  description="Make sure your name and ID details are visible."
                  icon={CreditCard}
                  preview={idPreview}
                  fileName={form.collegeIdFileName}
                  onChange={(event) => handleFile(event, "collegeId")}
                  onRemove={() => removeSelectedFile("collegeId")}
                />
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
                  <ShieldCheck
                    size={16}
                    className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-300"
                  />
                  <div>
                    <p className="text-[11px] font-bold text-amber-800 dark:text-amber-200">
                      Permanent document submission
                    </p>
                    <p className="mt-1 text-[10px] leading-relaxed text-amber-700 dark:text-amber-300">
                      You can change your selected files before completing
                      registration. Once uploaded and saved, your profile
                      photograph and college ID cannot be replaced through
                      CampusFlow.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={goBack}
                    className="flex min-h-12 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 dark:border-[#38302A] dark:text-slate-300"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={!photoFile || !collegeIdFile}
                    onClick={() => {
                      setError("");
                      setStep(5);
                    }}
                    className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#F36B21] px-4 text-sm font-semibold text-white transition hover:bg-[#DD5711] disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    Save and continue
                    <ArrowRight size={17} />
                  </button>
                </div>
              </div>
            )}
            {/* =========================================
                STEP 5 — ACADEMIC DETAILS
            ========================================= */}
            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Academic information
                  </h3>
                  <p className="mt-1 text-xs text-slate-400">
                    Add your course, college roll number and date of birth.
                  </p>
                </div>
                {/* ACADEMIC YEAR */}
                <label className="block">
                  <span className="mb-2 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Academic year
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(["FY", "SY", "TY"] as AcademicYear[]).map(
                      (year) => (
                        <button
                          key={year}
                          type="button"
                          onClick={() =>
                            updateField("academicYear", year)
                          }
                          className={`min-h-12 rounded-xl border text-sm font-semibold transition ${
                            form.academicYear === year
                              ? "border-[#F36B21] bg-[#FFF1E7] text-[#A84916] dark:bg-[#302014] dark:text-orange-200"
                              : "border-slate-200 bg-white text-slate-500 hover:border-orange-300 dark:border-[#38302A] dark:bg-[#191613] dark:text-slate-300"
                          }`}
                        >
                          {year}
                        </button>
                      ),
                    )}
                  </div>
                </label>
                {/* COURSE */}
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Course / Branch
                  </span>
                  <select
                    value={form.course}
                    onChange={(event) =>
                      updateField(
                        "course",
                        event.target.value as Course | "",
                      )
                    }
                    className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                  >
                    <option value="">Select your course</option>
                    <option value="BMS">BMS</option>
                    <option value="BBA">BBA</option>
                    <option value="BCom">BCom</option>
                    <option value="BSc CS">BSc Computer Science</option>
                    <option value="BSc IT">BSc Information Technology</option>
                    <option value="Other">Other</option>
                  </select>
                </label>
                {/* CUSTOM COURSE */}
                {form.course === "Other" && (
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Enter course / branch
                    </span>
                    <input
                      value={form.customCourse}
                      onChange={(event) =>
                        updateField("customCourse", event.target.value)
                      }
                      placeholder="Enter your course name"
                      className="min-h-12 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                    />
                  </label>
                )}
                {/* COLLEGE ROLL NUMBER */}
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <Hash size={14} className="text-[#C95B1D]" />
                    College roll number
                    <span className="text-red-500">*</span>
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={form.rollNumber}
                    onChange={(event) => {
                      const digits = event.target.value
                        .replace(/\D/g, "")
                        .slice(0, 7);
                      updateField("rollNumber", digits);
                    }}
                    placeholder="Enter your 7-digit roll number"
                    maxLength={7}
                    minLength={7}
                    pattern="[0-9]{7}"
                    required
                    className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition placeholder:text-slate-300 focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-2">
                    <p className="text-[10px] text-slate-400">
                      Exactly 7 digits. Numbers only.
                    </p>
                    <p
                      className={`text-[10px] font-semibold ${
                        form.rollNumber.length === 7
                          ? "text-emerald-600"
                          : "text-slate-400"
                      }`}
                    >
                      {form.rollNumber.length}/7
                    </p>
                  </div>
                </label>
                {/* DATE OF BIRTH */}
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                    <CalendarDays size={14} className="text-[#C95B1D]" />
                    Date of birth
                    <span className="text-red-500">*</span>
                  </span>
                  <input
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(event) =>
                      updateField("dateOfBirth", event.target.value)
                    }
                    max={getTodayDate()}
                    required
                    className="min-h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-[#F36B21] focus:ring-4 focus:ring-orange-500/10 dark:border-[#38302A] dark:bg-[#191613] dark:text-white"
                  />
                  <p className="mt-1.5 text-[10px] text-slate-400">
                    Enter your date of birth as mentioned in your college records.
                  </p>
                </label>
                {/* REGISTRATION SUMMARY */}
                <div className="rounded-xl bg-[#FAF7F3] p-3 dark:bg-[#100E0C]">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Registration summary
                  </p>
                  <div className="mt-2 space-y-1.5 text-xs text-slate-500">
                    <p>
                      {form.firstName} {form.middleName}{" "}
                      {form.lastName}
                    </p>
                    <p>{form.email}</p>
                    <p>+91 {form.phone}</p>
                    <p>Course: {form.course === "Other" ? form.customCourse : form.course}</p>
                    <p>Year: {form.academicYear}</p>
                    <p>Roll number: {form.rollNumber}</p>
                    <p>Date of birth: {form.dateOfBirth}</p>
                    <p>Profile photo: {form.profilePhotoName}</p>
                    <p>College ID: {form.collegeIdFileName}</p>
                  </div>
                </div>
                {/* FINAL REGISTRATION ACTION */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={goBack}
                    disabled={submitting}
                    className="flex min-h-12 items-center justify-center rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600 disabled:opacity-60 dark:border-[#38302A] dark:text-slate-300"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleAcademicContinue}
                    className="auth-leather-button flex min-h-14 flex-1 items-center justify-center gap-2 px-4 text-sm disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <LoaderCircle
                        size={17}
                        className="animate-spin"
                      />
                    ) : (
                      <CheckCircle2 size={17} />
                    )}
                    {submitting
                      ? "Creating account..."
                      : "REGISTER"}
                  </button>
                </div>
              </div>
            )}
            {/* ERROR MESSAGE */}
            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-700"
              >
                {error}
              </div>
            )}
          </div>
          {/* FOOTER */}
          <p className="mt-5 text-center text-[10px] leading-relaxed text-slate-400">
            By registering, you agree to the college portal's
            terms and privacy policy.
          </p>
          <p className="mt-2 text-center text-[10px] text-slate-400">
            Already registered?{" "}
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="font-semibold text-[#C95B1D] hover:text-[#DD5711] dark:text-orange-300"
            >
              Sign in
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}