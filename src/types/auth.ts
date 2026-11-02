export type UserRole =
  | "student"
  | "admin"
  | "faculty"
  | "hackathon-head"
  | "resource-manager"
  | "verification-admin";

export type AcademicYear = "FY" | "SY" | "TY";

export type Course =
  | "BMS"
  | "BBA"
  | "BCom"
  | "BSc CS"
  | "BSc IT"
  | "Other";

export type VerificationStatus =
  | "pending"
  | "verified"
  | "rejected";

export type AccountStatus =
  | "active"
  | "restricted"
  | "inactive";

export interface StudentProfile {
  id: string;

  firstName: string;
  middleName: string;
  lastName: string;

  phone: string;
  email: string;

  academicYear: AcademicYear;
  course: Course;
  customCourse?: string;

  profilePhotoName: string;
  collegeIdFileName: string;

  // Password is never stored in plain text.
  passwordHash?: string;
  passwordSalt?: string;

  verificationStatus: VerificationStatus;
  verificationReason?: string;

  accountStatus: AccountStatus;

  createdAt: string;
  lastSeen?: string;
}

export interface AuthSession {
  userId: string;
  role: UserRole;
  authenticated: boolean;
  createdAt: string;
}

export interface RegistrationFormData {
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

  profilePhotoName: string;
  collegeIdFileName: string;
}