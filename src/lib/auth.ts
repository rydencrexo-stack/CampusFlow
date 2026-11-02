import type {
  StudentProfile,
  AuthSession,
  RegistrationFormData,
} from "../types/auth";

import {
  readStorage,
  writeStorage,
  removeStorage,
  STORAGE_KEYS,
} from "./storage";

// Prototype-only OTP. Real SMS verification is not connected.
export const DEMO_OTP = "123456";

// Primary Central Admin prototype credentials.
export const DEMO_ADMIN_EMAIL = "trcac@admin.in";
export const DEMO_ADMIN_PASSWORD = "Admin@123";

const PASSWORD_ITERATIONS = 210000;
const ADMIN_ACCOUNTS_KEY = "campusflow_admin_accounts";

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

export interface AdminAccountSummary {
  id: string;
  fullName: string;
  username: string;
  email: string;
  status: "active" | "inactive";
  createdAt: string;
  revokedAt?: string;
}

interface AdminAccountRecord extends AdminAccountSummary {
  passwordHash: string;
  passwordSalt: string;
}

export interface CreateAdminAccountData {
  fullName: string;
  username: string;
  email: string;
  password: string;
}

function createId(): string {
  return crypto.randomUUID();
}

// Validate names.
function isValidPersonName(
  value: string,
  required = false,
): boolean {
  const name = value.trim();

  if (!name) return !required;

  return /^[\p{L}\p{M}]+(?:[ '-’][\p{L}\p{M}]+)*$/u.test(name);
}

// Validate password strength.
export function isStrongPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    password.length <= 64 &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z0-9]/.test(password)
  );
}

// Normalize Indian phone number.
function normalizeIndianPhone(phone: string): string {
  if (!/^\d{10}$/.test(phone)) {
    throw new AuthError(
      "A valid 10-digit Indian mobile number is required.",
    );
  }

  return `+91${phone}`;
}

// Gmail-only student validation.
function normalizeGmail(email: string): string {
  const normalized = email.trim().toLowerCase();

  if (!/^[a-zA-Z0-9._%+-]+@gmail\.com$/i.test(normalized)) {
    throw new AuthError(
      "Only valid Gmail addresses ending in @gmail.com are accepted.",
    );
  }

  return normalized;
}

// Admin email validation. Admins may use institutional email addresses.
function normalizeAdminEmail(email: string): string {
  const normalized = email.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new AuthError("Enter a valid administrator email address.");
  }

  return normalized;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  if (!/^(?:[0-9a-f]{2})+$/i.test(hex)) {
    throw new AuthError("Invalid password verification data.");
  }

  const result = new Uint8Array(hex.length / 2);

  for (let index = 0; index < result.length; index++) {
    result[index] = parseInt(
      hex.slice(index * 2, index * 2 + 2),
      16,
    );
  }

  return result;
}

// Generate a salted PBKDF2 password hash.
async function hashPassword(
  password: string,
  saltHex: string,
): Promise<string> {
  if (!crypto.subtle) {
    throw new AuthError(
      "Secure password processing is unavailable in this browser.",
    );
  }

  const saltBytes = hexToBytes(saltHex);

  // A dedicated ArrayBuffer avoids typed-array compatibility errors.
  const saltBuffer = new ArrayBuffer(saltBytes.byteLength);
  new Uint8Array(saltBuffer).set(saltBytes);

  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBuffer,
      iterations: PASSWORD_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );

  return bytesToHex(new Uint8Array(derivedBits));
}

function createPasswordSalt(): string {
  return bytesToHex(
    crypto.getRandomValues(new Uint8Array(16)),
  );
}

function hashesMatch(
  expected: string,
  actual: string,
): boolean {
  if (expected.length !== actual.length) return false;

  let difference = 0;

  for (let index = 0; index < expected.length; index++) {
    difference |=
      expected.charCodeAt(index) ^
      actual.charCodeAt(index);
  }

  return difference === 0;
}

// Retrieve all registered students.
export function getStudents(): StudentProfile[] {
  return readStorage<StudentProfile[]>(
    STORAGE_KEYS.students,
    [],
  );
}

// Find student by ID.
export function getStudentById(
  id: string,
): StudentProfile | undefined {
  return getStudents().find((student) => student.id === id);
}

// Retrieve current session.
export function getCurrentSession(): AuthSession | null {
  return readStorage<AuthSession | null>(
    STORAGE_KEYS.session,
    null,
  );
}

// Save authenticated session.
function saveSession(session: AuthSession): void {
  const saved = writeStorage(STORAGE_KEYS.session, session);

  if (!saved) {
    throw new AuthError(
      "Unable to create your session. Please try again.",
    );
  }
}

// Verify prototype OTP.
export function verifyDemoOtp(code: string): boolean {
  return code.trim() === DEMO_OTP;
}

// Read admin records internally.
function getAdminAccountRecords(): AdminAccountRecord[] {
  return readStorage<AdminAccountRecord[]>(
    ADMIN_ACCOUNTS_KEY,
    [],
  );
}

// Return safe account information only. Never expose password hashes to UI.
export function getAdminAccounts(): AdminAccountSummary[] {
  return getAdminAccountRecords().map(
    ({
      id,
      fullName,
      username,
      email,
      status,
      createdAt,
      revokedAt,
    }) => ({
      id,
      fullName,
      username,
      email,
      status,
      createdAt,
      revokedAt,
    }),
  );
}

// Check if a login identifier belongs to the primary or a created admin.
export function isAdminLoginIdentifier(
  identifier: string,
): boolean {
  const value = identifier.trim().toLowerCase();

  if (value === DEMO_ADMIN_EMAIL) return true;

  return getAdminAccountRecords().some(
    (account) =>
      account.email.toLowerCase() === value ||
      account.username.toLowerCase() === value,
  );
}

// Check whether an admin session still belongs to an active account.
export function isAdminAccountActive(userId: string): boolean {
  if (userId === "demo-central-admin") return true;

  return getAdminAccountRecords().some(
    (account) =>
      account.id === userId && account.status === "active",
  );
}

// Only the primary Central Admin can manage administrator accounts.
function requirePrimaryAdmin(): void {
  const session = getCurrentSession();

  if (
    !session?.authenticated ||
    session.role !== "admin" ||
    session.userId !== "demo-central-admin"
  ) {
    throw new AuthError(
      "Only the primary Central Admin can manage administrator accounts.",
    );
  }
}

// Create an additional administrator.
export async function createAdminAccount(
  data: CreateAdminAccountData,
): Promise<AdminAccountSummary> {
  requirePrimaryAdmin();

  const fullName = data.fullName.trim();
  const username = data.username.trim().toLowerCase();
  const email = normalizeAdminEmail(data.email);
  const password = data.password;

  if (!isValidPersonName(fullName, true)) {
    throw new AuthError(
      "Enter a valid administrator name using letters and common name punctuation.",
    );
  }

  if (!/^[a-zA-Z][a-zA-Z0-9._-]{2,29}$/.test(username)) {
    throw new AuthError(
      "Username must start with a letter and contain 3–30 letters, numbers, dots, underscores or hyphens.",
    );
  }

  if (!isStrongPassword(password)) {
    throw new AuthError(
      "Password must be at least 8 characters and include uppercase, lowercase, a number and a special character.",
    );
  }

  const accounts = getAdminAccountRecords();

  const duplicateAdmin = accounts.some(
    (account) =>
      account.username.toLowerCase() === username ||
      account.email.toLowerCase() === email,
  );

  if (duplicateAdmin) {
    throw new AuthError(
      "An administrator with this username or email already exists.",
    );
  }

  const duplicateStudent = getStudents().some(
    (student) => student.email.toLowerCase() === email,
  );

  if (duplicateStudent || email === DEMO_ADMIN_EMAIL) {
    throw new AuthError(
      "This email address is already assigned to another account.",
    );
  }

  const passwordSalt = createPasswordSalt();
  const passwordHash = await hashPassword(password, passwordSalt);

  const account: AdminAccountRecord = {
    id: createId(),
    fullName,
    username,
    email,
    passwordHash,
    passwordSalt,
    status: "active",
    createdAt: new Date().toISOString(),
  };

  const saved = writeStorage(
    ADMIN_ACCOUNTS_KEY,
    [...accounts, account],
  );

  if (!saved) {
    throw new AuthError(
      "Administrator account could not be saved. Please try again.",
    );
  }

  const {
    passwordHash: _passwordHash,
    passwordSalt: _passwordSalt,
    ...safeAccount
  } = account;

  return safeAccount;
}

// Deactivate an administrator without deleting audit history.
export function revokeAdminAccount(id: string): void {
  requirePrimaryAdmin();

  const accounts = getAdminAccountRecords();

  const target = accounts.find((account) => account.id === id);

  if (!target) {
    throw new AuthError("Administrator account was not found.");
  }

  if (target.status === "inactive") {
    throw new AuthError("This administrator is already inactive.");
  }

  const updatedAccounts = accounts.map((account) =>
    account.id === id
      ? {
          ...account,
          status: "inactive" as const,
          revokedAt: new Date().toISOString(),
        }
      : account,
  );

  const saved = writeStorage(
    ADMIN_ACCOUNTS_KEY,
    updatedAccounts,
  );

  if (!saved) {
    throw new AuthError(
      "Could not deactivate this account. Please try again.",
    );
  }
}

// Register new student.
export async function registerStudent(
  data: RegistrationFormData,
): Promise<StudentProfile> {
  const firstName = data.firstName.trim();
  const middleName = data.middleName.trim();
  const lastName = data.lastName.trim();

  if (
    !isValidPersonName(firstName, true) ||
    !isValidPersonName(middleName) ||
    !isValidPersonName(lastName, true)
  ) {
    throw new AuthError(
      "Names can contain letters, spaces, hyphens and apostrophes only.",
    );
  }

  if (!data.otpVerified) {
    throw new AuthError("Please verify your phone number first.");
  }

  if (!isStrongPassword(data.password)) {
    throw new AuthError(
      "Password must be at least 8 characters and include uppercase, lowercase, a number and a special character.",
    );
  }

  if (!data.academicYear || !data.course) {
    throw new AuthError(
      "Please complete your academic details.",
    );
  }

  if (
    data.course === "Other" &&
    !data.customCourse.trim()
  ) {
    throw new AuthError(
      "Please enter your course or branch.",
    );
  }

  if (!data.profilePhotoName || !data.collegeIdFileName) {
    throw new AuthError(
      "Please upload your profile photograph and college ID.",
    );
  }

  const normalizedPhone = normalizeIndianPhone(data.phone.trim());
  const normalizedEmail = normalizeGmail(data.email);

  const students = getStudents();

  const duplicate = students.some(
    (student) =>
      student.email.toLowerCase() === normalizedEmail ||
      student.phone === normalizedPhone,
  );

  if (duplicate) {
    throw new AuthError(
      "An account with this Gmail address or phone number already exists.",
    );
  }

  const passwordSalt = createPasswordSalt();
  const passwordHash = await hashPassword(
    data.password,
    passwordSalt,
  );

  const student: StudentProfile = {
    id: createId(),
    firstName,
    middleName,
    lastName,
    phone: normalizedPhone,
    email: normalizedEmail,
    academicYear: data.academicYear,
    course: data.course,
    customCourse:
      data.course === "Other"
        ? data.customCourse.trim()
        : undefined,
    profilePhotoName: data.profilePhotoName,
    collegeIdFileName: data.collegeIdFileName,
    passwordHash,
    passwordSalt,
    verificationStatus: "pending",
    accountStatus: "active",
    createdAt: new Date().toISOString(),
  };

  const saved = writeStorage(
    STORAGE_KEYS.students,
    [...students, student],
  );

  if (!saved) {
    throw new AuthError(
      "Registration could not be saved. Please try again.",
    );
  }

  saveSession({
    userId: student.id,
    role: "student",
    authenticated: true,
    createdAt: new Date().toISOString(),
  });

  return student;
}

// Student login using Gmail or Indian mobile number + OTP + password.
export async function loginStudent(
  identifier: string,
  password: string,
  otpVerified: boolean,
): Promise<StudentProfile> {
  if (!otpVerified) {
    throw new AuthError("Please verify your OTP first.");
  }

  if (!password) {
    throw new AuthError("Please enter your password.");
  }

  const value = identifier.trim();
  const students = getStudents();

  let student: StudentProfile | undefined;

  if (value.includes("@")) {
    const gmail = normalizeGmail(value);

    student = students.find(
      (item) => item.email.toLowerCase() === gmail,
    );
  } else {
    const phone = normalizeIndianPhone(value);

    student = students.find(
      (item) => item.phone === phone,
    );
  }

  if (!student) {
    throw new AuthError(
      "No student account found with these details.",
    );
  }

  if (student.accountStatus !== "active") {
    throw new AuthError(
      student.verificationReason ||
        "Your account is restricted. Please contact administration.",
    );
  }

  if (!student.passwordHash || !student.passwordSalt) {
    throw new AuthError(
      "This account was created before password setup. Please register a new test account.",
    );
  }

  const enteredHash = await hashPassword(
    password,
    student.passwordSalt,
  );

  if (!hashesMatch(student.passwordHash, enteredHash)) {
    throw new AuthError("Incorrect password. Please try again.");
  }

  saveSession({
    userId: student.id,
    role: "student",
    authenticated: true,
    createdAt: new Date().toISOString(),
  });

  return student;
}

// Central Admin and created administrator login.
export async function loginAdmin(
  identifier: string,
  password: string,
  otpVerified: boolean,
): Promise<void> {
  if (!otpVerified) {
    throw new AuthError("Please verify your OTP first.");
  }

  if (!password) {
    throw new AuthError("Please enter your password.");
  }

  const value = identifier.trim().toLowerCase();

  // Primary Central Admin account.
  if (value === DEMO_ADMIN_EMAIL) {
    if (password !== DEMO_ADMIN_PASSWORD) {
      throw new AuthError(
        "Incorrect Central Admin password.",
      );
    }

    saveSession({
      userId: "demo-central-admin",
      role: "admin",
      authenticated: true,
      createdAt: new Date().toISOString(),
    });

    return;
  }

  // Additional administrator accounts.
  const account = getAdminAccountRecords().find(
    (item) =>
      item.email.toLowerCase() === value ||
      item.username.toLowerCase() === value,
  );

  if (!account) {
    throw new AuthError(
      "No administrator account found with these details.",
    );
  }

  if (account.status !== "active") {
    throw new AuthError(
      "This administrator account has been deactivated. Contact the primary Central Admin.",
    );
  }

  const enteredHash = await hashPassword(
    password,
    account.passwordSalt,
  );

  if (!hashesMatch(account.passwordHash, enteredHash)) {
    throw new AuthError("Incorrect password. Please try again.");
  }

  saveSession({
    userId: account.id,
    role: "admin",
    authenticated: true,
    createdAt: new Date().toISOString(),
  });
}

// Prototype-only primary admin session helper.
export function startDemoAdminSession(): void {
  saveSession({
    userId: "demo-central-admin",
    role: "admin",
    authenticated: true,
    createdAt: new Date().toISOString(),
  });
}

// Sign out.
export function logout(): void {
  removeStorage(STORAGE_KEYS.session);
}